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

export function LogoutButton() {
  const [abierto, setAbierto] = useState(false)
  const [pendiente, startTransition] = useTransition()

  return (
    <>
      <Button
        variant="ghost"
        size="lg"
        onClick={() => setAbierto(true)}
        className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"
      >
        <LogOut aria-hidden="true" />
        <span className="hidden sm:inline">Cerrar sesión</span>
        <span className="sr-only sm:hidden">Cerrar sesión</span>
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
              onClick={() => startTransition(() => cerrarSesion())}
            >
              {pendiente ? 'Cerrando…' : 'Cerrar sesión'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
