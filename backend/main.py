"""
main.py — Backend FastAPI para el sistema RAG de EduTech Pro.
Expone el pipeline de consultas como una API REST.
"""

import os
import random
import re
import sys
from pathlib import Path
from typing import List, Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI




# Añadir src al path para importar módulos locales
sys.path.insert(0, str(Path(__file__).parent / "src"))
from query import load_index, query as rag_query  # noqa: E402

# ── Configuración ──────────────────────────────────────────────────────────────
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

INDEX_PATH = Path(__file__).parent / "outputs" / "index.json"

app = FastAPI(title="EduTech Pro RAG API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cargar índice y cliente una sola vez al iniciar
api_key = os.getenv("OPENAI_API_KEY")
if not api_key:
    raise RuntimeError("OPENAI_API_KEY no configurada en .env")

client = OpenAI(api_key=api_key)

try:
    index_data = load_index(INDEX_PATH)
    print(f"✓ Índice cargado: {len(index_data['chunks'])} chunks")
except FileNotFoundError as e:
    print(f"⚠ {e}")
    index_data = None


# ── Modelos Pydantic ───────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]

class ChunkInfo(BaseModel):
    chunk_id: int
    text: str
    similarity: float

class ChatResponse(BaseModel):
    reply: str
    chunks_related: List[ChunkInfo]


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/verificar-pregunta")
def verificar_pregunta():
    # Tu lógica aquí...
    pregunta = select_random_question()

    if not pregunta:
        return Alerta(tipo="error", mensaje="No se encontró ninguna pregunta.")

    return Alerta(tipo="success", mensaje=f"Pregunta cargada: {pregunta}")



@app.get("/health")
def health():
    return {
        "status": "ok",
        "index_loaded": index_data is not None,
        "chunks": len(index_data["chunks"]) if index_data else 0,
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    if index_data is None:
        raise HTTPException(
            status_code=503,
            detail="El índice RAG no está disponible. Ejecuta primero: python src/build_index.py"
        )

    # Usar el último mensaje del usuario como pregunta
    user_messages = [m for m in request.messages if m.role == "user"]
    if not user_messages:
        raise HTTPException(status_code=400, detail="No se encontró mensaje del usuario")
    
    print(f"Recibida pregunta: {user_messages[-1].content}")
    question = user_messages[-1].content

    try:
        result = rag_query(question, client, index_data)
        return ChatResponse(
            reply=result["system_answer"],
            chunks_related=result["chunks_related"],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
