import { createAuthClient } from 'better-auth/react'
import { usernameClient } from 'better-auth/client/plugins'
import { limpiarBorradoresReservaCliente } from '@/lib/reservas/borrador-cliente'

export const authClient = createAuthClient({
  plugins: [usernameClient()],
})

export async function logout() {
  try {
    await authClient.signOut()
  } finally {
    limpiarBorradoresReservaCliente()
  }
}
