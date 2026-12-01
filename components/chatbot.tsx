'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { MessageCircle, X } from 'lucide-react'

type Message = { from: 'bot' | 'user'; text: string; href?: string; label?: string }
const topics = [
  { keys: ['vuelo', 'buscar', 'ruta'], text: 'Para consultar rutas y cupos, abre la búsqueda de vuelos. Elige origen, destino y fecha; después podrás revisar tarifas y reservar.', href: '/vuelos', label: 'Buscar vuelos' },
  { keys: ['reserva', 'reservar'], text: 'Las reservas se conservan hasta su vencimiento. Consulta el estado, paga una reserva o cancélala desde Mis reservas.', href: '/mis-reservas', label: 'Mis reservas' },
  { keys: ['compra', 'pagar', 'pago', 'cancelar compra'], text: 'Consulta tus vuelos pagados y las acciones disponibles desde Mis vuelos.', href: '/mis-vuelos', label: 'Ver mis vuelos' },
  { keys: ['check-in', 'check in', 'pasabordo', 'pasabordo'], text: 'Busca tu compra con el código de reserva o documento. El check-in está disponible durante la ventana que el sistema configura para cada vuelo.', href: '/check-in', label: 'Hacer check-in' },
  { keys: ['cancelacion vuelo', 'cancelación vuelo', 'vuelo cancelado', 'reintegro', 'reubic'], text: 'Si cancelamos tu vuelo, consulta las opciones de reintegro o reubicación en Mis vuelos.', href: '/mis-vuelos', label: 'Resolver vuelo cancelado' },
  { keys: ['silla', 'asiento'], text: 'Antes del check-in puedes confirmar tu silla o cambiarla una vez por otra libre de la misma clase desde Mis vuelos.', href: '/mis-vuelos', label: 'Cambiar o confirmar silla' },
  { keys: ['recomend', 'sugerencia'], text: 'Los vuelos recomendados se basan en tus búsquedas y compras anteriores. Si todavía no hay historial, mostramos próximos vuelos disponibles.', href: '/recomendados', label: 'Ver recomendaciones' },
]

function respond(input: string): Message {
  const normalized = input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (['datos personales', 'otro usuario', 'otra persona', 'correo de', 'documento de'].some((keyword) => normalized.includes(keyword))) return { from: 'bot', text: 'No puedo consultar ni mostrar datos personales de otros pasajeros. Si necesitas ayuda con tu propia compra, busca el tiquete con su código de reserva o documento.', href: '/check-in', label: 'Consultar mis tiquetes' }
  if (normalized.includes('comprar') || normalized.includes('comprar tiquete')) return { from: 'bot', text: 'Puedes buscar vuelos y seleccionar una tarifa disponible. Para continuar con la compra necesitas iniciar sesión o crear una cuenta; el asistente no realiza pagos ni compras por ti.', href: '/iniciar-sesion', label: 'Iniciar sesión o registrarse' }
  const match = topics.find((topic) => topic.keys.some((keyword) => normalized.includes(keyword.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))))
  return match ? { from: 'bot', ...match } : { from: 'bot', text: 'No reconocí la consulta. Puedo orientarte sobre vuelos, reservas, compras, check-in, cancelaciones, sillas o recomendaciones.' }
}

export function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([{ from: 'bot', text: 'Hola. ¿En qué te ayudo? Puedes preguntar por vuelos, reservas, compras, check-in o cancelaciones.' }])
  const [input, setInput] = useState('')
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text) return
    setMessages((current) => [...current, { from: 'user', text }, respond(text)])
    setInput('')
  }
  return <div className="fixed bottom-5 right-5 z-50">
    {!open ? <button type="button" onClick={() => setOpen(true)} aria-label="Abrir asistente de viajes" className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90"><MessageCircle className="size-6"/></button> : <section aria-label="Asistente de viajes" className="flex h-[min(34rem,calc(100dvh-2rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-background shadow-2xl">
      <header className="flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground"><div><h2 className="font-semibold">Asistente de viajes</h2><p className="text-xs text-primary-foreground/75">Ayuda para usar Colombian Airways</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="rounded p-1 hover:bg-white/10"><X className="size-5"/></button></header>
      <div className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">{messages.map((message, index) => <div key={index} className={`max-w-[92%] rounded-lg p-3 text-sm ${message.from === 'user' ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted'}`}><p>{message.text}</p>{message.href && <Link href={message.href} onClick={() => setOpen(false)} className="mt-2 inline-block font-semibold text-primary underline">{message.label}</Link>}</div>)}</div>
      <form onSubmit={send} className="flex gap-2 border-t p-3"><label htmlFor="chatbot-query" className="sr-only">Escribe tu pregunta</label><input id="chatbot-query" value={input} onChange={(event) => setInput(event.target.value)} maxLength={500} placeholder="Escribe tu pregunta…" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm"/><button type="submit" disabled={!input.trim()} className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">Enviar</button></form>
    </section>}
  </div>
}
