'use client'

import { useState, useTransition } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cerrarSesion } from '@/app/actions/auth'
import { limpiarBorradoresReservaCliente } from '@/lib/reservas/borrador-cliente'

export function LogoutButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const [pendiente, startTransition] = useTransition()

  return (
    <>
      <Button
        variant="ghost"
        size={iconOnly ? 'icon' : 'lg'}
        onClick={() => setAbierto(true)}
        aria-label={iconOnly ? 'Cerrar sesión' : undefined}
        title={iconOnly ? 'Cerrar sesión' : undefined}
        className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
      >
        <LogOut aria-hidden="true" />
        {!iconOnly && <span>Cerrar sesión</span>}
      </Button>
      <AlertDialog open={abierto} onOpenChange={setAbierto}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Deseas cerrar sesión?</AlertDialogTitle>
            <AlertDialogDescription>
              Tendrás que ingresar tu usuario y contraseña nuevamente para acceder a tu cuenta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pendiente}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={pendiente}
              onClick={() => { limpiarBorradoresReservaCliente(); startTransition(() => cerrarSesion()) }}
            >
              {pendiente ? 'Cerrando…' : 'Cerrar sesión'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
