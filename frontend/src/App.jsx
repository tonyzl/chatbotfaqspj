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
      <h2>Asistente Plataforma SaaS</h2>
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

  var preguntas = [
  "¿Cómo contacto al equipo de soporte?",
  "¿Dónde puedo consultar las notas de lanzamiento (release notes)?",
  "¿Ofrecen compensación si no se cumple el SLA?",
  "¿Puedo solicitar una copia de todos mis datos almacenados?",
  "¿Qué ocurre con los proyectos de un usuario cuando se elimina su cuenta?",
  "¿Puedo iniciar sesión desde varios dispositivos al mismo tiempo?",
  "¿Ofrecen reembolsos?",
  "¿Cómo funciona el cobro por uso excedente?",
  "¿Cómo configuro políticas de contraseñas para mi organización?",
  "¿Cuál es la política de reembolso?",
  "¿Tienen integración con herramientas de contabilidad o ERP?",
  "¿Qué sucede si el servicio cae y pierdo trabajo?",
  "¿Necesito ingresar una tarjeta de crédito para la prueba gratuita?",
  "¿Existe un programa beta para probar nuevas funcionalidades antes del lanzamiento oficial?",
  "¿Puedo ver el estado de mi ticket de soporte en tiempo real?",
  "¿Dónde encuentro la documentación de la API?",
  "¿Cómo reporto un error o problema encontrado en la API?",
  "¿La plataforma bloquea mi cuenta después de varios intentos fallidos de inicio de sesión?",
  "¿Qué pasa si hago downgrade a un plan inferior?",
  "¿Las actualizaciones pueden afectar integraciones o flujos de trabajo existentes?",
  "¿Puedo programar el envío automático de reportes?",
  "¿Todas las funcionalidades están disponibles en la versión móvil?",
  "¿Cómo creo y gestiono una cuenta organizacional o empresarial?",
  "¿El soporte está disponible en español?",
  "¿Cómo me notifican si hay cambios en los Términos y Condiciones?",
  "¿Existe integración con Microsoft 365?",
  "¿Qué métodos de pago aceptan?",
  "¿Cuánto tiempo dura el período de prueba gratuito?",
  "¿Puedo importar datos desde otras herramientas?",
  "¿Cuál es el SLA (Acuerdo de Nivel de Servicio) garantizado?",
  "¿Puedo forzar políticas de seguridad a todos los usuarios de mi organización?",
  "¿Cómo conecto mi cuenta con Slack, Teams u otras herramientas de comunicación?",
  "¿Tienen soporte para lectores de pantalla u otras tecnologías asistivas?",
  "¿Cómo cambio el idioma de la interfaz?",
  "¿Dónde están alojados físicamente los servidores?",
  "¿Puedo usar la plataforma en varios idiomas?",
  "¿Cómo gestiono subdominios o espacios de trabajo separados por departamento?",
  "¿Cómo desactivo temporalmente el acceso a un usuario sin eliminarlo?",
  "¿Existe un ambiente de sandbox o pruebas para desarrolladores?",
  "¿El costo varía según la cantidad de usuarios activos o usuarios totales?",
  "¿Existe una función de copia de seguridad automática?",
  "¿Es posible establecer fechas de expiración para los enlaces compartidos?",
  "¿Hay descuentos disponibles para estudiantes o instituciones educativas?",
  "¿Me cobran si supero el límite de almacenamiento de mi plan?",
  "¿Tienen API pública disponible?",
  "¿Los impuestos están incluidos en el precio mostrado?",
  "¿Cómo puedo votar por funcionalidades que me gustaría ver en el futuro?",
  "¿Existe un inicio de sesión único (SSO) para toda la organización?",
  "¿Puedo establecer cuotas de uso o almacenamiento por usuario?",
  "¿Tienen un canal de notificaciones de incidentes o mantenimiento?",
  "¿Cuándo se realiza el cobro de mi suscripción?",
  "¿Qué estándar de cifrado utilizan?",
  "¿Qué información recopilan sobre el comportamiento de uso?",
  "¿Cómo configuro flujos de trabajo o automatizaciones?",
  "¿Con qué frecuencia lanzan nuevas actualizaciones o funcionalidades?",
  "¿Puedo restringir el acceso por dirección IP o ubicación geográfica?",
  "¿Tienen un roadmap público del producto?",
  "¿Existe un panel de administración para gestionar todos los usuarios?",
  "¿Qué tipos de roles existen (administrador, editor, visor, etc.)?",
  "¿Qué tipos de autenticación admite la API (OAuth, API Key, etc.)?",
  "¿Existe comunidad de usuarios o foro donde pueda hacer preguntas?",
  "¿Puedo tener múltiples usuarios bajo una misma cuenta empresarial?",
  "¿Qué porcentaje de disponibilidad (uptime) ofrecen?",
  "¿Cómo activo la autenticación de dos factores (2FA)?",
  "¿Cómo gestiono las licencias si necesito agregar más usuarios?",
  "¿Puedo desactivar el 2FA si ya no lo necesito?",
  "¿La plataforma tiene historial de versiones o cambios?",
  "¿La plataforma cumple con estándares de accesibilidad (WCAG)?",
  "¿Puedo recibir notificaciones por correo electrónico?",
  "¿Cómo utilizo los filtros para encontrar información específica?",
  "¿Cuántas automatizaciones puedo crear según mi plan?",
  "¿Cómo elimino mi cuenta permanentemente?",
  "¿Comparten mis datos con terceros?",
  "¿Puedo pagar con transferencia bancaria?",
  "¿La plataforma tiene funciones de reportes y analíticas?",
  "¿Realizan auditorías de seguridad periódicas?",
  "¿Pueden congelar mi precio actual si hay un aumento próximo?",
  "¿Cómo exporto mis datos?",
  "¿Puedo ver el historial de actividad de los miembros de mi equipo?",
  "¿Cómo cancelo mi suscripción?",
  "¿Pueden hacer una cotización personalizada para mi empresa?",
  "¿Cómo genero o renuevo mis claves de API?",
  "¿Cómo reporto una vulnerabilidad de seguridad?",
  "¿Cómo actualizo mi método de pago?",
  "¿Cómo funciona la facturación anual vs mensual?",
  "¿Cómo creo mi primer proyecto o espacio de trabajo?",
  "¿Cuánto tiempo tarda en llegar el correo de verificación?",
  "¿Cómo agrego o elimino miembros de mi equipo?",
  "¿Existen cargos adicionales por usuario que supere el límite del plan?",
  "¿Qué aplicaciones son compatibles con la autenticación de dos factores?",
  "¿Cómo recupero el acceso si perdí mi dispositivo con el 2FA?",
  "¿En cuánto tiempo se procesa un reembolso?",
  "¿Cómo personalizo las plantillas disponibles?",
  "¿Los mantenimientos afectan la disponibilidad del servicio?",
  "¿Tienen videos o webinars de onboarding?",
  "¿Cómo invito a otros usuarios a colaborar en un proyecto?",
  "¿Los cambios realizados sin conexión se sincronizan automáticamente al reconectarse?",
  "¿Cumplen con el Reglamento General de Protección de Datos (GDPR)?",
  "¿Cómo configuro notificaciones dentro de la plataforma?",
  "¿Existe función de búsqueda avanzada?",
  "¿Cómo conecto la plataforma con Zapier o Make (Integromat)?",
  "¿Tienen un centro de ayuda o base de conocimiento disponible?",
  "¿Tienen registros de auditoría (audit logs) de las acciones de los usuarios?",
  "¿Qué pasa si hago upgrade a un plan superior a mitad del ciclo de facturación?",
  "¿Puedo usar la plataforma sin conexión a internet?",
  "¿Qué hago si olvidé mi contraseña?",
  "¿La plataforma funciona bien desde el navegador del móvil sin necesidad de instalar la app?",
  "¿Por cuánto tiempo se conservan los registros de auditoría?",
  "¿Las integraciones de terceros tienen acceso a todos mis datos?",
  "¿Existe soporte prioritario o dedicado para planes empresariales?",
  "¿Las facturas son válidas para efectos fiscales?",
  "¿Cuáles son los tiempos de respuesta garantizados según mi plan?",
  "¿Qué pasa si hay una brecha de seguridad o filtración de datos?",
  "¿En qué formatos puedo importar datos (CSV, Excel, JSON, etc.)?",
  "¿Cómo comparto un archivo o documento con alguien externo?",
  "¿Existe función de comentarios o notas en los registros?",
  "¿Existe soporte técnico especializado para desarrolladores?",
  "¿Dónde puedo ver el estado actual del servicio (status page)?",
  "¿Tienen un programa de Customer Success Manager?",
  "¿Los datos están cifrados en tránsito y en reposo?",
  "¿Cómo consulto el historial de disponibilidad del servicio?",
  "¿Cómo actualizo mi información de perfil?",
  "¿Cómo solicito la eliminación de mis datos personales?",
  "¿Tienen Sub-procesadores de datos declarados?",
  "¿Qué sucede con mis datos si elimino mi cuenta?",
  "¿Puedo solicitar una factura con los datos de mi empresa?",
  "¿Cuáles son los canales de soporte disponibles (chat, correo, teléfono)?",
  "¿Se integra con plataformas de CRM como Salesforce o HubSpot?",
  "¿Puedo asignar diferentes roles y permisos a mis colaboradores?",
  "¿Tienen SDK disponibles para diferentes lenguajes de programación?",
  "¿Con cuántos días de gracia cuento si mi pago falla?",
  "¿Existe modo oscuro o personalización de interfaz?",
  "¿Qué requisitos necesito para registrarme en la plataforma?",
  "¿Puedo tener múltiples equipos dentro de una misma organización?",
  "¿Puedo exportar mis datos antes de cancelar?",
  "¿Puedo gestionar los permisos de acceso de forma centralizada?",
  "¿Cómo puedo crear una cuenta nueva?",
  "¿Cuánto tiempo tardan en responder una solicitud de soporte?",
  "¿Qué sucede si falla el pago de mi suscripción?",
  "¿Cómo envío sugerencias o solicitudes de nuevas funcionalidades?",
  "¿Cómo restauro una versión anterior de un documento o registro?",
  "¿Dónde puedo descargar mis facturas o comprobantes de pago?",
  "¿Tienen webhooks disponibles? ¿Cómo los configuro?",
  "¿Cuántos proyectos puedo tener activos simultáneamente?",
  "¿Pueden firmar un Acuerdo de Procesamiento de Datos (DPA) con mi empresa?",
  "¿Existe un programa de onboarding asistido para empresas?",
  "¿Existe algún programa de referidos o afiliados?",
  "¿La aplicación está disponible para iOS y Android?",
  "¿Cómo cambio mi contraseña?",
  "¿Cuál es el horario de atención del soporte?",
  "¿Cómo desconecto una integración que ya no necesito?",
  "¿Puedo personalizar el panel de inicio (dashboard)?",
  "¿Puedo ver el historial completo de pagos en mi cuenta?",
  "¿Qué sucede cuando termina mi período de prueba?",
  "¿Cuentan con certificaciones de seguridad como ISO 27001 o SOC 2?",
  "¿Cómo me suscribo a las notificaciones de mantenimiento programado?",
  "¿Qué diferencias hay entre el plan básico y el plan premium?",
  "¿Las actualizaciones se realizan automáticamente o debo hacerlo manualmente?",
  "¿En qué monedas puedo pagar?",
  "¿Mis datos permanecen en una región geográfica específica (data residency)?",
  "¿Con qué frecuencia actualizan los Términos y Condiciones?",
  "¿En cuánto tiempo notifican a los usuarios en caso de un incidente de seguridad?",
  "¿Con qué frecuencia realizan mantenimientos programados?",
  "¿Qué planes de suscripción están disponibles?",
  "¿Con qué herramientas o plataformas de terceros se integra el servicio?",
  "¿Están registrados ante alguna autoridad de protección de datos?",
  "¿Cómo escalo un ticket de soporte si no estoy satisfecho con la respuesta?",
  "¿Tienen aplicación móvil disponible?",
  "¿Existen límites de llamadas a la API según mi plan?",
  "¿Cuánto ahorro si elijo el plan anual?",
  "¿Mis datos se usan para entrenar modelos de inteligencia artificial?",
  "¿Pueden integrarse con un SSO corporativo (SAML, LDAP, Azure AD)?",
  "¿Puedo hacer pruebas de carga antes de lanzar un proyecto en producción?",
  "¿Existe un límite en el número de registros o transacciones por mes?",
  "¿Cómo cierro sesión en todos mis dispositivos a la vez?",
  "¿Puedo cambiar de plan en cualquier momento?",
  "¿Puedo solicitar una demostración personalizada del producto?",
  "¿Cuáles son las principales funcionalidades de la plataforma?",
  "¿Cómo organizo y etiqueto mis archivos o registros?",
  "¿Existe integración nativa con Google Workspace?",
  "¿Es necesario verificar mi correo electrónico al crear la cuenta?",
  "¿Pueden firmar un Acuerdo de Confidencialidad (NDA)?",
  "¿En qué formatos puedo exportar la información?",
  "¿Aceptan pagos con criptomonedas?",
  "¿Es posible transferir la propiedad de la cuenta a otro administrador?",
  "¿Puedo registrarme con mi cuenta de Google o Microsoft?",
  "¿Ofrecen descuentos para organizaciones sin fines de lucro?",
  "¿Tienen precios especiales para startups?",
  "¿Perderé el acceso a mis datos al cancelar?",
  "¿Puedo pausar mi cuenta en lugar de eliminarla?",
  "¿Dónde puedo leer los Términos y Condiciones del servicio?",
  "¿Ofrecen capacitación o tutoriales para nuevos usuarios?",
  "¿Puedo cancelar antes de que se renueve mi suscripción?",
  "¿El rendimiento de la plataforma se ve afectado si tengo muchos usuarios simultáneos?",
  "¿Existe una versión gratuita o plan freemium?",
  "¿Puedo cambiar el correo electrónico asociado a mi cuenta?",
  "¿Cumplen con la Ley de Privacidad del Consumidor de California (CCPA)?",
  "¿Cómo protegen mis datos?",
  "¿Dónde puedo leer la Política de Privacidad?",
  "¿Cumplen con regulaciones sectoriales específicas (HIPAA, PCI-DSS, SOX)?"
  ];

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
    var text = input.trim()
    if (!text || loading) return

    if(text=="aleatoria"){
      var  randomq= preguntas[Math.floor(Math.random() * preguntas.length)]
      text = randomq
    }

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
          <h1>Plataforma SaaS</h1>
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
            placeholder="Escribe tu pregunta o la palabra 'aleatoria'"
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
