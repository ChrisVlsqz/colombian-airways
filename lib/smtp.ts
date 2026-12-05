import net from 'node:net'
import tls from 'node:tls'
import type { Duplex } from 'node:stream'
import { generarPasabordo } from '@/lib/pasabordo-pdf'
import type { ConfirmacionCompraCorreo } from '@/lib/notificaciones'

type SmtpConfig = { host: string; port: number; user: string; pass: string }

class SmtpSession {
  private buffer = ''
  private waiting: ((value: string) => void) | null = null
  private socket: Duplex

  constructor(socket: Duplex) {
    this.socket = socket
    this.listen(socket)
  }

  private listen(socket: Duplex) {
    socket.setEncoding('utf8')
    socket.on('data', (chunk: string) => {
      this.buffer += chunk
      if (this.waiting && /\r?\n$/.test(this.buffer)) {
        const lines = this.buffer.split(/\r?\n/).filter(Boolean)
        if (lines.length && /^\d{3} /.test(lines[lines.length - 1])) {
          const resolve = this.waiting
          this.waiting = null
          this.buffer = ''
          resolve(lines.join('\n'))
        }
      }
    })
    socket.on('error', () => this.rejectWaiter())
    socket.on('close', () => this.rejectWaiter())
  }

  private rejectWaiter() {
    if (this.waiting) {
      const resolve = this.waiting
      this.waiting = null
      resolve('')
    }
  }

  private async response() {
    if (this.waiting) throw new Error('SMTP response already pending')
    const lines = this.buffer.split(/\r?\n/).filter(Boolean)
    if (lines.length && /^\d{3} /.test(lines[lines.length - 1])) {
      this.buffer = ''
      return lines.join('\n')
    }
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiting = null
        reject(new Error('SMTP timeout'))
      }, 15_000)
      this.waiting = (value) => { clearTimeout(timer); resolve(value) }
    })
  }

  async greeting() {
    const answer = await this.response()
    if (!answer.startsWith('220')) throw new Error('SMTP server rejected the connection')
  }

  async command(value: string, codes: number[]) {
    const result = this.response()
    this.socket.write(`${value}\r\n`)
    let answer: string
    try { answer = await result } catch (error) {
      const step = value.startsWith('From:') ? 'DATA_BODY' : value.split(/\s/, 1)[0] || 'GREETING'
      throw new Error(`SMTP ${step} timeout`, { cause: error })
    }
    const code = Number(answer.slice(0, 3))
    if (!answer || !codes.includes(code)) throw new Error(`SMTP command rejected (${code || 'connection closed'})`)
    return answer
  }

  async upgrade(host: string) {
    const raw = this.socket
    raw.removeAllListeners('data')
    raw.removeAllListeners('error')
    raw.removeAllListeners('close')
    const secure = tls.connect({ socket: raw as net.Socket, servername: host, rejectUnauthorized: true })
    await new Promise<void>((resolve, reject) => {
      secure.once('secureConnect', resolve)
      secure.once('error', reject)
    })
    this.socket = secure
    this.buffer = ''
    this.listen(secure)
  }

  close() { this.socket.end() }
}

function config(): SmtpConfig {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
  const port = Number(SMTP_PORT)
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP configuration is incomplete')
  }
  return { host: SMTP_HOST, port, user: SMTP_USER, pass: SMTP_PASS }
}

function encodeHeader(value: string) {
  return `=?UTF-8?B?${Buffer.from(value).toString('base64')}?=`
}

function encodeBody(value: string | Buffer) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, 'utf8')
  return bytes.toString('base64').replace(/.{1,76}/g, '$&\r\n').trimEnd()
}

export class EntregaCorreoIncierta extends Error {
  constructor() {
    super('El servidor SMTP cerró la conexión sin confirmar si aceptó el mensaje.')
    this.name = 'EntregaCorreoIncierta'
  }
}

function esRechazoSmtpExplicito(error: unknown) {
  return error instanceof Error && /SMTP command rejected \(\d{3}\)/.test(error.message)
}

