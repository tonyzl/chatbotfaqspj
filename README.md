# 🤖 EduTech Pro — Chatbot RAG con FastAPI + React + OpenAI

Sistema de preguntas y respuestas basado en **RAG (Retrieval-Augmented Generation)** sobre un documento FAQ de la plataforma educativa EduTech Pro.

---

## 📁 Estructura del proyecto

```
rag-chatbot/
├── .env                          ← 🔑 Tu clave de OpenAI (NO subir a git)
├── .env.example                  ← Plantilla de variables de entorno
├── .gitignore
├── README.md
├── backend/
│   ├── main.py                   ← API REST con FastAPI
│   ├── requirements.txt
│   ├── data/
│   │   └── faq_document.txt      ← Documento fuente (FAQ de EduTech Pro)
│   ├── src/
│   │   ├── build_index.py        ← Pipeline de indexación RAG
│   │   └── query.py              ← Pipeline de consultas RAG
│   └── outputs/
│       ├── index.json            ← Chunks + embeddings generados
│       └── sample_queries.json   ← Ejemplos de consulta-respuesta
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.module.css
        └── index.css
```

---

## ⚙️ Configuración inicial

**1. Copia y edita el archivo de entorno:**
```bash
cp .env.example .env
```

Edita `.env` con tu clave real:
```dotenv
OPENAI_API_KEY=sk-proj-tu-clave-real-aqui
EMBEDDING_MODEL=text-embedding-3-small
CHAT_MODEL=gpt-4o-mini
```

> ⚠️ Obtén tu clave en https://platform.openai.com/api-keys

---

## 🚀 Ejecución

### Paso 1 — Instalar dependencias del backend

```bash
cd backend

python -m venv venv
source venv/bin/activate      # macOS/Linux
# venv\Scripts\activate       # Windows

pip install -r requirements.txt
```

### Paso 2 — Construir el índice RAG (solo la primera vez)

```bash
python src/build_index.py
```

Esto cargará el documento FAQ, lo dividirá en chunks, generará los embeddings y guardará el índice en `outputs/index.json`.

Salida esperada:
```
🔨 Iniciando pipeline de indexación RAG...

✓ Documento cargado: 8,432 caracteres
✓ Chunks generados: 27
⏳ Generando embeddings con modelo 'text-embedding-3-small'...
   Lote 1/2 procesado (20 chunks)
   Lote 2/2 procesado (7 chunks)
✓ Embeddings generados: 27 vectores de dimensión 1536
✓ Índice guardado en: outputs/index.json (0.51 MB)

✅ Pipeline completado exitosamente. Total chunks indexados: 27
```

### Paso 3 — Iniciar el backend (Terminal 1)

```bash
uvicorn main:app --reload --port 8000
```

### Paso 4 — Iniciar el frontend (Terminal 2)

```bash
cd frontend
npm install  #si falla algun modulo rm -rf node_modules package-lock.json y luego npm install
npm run dev
```

Abre **http://localhost:5173** en tu navegador.

---

## 🔍 Uso del pipeline de consultas directamente

**Modo interactivo:**
```bash
python src/query.py
```

**Consulta desde CLI:**
```bash
python src/query.py "¿Cuánto cuesta el plan Pro?"
```

**Generar ejemplos de consultas:**
```bash
python src/query.py --samples
```

---

## 🔌 Endpoints del Backend

| Método | Ruta      | Descripción                              |
|--------|-----------|------------------------------------------|
| `GET`  | `/health` | Estado del servidor e índice cargado     |
| `POST` | `/chat`   | Consulta RAG, devuelve respuesta + chunks|

### Ejemplo de respuesta `/chat`:

```json
{
  "reply": "El plan Pro cuesta $19.99 al mes o $159.99 al año...",
  "chunks_related": [
    {
      "chunk_id": 6,
      "text": "¿Qué planes están disponibles?...",
      "similarity": 0.943217
    }
  ]
}
```

---

## 🧠 Decisiones técnicas

### Estrategia de chunking
Se usa **chunking por párrafos con ventana deslizante** (sliding window):
- Tamaño objetivo de ~1200 caracteres por chunk
- Solapamiento de 150 caracteres (último párrafo del chunk anterior)
- **¿Por qué?** Dividir por párrafos respeta los límites semánticos naturales del texto, evitando cortar preguntas o respuestas a la mitad. El solapamiento asegura que el contexto no se pierda en los bordes de los chunks.

### Método de búsqueda vectorial
Se usa **k-NN por similitud coseno** implementado sin dependencias externas:
- k=4 chunks recuperados por consulta
- **¿Por qué coseno?** Es invariante a la magnitud del vector y mide exclusivamente la orientación semántica, ideal para comparar embeddings de texto. Es el estándar de facto para búsqueda semántica.
- **¿Por qué k=4?** Provee suficiente contexto para respuestas completas sin saturar el prompt del LLM.

### Modelo de embeddings
`text-embedding-3-small` de OpenAI:
- 1536 dimensiones
- Excelente balance entre calidad semántica y costo
- Mismo modelo usado tanto para indexar como para consultar (consistencia vectorial)

### Arquitectura RAG
```
Usuario → Embedding de query → Búsqueda coseno → Top-4 chunks
                                                        ↓
                                              GPT-4o-mini (contexto + pregunta)
                                                        ↓
                                              Respuesta fundamentada
```

---

## 🛠️ Requisitos del sistema

- Python **3.10+**
- Node.js **18+**
- Clave de API de OpenAI con acceso a `text-embedding-3-small` y `gpt-4o-mini`

---

## 🐛 Solución de problemas

| Error | Solución |
|-------|----------|
| `Índice no encontrado` | Ejecuta primero `python src/build_index.py` |
| `OPENAI_API_KEY no configurada` | Verifica el archivo `.env` en la raíz |
| `Error 401` | Tu clave de API es inválida o expiró |
| `Error 429` | Límite de tasa excedido, espera unos segundos |
