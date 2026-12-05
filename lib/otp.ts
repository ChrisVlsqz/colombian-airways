import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { verification } from '@/lib/db/schema'
import { enviarCorreoOtp } from '@/lib/smtp'

export type PropositoOtp = 'registro' | 'cambio-correo' | 'recuperacion' | 'checkin'
export type DatosOtp = {
  purpose: PropositoOtp
  subjectId: string
  email: string
  name: string
  attempts: number
  metadata?: Record<string, string>
  codeHash: string
}

const clave = (code: string) => createHash('sha256').update(code).digest('hex')

export async function crearOtp(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  challenge: string,
  purpose: PropositoOtp,
  subjectId: string,
  email: string,
  name: string,
  metadata?: Record<string, string>,
) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const data: DatosOtp = { purpose, subjectId, email, name, metadata, attempts: 0, codeHash: clave(code) }
  await tx.delete(verification).where(eq(verification.identifier, `otp:${challenge}`))
  await tx.insert(verification).values({
    id: randomBytes(16).toString('hex'),
    identifier: `otp:${challenge}`,
    value: JSON.stringify(data),
    expiresAt: new Date(Date.now() + 15 * 60_000),
  })
  return { code, data }
}

export function nuevoRetoOtp() { return randomBytes(32).toString('hex') }

export async function enviarOtp(email: string, name: string, code: string, purpose: PropositoOtp) {
  await enviarCorreoOtp(email, name, code, purpose)
}

export async function verificarOtp(challenge: string, code: string, purpose: PropositoOtp) {
  const [row] = await db.select().from(verification)
    .where(eq(verification.identifier, `otp:${challenge}`)).limit(1)
  if (!row || row.expiresAt <= new Date()) return { error: 'El código venció. Solicita uno nuevo.' } as const
  let data: DatosOtp
  try { data = JSON.parse(row.value) as DatosOtp } catch { return { error: 'No se pudo validar el código. Inicia el proceso nuevamente.' } as const }
  if (data.purpose !== purpose) return { error: 'El código no corresponde a este proceso.' } as const
  if (data.attempts >= 5) return { error: 'Se alcanzó el máximo de intentos. Solicita un código nuevo.' } as const
  const incoming = Buffer.from(clave(code), 'hex')
  const expected = Buffer.from(data.codeHash, 'hex')
  if (incoming.length !== expected.length || !timingSafeEqual(incoming, expected)) {
    data.attempts += 1
    await db.update(verification).set({ value: JSON.stringify(data), updatedAt: new Date() })
      .where(and(eq(verification.id, row.id), eq(verification.value, row.value)))
    return { error: 'El código ingresado no es correcto.' } as const
  }
  return { data, rowId: row.id } as const
}

export async function eliminarOtp(challenge: string) {
  await db.delete(verification).where(eq(verification.identifier, `otp:${challenge}`))
}