async function enviarCorreo(email: string, asunto: string, texto: string, html: string) {
  const smtp = config()
  let socket: Duplex
  if (smtp.port === 465) {
    socket = tls.connect({ host: smtp.host, port: smtp.port, servername: smtp.host, rejectUnauthorized: true })
    await new Promise<void>((resolve, reject) => {
      socket.once('secureConnect', resolve)
      socket.once('error', reject)
    })
  } else {
    socket = net.connect({ host: smtp.host, port: smtp.port })
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve)
      socket.once('error', reject)
    })
  }

  const session = new SmtpSession(socket)
  let entregaIniciada = false
  let entregaAceptada = false
  try {
    await session.greeting()
    await session.command('EHLO colombianairways.local', [250])
    if (smtp.port !== 465) {
      await session.command('STARTTLS', [220])
      await session.upgrade(smtp.host)
      await session.command('EHLO colombianairways.local', [250])
    }
    await session.command('AUTH LOGIN', [334])
    await session.command(Buffer.from(smtp.user).toString('base64'), [334])
    await session.command(Buffer.from(smtp.pass).toString('base64'), [235])
    await session.command(`MAIL FROM:<${smtp.user}>`, [250])
    await session.command(`RCPT TO:<${email}>`, [250, 251])
    await session.command('DATA', [354])

    const boundary = `ca_${crypto.randomUUID().replaceAll('-', '')}`
    const data = [
      `From: ${encodeHeader('Colombian Airways')} <${smtp.user}>`,
      `To: <${email}>`,
      `Subject: ${encodeHeader(asunto)}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      encodeBody(texto),
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      encodeBody(html),
      `--${boundary}--`,
      '.',
    ].join('\r\n')
    entregaIniciada = true
    try {
      await session.command(data, [250])
      entregaAceptada = true
    } catch (error) {
      if (!esRechazoSmtpExplicito(error)) throw new EntregaCorreoIncierta()
      throw error
    }
    try { await session.command('QUIT', [221]) } catch { /* El servidor ya confirmó el mensaje con 250. */ }
  } catch (error) {
    if (entregaIniciada && !entregaAceptada && !(error instanceof EntregaCorreoIncierta) && !esRechazoSmtpExplicito(error)) {
      throw new EntregaCorreoIncierta()
    }
    throw error
  } finally {
    session.close()
  }
}

function escaparHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export async function enviarCorreoOtp(email: string, nombre: string, codigo: string, motivo: 'registro' | 'cambio-correo' | 'recuperacion' | 'checkin') {
  const accion = motivo === 'registro' ? 'completar tu registro' : motivo === 'cambio-correo' ? 'confirmar tu nuevo correo' : motivo === 'checkin' ? 'verificar tu identidad para el check-in' : 'recuperar tu contraseña'
  const nombreHtml = escaparHtml(nombre)
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#1b1d22"><div style="max-width:560px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#6f0303;color:#fff;padding:24px 32px;font-size:20px;font-weight:bold">Colombian Airways</div><div style="padding:32px"><p>Hola ${nombreHtml},</p><p>Usa este código para ${accion}:</p><p style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#6f0303;margin:24px 0">${codigo}</p><p>El código vence en 15 minutos. Si no solicitaste este proceso, puedes ignorar este mensaje.</p></div></div></body></html>`
  const asunto = motivo === 'checkin' ? 'Código de verificación para tu check-in' : 'Tu código de verificación'
  await enviarCorreo(email, asunto, `Hola ${nombre}, tu código para ${accion} es ${codigo}. Vence en 15 minutos.`, html)
}

export async function enviarClaveTemporalAdministrador(email: string, usuario: string, clave: string) {
  const usuarioHtml = escaparHtml(usuario)
  const claveHtml = escaparHtml(clave)
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#1b1d22"><div style="max-width:560px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#6f0303;color:#fff;padding:24px 32px;font-size:20px;font-weight:bold">Colombian Airways</div><div style="padding:32px"><p>Hola ${usuarioHtml},</p><p>Se creó tu cuenta de administrador. Inicia sesión con tu usuario y esta clave temporal:</p><p style="font-size:22px;font-weight:bold;color:#6f0303;margin:24px 0">${claveHtml}</p><p>Por seguridad, el sistema te solicitará cambiarla antes de acceder a los módulos.</p></div></div></body></html>`
  await enviarCorreo(email, 'Clave temporal de tu cuenta administradora', `Hola ${usuario}, tu clave temporal es ${clave}. El sistema te pedirá cambiarla al iniciar sesión.`, html)
}

export async function enviarAvisoVueloCancelado(email: string, codigoVuelo: string, origen: string, destino: string, fechaHora: string) {
  const codigoHtml = escaparHtml(codigoVuelo)
  const origenHtml = escaparHtml(origen)
  const destinoHtml = escaparHtml(destino)
  const fechaHtml = escaparHtml(fechaHora)
  const asunto = `Aviso de cancelación del vuelo ${codigoVuelo}`
  const texto = `El vuelo ${codigoVuelo} de ${origen} a ${destino}, programado para ${fechaHora}, fue cancelado. Inicia sesión para elegir el reintegro o la reubicación de tu tiquete.`
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#1b1d22"><div style="max-width:560px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#6f0303;color:#fff;padding:24px 32px;font-size:20px;font-weight:bold">Colombian Airways</div><div style="padding:32px"><h1 style="font-size:22px">Vuelo cancelado</h1><p>El vuelo <strong>${codigoHtml}</strong> (${origenHtml} – ${destinoHtml}), programado para ${fechaHtml}, fue cancelado.</p><p>Inicia sesión para elegir el reintegro o la reubicación de tu tiquete.</p></div></div></body></html>`
  await enviarCorreo(email, asunto, texto, html)
  return { asunto }
}

export async function enviarNotificacionTransaccional(email: string, asunto: string, cuerpo: string) {
  const safeSubject = escaparHtml(asunto)
  const safeBody = escaparHtml(cuerpo).replace(/\n/g, '<br>')
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#1b1d22"><div style="max-width:560px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#6f0303;color:#fff;padding:24px 32px;font-size:20px;font-weight:bold">Colombian Airways</div><div style="padding:32px"><h1 style="font-size:22px">${safeSubject}</h1><p>${safeBody}</p></div></div></body></html>`
  await enviarCorreo(email, asunto, cuerpo, html)
}

export async function enviarCorreoConfirmacionCompra(email: string, asunto: string, datos: ConfirmacionCompraCorreo) {
  const nombre = escaparHtml(datos.clienteNombre)
  const codigo = escaparHtml(datos.codigoReserva)
  const referencia = escaparHtml(datos.referenciaPago)
  const metodo = datos.metodoPago === 'SALDO' ? 'Saldo disponible' : 'Tarjeta registrada'
  const metodoHtml = escaparHtml(metodo)
  const total = datos.totalPagado.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
  const checkinUrl = `${(process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').replace(/\/+$/, '')}/check-in`
  const tickets = datos.tickets.map((ticket) => ({
    ...ticket,
    claseLegible: ticket.clase === 'PRIMERA' ? 'Primera clase' : 'Económica',
  }))
  const vuelosHtml = tickets.map((ticket) => `<li style="margin:0 0 16px"><strong>Vuelo ${escaparHtml(ticket.codigoVuelo)}</strong><br>${escaparHtml(ticket.origen)} → ${escaparHtml(ticket.destino)}<br>Salida: ${escaparHtml(ticket.fechaSalida)} · ${escaparHtml(ticket.horaSalida)} (hora local)<br>Pasajero: ${escaparHtml(ticket.pasajero)} · ${escaparHtml(ticket.claseLegible)} · silla ${ticket.silla}</li>`).join('')
  const vuelosTexto = tickets.map((ticket) => `Vuelo ${ticket.codigoVuelo}: ${ticket.origen} → ${ticket.destino}; salida ${ticket.fechaSalida} ${ticket.horaSalida} (hora local); pasajero ${ticket.pasajero}; clase ${ticket.claseLegible}; silla ${ticket.silla}.`).join('\n')
  const texto = [
    `Hola ${datos.clienteNombre}, tu compra fue confirmada.`,
    `Código de reserva/compra: ${datos.codigoReserva}`,
    vuelosTexto,
    `Total pagado: ${total}. Medio de pago: ${metodo}. Referencia: ${datos.referenciaPago}.`,
    `Para realizar el check-in, visita ${checkinUrl}.`,
  ].join('\n\n')
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#1b1d22"><div style="max-width:620px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#6f0303;color:#fff;padding:24px 32px;font-size:20px;font-weight:bold">Colombian Airways</div><div style="padding:32px"><p>Hola ${nombre},</p><p>Tu compra fue confirmada correctamente. Conserva este código para consultar tus tiquetes y hacer check-in:</p><div style="margin:24px 0;padding:20px;text-align:center;background:#f8eeee;border-radius:10px"><span style="display:block;font-size:12px;color:#1b1d22">CÓDIGO DE RESERVA / COMPRA</span><strong style="display:block;margin-top:8px;font-size:30px;letter-spacing:1px;color:#6f0303">${codigo}</strong></div><h2 style="font-size:18px">Detalles del vuelo y pasajeros</h2><ul style="padding-left:20px">${vuelosHtml}</ul><div style="margin-top:24px;padding:16px;background:#f4f4f5;border-radius:8px"><p style="margin:0 0 8px"><strong>Total pagado:</strong> ${escaparHtml(total)}</p><p style="margin:0 0 8px"><strong>Medio de pago:</strong> ${metodoHtml}</p><p style="margin:0"><strong>Referencia:</strong> ${referencia}</p></div><p style="margin:28px 0 0"><a href="${escaparHtml(checkinUrl)}" style="display:inline-block;padding:12px 20px;background:#6f0303;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold">Ir al check-in</a></p></div></div></body></html>`
  await enviarCorreo(email, asunto, texto, html)
}

export async function enviarCorreoPasabordo(destinatarios: string[], asunto: string, cuerpo: string, datos: Parameters<typeof generarPasabordo>[0]) {
  const emails = [...new Set(destinatarios.map((email) => email.trim().toLowerCase()).filter(Boolean))]
  if (!emails.length || emails.length > 2 || emails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error('Los destinatarios del pasabordo no son válidos.')
  }
  const smtp = config()
  let socket: Duplex
  if (smtp.port === 465) {
    socket = tls.connect({ host: smtp.host, port: smtp.port, servername: smtp.host, rejectUnauthorized: true })
    await new Promise<void>((resolve, reject) => { socket.once('secureConnect', resolve); socket.once('error', reject) })
  } else {
    socket = net.connect({ host: smtp.host, port: smtp.port })
    await new Promise<void>((resolve, reject) => { socket.once('connect', resolve); socket.once('error', reject) })
  }
  const session = new SmtpSession(socket)
  let entregaIniciada = false
  let entregaAceptada = false
  try {
    await session.greeting(); await session.command('EHLO colombianairways.local', [250])
    if (smtp.port !== 465) { await session.command('STARTTLS', [220]); await session.upgrade(smtp.host); await session.command('EHLO colombianairways.local', [250]) }
    await session.command('AUTH LOGIN', [334]); await session.command(Buffer.from(smtp.user).toString('base64'), [334]); await session.command(Buffer.from(smtp.pass).toString('base64'), [235])
    await session.command(`MAIL FROM:<${smtp.user}>`, [250])
    for (const email of emails) await session.command(`RCPT TO:<${email}>`, [250, 251])
    await session.command('DATA', [354])
    const boundary = `ca_${crypto.randomUUID().replaceAll('-', '')}`
    const html = `<!doctype html><html><body style="font-family:Arial,sans-serif"><p>${escaparHtml(cuerpo).replace(/\n/g, '<br>')}</p></body></html>`
    const pdf = generarPasabordo(datos)
    const data = [
      `From: ${encodeHeader('Colombian Airways')} <${smtp.user}>`, `To: <${emails[0]}>`, ...(emails.length > 1 ? [`Cc: <${emails[1]}>`] : []), `Subject: ${encodeHeader(asunto)}`, 'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${boundary}"`, '',
      `--${boundary}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', encodeBody(html),
      `--${boundary}`, `Content-Type: application/pdf; name="pasabordo-${datos.codigoVuelo}.pdf"`,
      `Content-Disposition: attachment; filename="pasabordo-${datos.codigoVuelo}.pdf"`, 'Content-Transfer-Encoding: base64', '',
      encodeBody(Buffer.from(pdf)),
      `--${boundary}--`, '.',
    ].join('\r\n')
    entregaIniciada = true
    try {
      await session.command(data, [250])
      entregaAceptada = true
    } catch (error) {
      if (!esRechazoSmtpExplicito(error)) throw new EntregaCorreoIncierta()
      throw error
    }
    try { await session.command('QUIT', [221]) } catch { /* El servidor ya confirmó el mensaje con 250. */ }
  } catch (error) {
    if (entregaIniciada && !entregaAceptada && !(error instanceof EntregaCorreoIncierta) && !esRechazoSmtpExplicito(error)) {
      throw new EntregaCorreoIncierta()
    }
    throw error
  } finally { session.close() }
}
