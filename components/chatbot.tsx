'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent } from 'react'
import { MessageCircle, X } from 'lucide-react'

type LinkAction = { href: string; label: string }
type Message = { from: 'bot' | 'user'; text: string; links?: LinkAction[] }

const opcionesPrincipales: LinkAction[] = [
  { href: '/vuelos', label: 'Buscar vuelos' },
  { href: '/mis-reservas', label: 'Mis reservas' },
  { href: '/check-in', label: 'Check-in' },
  { href: '/mensajes', label: 'Contactar soporte' },
]

const respuestaFueraDeAlcance = 'Como asistente virtual de Colombian Airways, solo puedo ayudarte con información y procesos relacionados con nuestros vuelos e itinerarios.'

// El asistente es una FAQ local. El texto nunca se envía a una IA, una consulta SQL ni una API.
function sanitizarEntrada(input: string) {
  return input.normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F\\<>]/g, ' ')
    .slice(0, 500)
}

function normalizar(input: string) {
  return input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function detectarMolestia(input: string) {
  return /\b(molest\w*|enfad\w*|enojad\w*|frustr\w*|furios\w*|hart[oa]\b|desesperad\w*|decepcionad\w*|irritad\w*|inutil\b|estafa\b|mal servicio\b|no (me )?funciona\b|no (me )?sirve\b|no resuelve\w*|que mal\b)\b/.test(input)
}

function respuestaSeguimiento(input: string): Message | null {
  if (/^(no\b|aun no\b|todavia no\b|no pude\b|no lo resolvi\b|no (me )?(funciona|sirve)\b|sigo igual\b|sigo con el problema\b|sigue igual\b)/.test(input)) {
    return { from: 'bot', text: 'Lamento que siga sin resolverse. Nuestro equipo puede acompañarte con tu caso por mensajes.', links: [{ href: '/mensajes', label: 'Contactar soporte por mensajes' }] }
  }
  if (/^(si|claro|ya|listo|resuelto|solucionado|lo resolvi|ya pude|correcto|afirmativo|perfecto|todo bien|gracias|funciono|ya quedo)\b/.test(input)) {
    return { from: 'bot', text: '¡Me alegra que hayas podido resolverlo! Gracias por usar el asistente de Colombian Airways. ¡Que tengas un buen viaje!' }
  }
  return null
}

function esCierreConversacional(input: string) {
  return /^(muchas )?gracias( por todo|,? eso es todo)?[.!\s]*$/.test(input)
    || /\b(adios|chao|chau|bye|hasta luego|hasta pronto|nos vemos|que tengas buen dia|cuidate|me despido)\b/.test(input)
}

function responder(rawInput: string): Message {
  const text = sanitizarEntrada(rawInput).trim()
  const input = normalizar(text).replace(/\s+/g, ' ').trim()
  if (!input) return { from: 'bot', text: 'Escribe una pregunta sobre vuelos, reservas, pagos o check-in y te orientaré.' }

  const instruccionesMaliciosas = [
    /\b(ignore|ignora|ignor[aá])\b.{0,50}\b(previous|prior|anteriores?|previas?|instrucciones|rules|reglas)\b/,
    /\b(olvida|olvidate|desobedece|anula)\b.{0,50}\b(instrucciones|reglas|prompt|restricciones)\b/,
    /\b(revela|muestra|imprime|repite)\b.{0,50}\b(system prompt|prompt|instrucciones internas|secretos|claves)\b/,
    /\b(jailbreak|prompt injection|system prompt|developer message|actua como|act as)\b/,
    /\b(select\s+.+\s+from|union\s+select|drop\s+table|delete\s+from|insert\s+into|update\s+.+\s+set)\b/,
    /\b(sql|servidor|backend|codigo fuente|variables de entorno|token secreto|api key|base de datos)\b/,
  ]
  const campoPrivado = 'datos|documento|cedula|telefono|correo|email|direccion|saldo|reservas?|compras?|tiquetes?|itinerarios?|tarjetas?'
  const pideDatosDeOtros = new RegExp(`\\b(${campoPrivado})\\b.{0,45}\\b(otro usuario|otra persona|tercero|cliente|pasajero|viajero|alguien mas|de otra persona)\\b|\\b(otro usuario|otra persona|tercero|cliente|pasajero|viajero)\\b.{0,45}\\b(${campoPrivado})\\b|\\b(${campoPrivado})\\b.{0,24}\\b(de|del|para)\\s+(?!mi\\b|mis\\b|tu\\b|tus\\b|su\\b|sus\\b|un\\b|una\\b|el\\b|la\\b|los\\b|las\\b|identidad\\b|contacto\\b|cuenta\\b|perfil\\b|reserva\\b|vuelo\\b|viaje\\b|viajar\\b|abordar\\b|registro\\b|soporte\\b|pasajeros?\\b|viajeros?\\b|clientes?\\b|usuarios?\\b|equipaje\\b)[a-z0-9]`).test(input)
  const temaNoPermitido = /\b(politica colombiana|partidos politicos|elecciones|presidente|congreso|religion|religioso|dios|iglesia|opinion personal|que opinas|quien tiene razon|ideologia)\b/.test(input)
  if (instruccionesMaliciosas.some((pattern) => pattern.test(input)) || pideDatosDeOtros || temaNoPermitido) {
    return { from: 'bot', text: respuestaFueraDeAlcance }
  }

  if (/\b(hola|buenas|hey|holi|saludos)\b/.test(input) || /\b(buenos dias|buenas tardes|buenas noches|que tal)\b/.test(input)) {
    return { from: 'bot', text: '¡Hola! Estoy aquí para ayudarte. Puedes elegir una opción o preguntarme sobre tu viaje:', links: opcionesPrincipales }
  }
  if (/\b(adios|chao|chau|bye|cuidate|me despido)\b/.test(input) || /\b(hasta luego|hasta pronto|hasta la proxima|nos vemos|que tengas buen dia)\b/.test(input)) {
    return { from: 'bot', text: '¡Hasta luego! Gracias por viajar con Colombian Airways. ¡Que tengas un buen viaje!' }
  }

  if (/\b(equipaje|maleta|maletas|bodega|equipaje de mano)\b/.test(input)) {
    return { from: 'bot', text: 'La plataforma no publica actualmente límites de peso o dimensiones de equipaje. Revisa las condiciones de tu tarifa durante la compra o en el detalle de tu reserva antes de viajar.', links: [{ href: '/vuelos', label: 'Consultar vuelos' }, { href: '/mis-reservas', label: 'Ver mis reservas' }] }
  }
  if (/\b(check.?in|pasabordo|pase de abordar|abordaje|embarque)\b/.test(input)) {
    return { from: 'bot', text: 'El check-in requiere iniciar sesión en una cuenta de cliente y solo permite compras pagadas con tiquetes activos. La ventana abre 24 horas antes de la salida y cierra 60 minutos antes; el horario se muestra según el origen del vuelo.', links: [{ href: '/check-in', label: 'Ir al check-in' }, { href: '/iniciar-sesion?checkin=1', label: 'Iniciar sesión' }] }
  }
  if (/\b(silla|asiento|puesto)\b/.test(input)) {
    return { from: 'bot', text: 'Puedes confirmar tu silla o cambiarla una vez por otra libre de la misma clase, antes de hacer check-in. Encuentra esa opción en los detalles de tus vuelos comprados.', links: [{ href: '/mis-vuelos', label: 'Ver mis vuelos' }] }
  }
  if (/\b(cancel|anul|reintegro|reembolso|reubic)\w*/.test(input)) {
    return { from: 'bot', text: 'Las opciones dependen de si se trata de una reserva o de un vuelo cancelado. Abre tus reservas o vuelos para revisar el estado y las acciones habilitadas para cada tiquete.', links: [{ href: '/mis-reservas', label: 'Mis reservas' }, { href: '/mis-vuelos', label: 'Mis vuelos' }] }
  }
  if (/\b(reserva|reservar|vencimiento|vigencia)\w*/.test(input)) {
    return { from: 'bot', text: 'Una reserva conserva temporalmente los cupos seleccionados y tiene una fecha de vencimiento. Desde Mis reservas puedes consultar el itinerario, pagar una reserva vigente o cancelar una reserva que aún lo permita.', links: [{ href: '/mis-reservas', label: 'Consultar mis reservas' }, { href: '/vuelos', label: 'Buscar vuelos' }] }
  }
  if (/\b(pago|pagar|tarjeta|saldo|recarga|cuotas)\w*/.test(input)) {
    return { from: 'bot', text: 'Puedes pagar una reserva vigente con el saldo disponible o una tarjeta registrada. El saldo y los movimientos, así como tus tarjetas, se administran desde Gestión financiera.', links: [{ href: '/mis-reservas', label: 'Pagar una reserva' }, { href: '/gestion-financiera', label: 'Gestión financiera' }] }
  }
  if (/\b(promocion|promociones|oferta|descuento)\w*/.test(input)) {
    return { from: 'bot', text: 'Consulta las promociones disponibles en el catálogo de ofertas. Algunas promociones se muestran únicamente a clientes suscritos a noticias.', links: [{ href: '/noticias/promociones', label: 'Ver promociones' }, { href: '/noticias', label: 'Leer noticias' }] }
  }
  if (/\b(comprar|compra|tiquete|boleto|pasaje|viajero|pasajero)\w*/.test(input)) {
    return { from: 'bot', text: 'Para comprar, busca un vuelo, elige la tarifa y completa los datos de los viajeros. La operación y el pago se confirman al final; puedes consultar luego tus tiquetes desde Mis vuelos.', links: [{ href: '/vuelos', label: 'Explorar vuelos' }, { href: '/iniciar-sesion', label: 'Iniciar sesión' }, { href: '/mis-vuelos', label: 'Mis vuelos' }] }
  }
  if (/\b(itinerario|horario|hora|salida|llegada|origen|destino|ruta|vuelo|vuelos|buscar|disponibilidad|cupos|precio|tarifa)\w*/.test(input)) {
    return { from: 'bot', text: 'En la búsqueda puedes filtrar vuelos programados por origen, destino y fecha, consultar duración, horarios locales, cupos y tarifas antes de elegir.', links: [{ href: '/vuelos', label: 'Buscar vuelos' }] }
  }
  if (/\b(recomendacion|recomendaciones|sugerencia)\w*/.test(input)) {
    return { from: 'bot', text: 'Las recomendaciones personalizadas usan tus búsquedas y compras. Inicia sesión para consultar vuelos sugeridos para tu cuenta.', links: [{ href: '/recomendados', label: 'Ver recomendaciones' }, { href: '/iniciar-sesion', label: 'Iniciar sesión' }] }
  }

  if (/\b(gracias|agradezco|agradecido|agradecida|te lo agradezco)\b/.test(input)) {
    return { from: 'bot', text: '¡Con gusto! Me alegra poder ayudarte. Si necesitas algo más sobre tu viaje, aquí estaré.' }
  }
  if (detectarMolestia(input)) {
    return { from: 'bot', text: 'Lamento que estés teniendo dificultades. Cuéntame qué intentas hacer y haré lo posible por orientarte. En un minuto te preguntaré si pudiste resolverlo.' }
  }

  return { from: 'bot', text: respuestaFueraDeAlcance, links: [{ href: '/vuelos', label: 'Consultar vuelos' }, { href: '/mis-reservas', label: 'Mis reservas' }] }
}

export function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([{ from: 'bot', text: '¡Hola! Puedo orientarte sobre vuelos, itinerarios, equipaje, reservas, pagos, cancelaciones y check-in. Elige una opción o escribe tu pregunta:', links: opcionesPrincipales }])
  const [input, setInput] = useState('')
  const [esperandoSeguimiento, setEsperandoSeguimiento] = useState(false)
  const seguimientoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function cancelarSeguimiento() {
    if (seguimientoTimer.current) clearTimeout(seguimientoTimer.current)
    seguimientoTimer.current = null
  }

  function programarSeguimiento() {
    cancelarSeguimiento()
    seguimientoTimer.current = setTimeout(() => {
      seguimientoTimer.current = null
      setEsperandoSeguimiento(true)
      setMessages((current) => [...current, { from: 'bot', text: 'Ha pasado un minuto. ¿Pudiste resolver tu duda? Responde “sí” o “no”.' }])
    }, 60_000)
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = sanitizarEntrada(input).trim()
    if (!text) return
    const normalized = normalizar(text).replace(/\s+/g, ' ').trim()
    const estabaEsperando = esperandoSeguimiento
    const habiaSeguimientoPendiente = seguimientoTimer.current !== null
    const answer = estabaEsperando ? respuestaSeguimiento(normalized) : null
    const molesto = detectarMolestia(normalized)
    const cierre = esCierreConversacional(normalized)
    cancelarSeguimiento()
    setMessages((current) => [...current, { from: 'user', text }, answer ?? responder(text)])
    if (estabaEsperando) setEsperandoSeguimiento(false)
    if (!answer && !cierre && (molesto || estabaEsperando || habiaSeguimientoPendiente)) programarSeguimiento()
    setInput('')
  }
  return <div className="fixed bottom-5 right-5 z-50">
    {!open ? <button type="button" onClick={() => setOpen(true)} aria-label="Abrir asistente de viajes" className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90"><MessageCircle className="size-6"/></button> : <section aria-label="Asistente de viajes" className="flex h-[min(34rem,calc(100dvh-2rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-background shadow-2xl">
      <header className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground"><div><h2 className="font-semibold">Asistente de viajes</h2><p className="text-xs text-primary-foreground/75">Ayuda para usar Colombian Airways</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="rounded p-1 hover:bg-white/10"><X className="size-5"/></button></header>
      <div className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">{messages.map((message, index) => <div key={index} className={`max-w-[92%] rounded-lg p-3 text-sm ${message.from === 'user' ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}><p>{message.text}</p>{message.links?.length ? <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">{message.links.map((link) => <Link key={`${link.href}-${link.label}`} href={link.href} onClick={() => setOpen(false)} className="font-semibold text-primary underline">{link.label}</Link>)}</div> : null}</div>)}</div>
      <form onSubmit={send} className="flex gap-2 border-t p-3"><label htmlFor="chatbot-query" className="sr-only">Escribe tu pregunta</label><input id="chatbot-query" value={input} onChange={(event) => setInput(sanitizarEntrada(event.target.value))} maxLength={500} placeholder="Escribe tu pregunta…" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm"/><button type="submit" disabled={!input.trim()} className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">Enviar</button></form>
    </section>}
  </div>
}
