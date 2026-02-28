import { useState, useRef, useEffect } from 'react'
import styles from './App.module.css'

function TypingIndicator() {
  return (
    <div className={`${styles.message} ${styles.assistant}`}>
      <div className={styles.avatar}>AI</div>
      <div className={styles.bubble}>
        <div className={styles.typing}>
          <span /><span /><span />
        </div>
      </div>
    </div>
  )
}

function ChunkSources({ chunks }) {
  const [open, setOpen] = useState(false)
  if (!chunks || chunks.length === 0) return null
  return (
    <div className={styles.sources}>
      <button className={styles.sourcesToggle} onClick={() => setOpen(!open)}>
        {open ? '▲' : '▼'} {chunks.length} fuentes consultadas
      </button>
      {open && (
        <div className={styles.sourcesList}>
          {chunks.map((c, i) => (
            <div key={i} className={styles.sourceItem}>
              <span className={styles.sourceSim}>
                {(c.similarity * 100).toFixed(1)}%
              </span>
              <span className={styles.sourceText}>{c.text.slice(0, 120)}…</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Message({ role, content, chunks }) {
  const isUser = role === 'user'
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      <div className={styles.avatar}>{isUser ? 'TÚ' : 'AI'}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
        <div className={styles.bubble}>
          {content.split('\n').map((line, i, arr) => (
            <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
          ))}
        </div>
        {!isUser && <ChunkSources chunks={chunks} />}
      </div>
    </div>
  )
}

function Welcome() {
  return (
    <div className={styles.welcome}>
      <div className={styles.welcomeIcon}>⬡</div>
      <h2>Asistente EduTech Pro</h2>
      <p>Pregúntame sobre planes, cursos, certificados, soporte o políticas de la plataforma.</p>
    </div>
  )
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 6000)
      return () => clearTimeout(t)
    }
  }, [error])

  function autoResize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }

  async function sendMessage() {
    const text = input.trim()
    if (!text || loading) return

    const newMessages = [...messages, { role: 'user', content: text, chunks: [] }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setError(null)
    if (textareaRef.current) textareaRef.current.style.height = 'auto'

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content }))
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setMessages(messages)
        setError(data.detail || 'Error desconocido')
      } else {
        setMessages([
          ...newMessages,
          { role: 'assistant', content: data.reply, chunks: data.chunks_related || [] }
        ])
      }
    } catch {
      setMessages(messages)
      setError('No se pudo conectar con el backend. ¿Está corriendo en puerto 8000?')
    } finally {
      setLoading(false)
      textareaRef.current?.focus()
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerIcon}>⬡</div>
        <div className={styles.headerText}>
          <h1>EduTech Pro</h1>
          <p>Asistente RAG · GPT-4o mini</p>
        </div>
        <div className={styles.statusDot} />
      </header>

      <main className={styles.main}>
        {messages.length === 0 && !loading ? (
          <Welcome />
        ) : (
          <>
            {messages.length > 0 && (
              <button className={styles.clearBtn} onClick={() => setMessages([])}>
                ✕ limpiar chat
              </button>
            )}
            {messages.map((msg, i) => (
              <Message key={i} role={msg.role} content={msg.content} chunks={msg.chunks} />
            ))}
            {loading && <TypingIndicator />}
            {error && (
              <div className={`${styles.message} ${styles.error}`}>
                <div className={styles.bubble}>⚠ {error}</div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </main>

      <footer className={styles.footer}>
        <div className={styles.inputForm}>
          <textarea
            ref={textareaRef}
            className={styles.textarea}
            value={input}
            onChange={e => { setInput(e.target.value); autoResize() }}
            onKeyDown={handleKeyDown}
            placeholder="Escribe tu pregunta sobre EduTech Pro…"
            rows={1}
            disabled={loading}
          />
          <button
            className={styles.sendBtn}
            onClick={sendMessage}
            disabled={loading || !input.trim()}
          >
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
        <p className={styles.hint}>Shift+Enter para nueva línea · Enter para enviar</p>
      </footer>
    </div>
  )
}
