const CLAVE_BORRADOR_CLIENTE = 'sgta-reserva-borrador:'

export function claveBorradorReserva(userId?: string | null) {
  return userId ? `${CLAVE_BORRADOR_CLIENTE}${userId}` : 'sgta-reserva-borrador'
}

/** Elimina únicamente borradores asociados a cuentas; conserva el flujo de visitantes. */
export function limpiarBorradoresReservaCliente() {
  if (typeof window === 'undefined') return
  for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
    const key = sessionStorage.key(index)
    if (key?.startsWith(CLAVE_BORRADOR_CLIENTE)) sessionStorage.removeItem(key)
  }
}
