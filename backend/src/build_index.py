"""
build_index.py
==============
Pipeline de indexación RAG para EduTech Pro FAQ.

Pasos:
  1. Carga el documento fuente desde data/faq_document.txt
  2. Divide el texto en chunks usando estrategia de ventana deslizante
     con solapamiento para preservar contexto entre chunks
  3. Genera embeddings para cada chunk usando OpenAI text-embedding-3-small
  4. Guarda chunks + embeddings en outputs/index.json para reutilización

Decisiones técnicas:
  - Chunking por párrafos con ventana de solapamiento:
    preserva el contexto semántico sin cortar ideas a la mitad.
  - Tamaño de chunk ~300 tokens (~1200 chars) con solapamiento de 100 chars:
    balance entre contexto suficiente y precisión de recuperación.
  - Almacenamiento en JSON local: simple, portable y sin dependencias de BD.
"""

import json
import os
import sys
import time
from pathlib import Path
from typing import List, Dict

from dotenv import load_dotenv
from openai import OpenAI

# ── Configuración ──────────────────────────────────────────────────────────────
load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / ".env")

DATA_DIR    = Path(__file__).parent.parent / "data"
OUTPUTS_DIR = Path(__file__).parent.parent / "outputs"
DOC_PATH    = DATA_DIR / "faq_document.txt"
INDEX_PATH  = OUTPUTS_DIR / "index.json"

CHUNK_SIZE    = 1200   # caracteres por chunk
CHUNK_OVERLAP = 150    # solapamiento entre chunks
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")


def load_document(path: Path) -> str:
    """Carga el documento de texto fuente."""
    if not path.exists():
        raise FileNotFoundError(f"Documento no encontrado: {path}")
    text = path.read_text(encoding="utf-8")
    print(f"✓ Documento cargado: {len(text):,} caracteres")
    return text


def split_into_chunks(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[Dict]:
    """
    Divide el texto en chunks con solapamiento (sliding window).
    
    Estrategia: primero divide por párrafos para no cortar oraciones,
    luego agrupa párrafos hasta alcanzar el tamaño objetivo de chunk.
    El solapamiento se aplica reutilizando el último párrafo del chunk anterior.
    """
    # Dividir en párrafos no vacíos
    paragraphs = [p.strip() for p in text.split("\n") if p.strip()]

    chunks = []
    current_chunk_parts = []
    current_length = 0
    chunk_index = 0

    for para in paragraphs:
        para_len = len(para)

        # Si agregar este párrafo excede el tamaño, cerramos el chunk actual
        if current_length + para_len > chunk_size and current_chunk_parts:
            chunk_text = "\n".join(current_chunk_parts)
            chunks.append({
                "chunk_id": chunk_index,
                "text": chunk_text,
                "char_count": len(chunk_text),
                "embedding": None,
            })
            chunk_index += 1

            # Solapamiento: conservar el último párrafo del chunk anterior
            overlap_parts = current_chunk_parts[-1:] if current_chunk_parts else []
            current_chunk_parts = overlap_parts + [para]
            current_length = sum(len(p) for p in current_chunk_parts)
        else:
            current_chunk_parts.append(para)
            current_length += para_len

    # Último chunk restante
    if current_chunk_parts:
        chunk_text = "\n".join(current_chunk_parts)
        chunks.append({
            "chunk_id": chunk_index,
            "text": chunk_text,
            "char_count": len(chunk_text),
            "embedding": None,
        })

    print(f"✓ Chunks generados: {len(chunks)} (tamaño objetivo: {chunk_size} chars, solapamiento: {overlap} chars)")
    return chunks


def generate_embeddings(chunks: List[Dict], client: OpenAI, model: str) -> List[Dict]:
    """
    Genera embeddings para cada chunk usando la API de OpenAI.
    Procesa en lotes de 20 para respetar rate limits.
    """
    texts = [chunk["text"] for chunk in chunks]
    batch_size = 20
    all_embeddings = []

    print(f"⏳ Generando embeddings con modelo '{model}'...")
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        response = client.embeddings.create(model=model, input=batch)
        batch_embeddings = [item.embedding for item in response.data]
        all_embeddings.extend(batch_embeddings)
        print(f"   Lote {i // batch_size + 1}/{(len(texts) - 1) // batch_size + 1} procesado ({len(batch)} chunks)")
        if i + batch_size < len(texts):
            time.sleep(0.3)  # pausa para evitar rate limit

    for chunk, embedding in zip(chunks, all_embeddings):
        chunk["embedding"] = embedding

    print(f"✓ Embeddings generados: {len(all_embeddings)} vectores de dimensión {len(all_embeddings[0])}")
    return chunks


def save_index(chunks: List[Dict], path: Path) -> None:
    """Guarda el índice (chunks + embeddings) en un archivo JSON."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"chunks": chunks, "model": EMBEDDING_MODEL}, f, ensure_ascii=False)
    size_mb = path.stat().st_size / 1024 / 1024
    print(f"✓ Índice guardado en: {path} ({size_mb:.2f} MB)")


def main():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        print("❌ Error: OPENAI_API_KEY no configurada en el archivo .env")
        sys.exit(1)

    client = OpenAI(api_key=api_key)

    print("\n🔨 Iniciando pipeline de indexación RAG...\n")

    # 1. Cargar documento
    text = load_document(DOC_PATH)

    # 2. Dividir en chunks
    chunks = split_into_chunks(text)
    if len(chunks) < 20:
        print(f"⚠ Advertencia: solo se generaron {len(chunks)} chunks (mínimo esperado: 20)")

    # 3. Generar embeddings
    chunks = generate_embeddings(chunks, client, EMBEDDING_MODEL)

    # 4. Guardar índice
    save_index(chunks, INDEX_PATH)

    print(f"\n✅ Pipeline completado exitosamente. Total chunks indexados: {len(chunks)}\n")


if __name__ == "__main__":
    main()
