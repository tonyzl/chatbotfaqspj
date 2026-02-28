"""
query.py
========
Pipeline de consultas RAG para EduTech Pro FAQ.

Pasos:
  1. Recibe la pregunta del usuario como entrada
  2. Convierte la pregunta a embedding (mismo modelo que build_index.py)
  3. Realiza búsqueda vectorial k-NN por similitud coseno contra el índice
  4. Recupera los k chunks más relevantes
  5. Genera una respuesta con GPT-4o-mini usando los chunks como contexto
  6. Devuelve JSON con user_question, system_answer, chunks_related

Decisiones técnicas:
  - Similitud coseno: métrica estándar para embeddings de texto, invariante
    a la magnitud del vector, ideal para comparar significado semántico.
  - k=4 chunks: suficiente contexto sin saturar la ventana del prompt.
  - GPT-4o-mini: balance óptimo entre calidad de respuesta y costo de API.
"""

import json
import math
import os
import sys
from pathlib import Path
from typing import List, Dict, Any

from dotenv import load_dotenv
from openai import OpenAI

# ── Configuración ──────────────────────────────────────────────────────────────
load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / ".env")

OUTPUTS_DIR     = Path(__file__).parent.parent / "outputs"
INDEX_PATH      = OUTPUTS_DIR / "index.json"
SAMPLES_PATH    = OUTPUTS_DIR / "sample_queries.json"
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
CHAT_MODEL      = os.getenv("CHAT_MODEL", "gpt-4o-mini")
TOP_K           = 4


# ── Utilidades vectoriales ─────────────────────────────────────────────────────

def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """Calcula similitud coseno entre dos vectores."""
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


# ── Pipeline ───────────────────────────────────────────────────────────────────

def load_index(path: Path) -> Dict:
    """Carga el índice de chunks y embeddings desde disco."""
    if not path.exists():
        raise FileNotFoundError(
            f"Índice no encontrado en '{path}'. "
            "Ejecuta primero: python src/build_index.py"
        )
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def embed_query(question: str, client: OpenAI, model: str) -> List[float]:
    """Convierte la pregunta del usuario a un vector de embedding."""
    response = client.embeddings.create(model=model, input=[question])
    return response.data[0].embedding


def vector_search(query_embedding: List[float], chunks: List[Dict], k: int = TOP_K) -> List[Dict]:
    """
    Búsqueda k-NN por similitud coseno.
    Retorna los k chunks con mayor similitud al query.
    """
    scored = []
    for chunk in chunks:
        sim = cosine_similarity(query_embedding, chunk["embedding"])
        scored.append({**chunk, "similarity": round(sim, 6)})

    scored.sort(key=lambda x: x["similarity"], reverse=True)
    return scored[:k]


def generate_answer(question: str, relevant_chunks: List[Dict], client: OpenAI, model: str) -> str:
    """
    Genera una respuesta usando GPT con los chunks relevantes como contexto (RAG).
    """
    context = "\n\n---\n\n".join(chunk["text"] for chunk in relevant_chunks)

    system_prompt = (
        "Eres un asistente de soporte para la plataforma educativa EduTech Pro. "
        "Responde de forma clara, concisa y útil basándote ÚNICAMENTE en el contexto proporcionado. "
        "Si la información no está en el contexto, indícalo honestamente. "
        "Responde siempre en español."
    )

    user_prompt = (
        f"Contexto de la base de conocimiento:\n\n{context}\n\n"
        f"Pregunta del usuario: {question}"
    )

    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_prompt},
        ],
        max_tokens=600,
        temperature=0.2,
    )
    return response.choices[0].message.content.strip()


def build_response(question: str, answer: str, relevant_chunks: List[Dict]) -> Dict[str, Any]:
    """Construye el JSON de respuesta con el formato requerido."""
    return {
        "user_question": question,
        "system_answer": answer,
        "chunks_related": [
            {
                "chunk_id":   chunk["chunk_id"],
                "text":       chunk["text"],
                "similarity": chunk["similarity"],
            }
            for chunk in relevant_chunks
        ],
    }


def query(question: str, client: OpenAI, index_data: Dict) -> Dict[str, Any]:
    """
    Ejecuta el pipeline RAG completo para una pregunta dada.
    Retorna un dict con user_question, system_answer y chunks_related.
    """
    chunks = index_data["chunks"]

    # 1. Embed de la pregunta
    query_embedding = embed_query(question, client, EMBEDDING_MODEL)

    # 2. Búsqueda vectorial
    relevant_chunks = vector_search(query_embedding, chunks, k=TOP_K)

    # 3. Generación de respuesta
    answer = generate_answer(question, relevant_chunks, client, CHAT_MODEL)

    # 4. Construir y retornar respuesta
    return build_response(question, answer, relevant_chunks)


# ── Generación de ejemplos ─────────────────────────────────────────────────────

SAMPLE_QUESTIONS = [
    "¿Cómo puedo recuperar mi contraseña si la olvidé?",
    "¿Cuánto cuesta el plan Pro y qué incluye?",
    "¿Los certificados de los cursos son verificables?",
    "¿Puedo ver los cursos sin conexión a internet?",
    "¿Cuál es la política de reembolso si no me gusta el curso?",
]


def generate_sample_queries(client: OpenAI, index_data: Dict) -> None:
    """Genera y guarda ejemplos de consulta-respuesta en outputs/sample_queries.json."""
    print("\n📝 Generando ejemplos de consultas...\n")
    samples = []

    for i, question in enumerate(SAMPLE_QUESTIONS, 1):
        print(f"  [{i}/{len(SAMPLE_QUESTIONS)}] {question}")
        result = query(question, client, index_data)
        samples.append(result)

    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(SAMPLES_PATH, "w", encoding="utf-8") as f:
        json.dump(samples, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Ejemplos guardados en: {SAMPLES_PATH}")


# ── Entrada principal ──────────────────────────────────────────────────────────

def main():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        print("❌ Error: OPENAI_API_KEY no configurada en el archivo .env")
        sys.exit(1)

    client     = OpenAI(api_key=api_key)
    index_data = load_index(INDEX_PATH)

    # Modo: argumento CLI o interactivo
    if len(sys.argv) > 1:
        question = " ".join(sys.argv[1:])
        result   = query(question, client, index_data)
        print(json.dumps(result, ensure_ascii=False, indent=2))

    elif "--samples" in sys.argv:
        generate_sample_queries(client, index_data)

    else:
        # Modo interactivo
        print("\n🤖 EduTech Pro — Asistente RAG")
        print("Escribe tu pregunta (o 'salir' para terminar)\n")
        while True:
            question = input("Pregunta: ").strip()
            if question.lower() in ("salir", "exit", "quit"):
                break
            if not question:
                continue
            result = query(question, client, index_data)
            print(f"\nRespuesta: {result['system_answer']}\n")
            print(f"Chunks usados: {[c['chunk_id'] for c in result['chunks_related']]}\n")


if __name__ == "__main__":
    main()
