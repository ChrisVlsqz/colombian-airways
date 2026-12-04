import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Toaster } from '@/components/ui/sonner'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { InactivityWatcher } from '@/components/inactivity-watcher'
import { obtenerUsuarioActual, tieneSesionInvalida } from '@/lib/session'
import { InvalidSessionGuard } from '@/components/invalid-session-guard'
import { TimeFormatProvider } from '@/components/time-format-provider'
import { PublicSidebarShell } from '@/components/public-sidebar'
import { VisitorSessionInit } from '@/components/visitor-session-init'
import { MINUTOS_INACTIVIDAD_SESION } from '@/lib/auth'
import { Chatbot } from '@/components/chatbot'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Colombian Airways | Compra y reserva de tiquetes aéreos',
    template: '%s | Colombian Airways',
  },
  description:
    'Compra y reserva tus tiquetes aéreos en línea con Colombian Airways. Vuelos nacionales e internacionales desde Colombia.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#6f0303',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const sesionInvalida = await tieneSesionInvalida()
  const usuario = await obtenerUsuarioActual()
  return (
    <html lang="es" className="light">
      <body className="flex min-h-dvh flex-col bg-background font-sans antialiased">
        <TimeFormatProvider>
          <SiteHeader usuario={usuario} />
          <VisitorSessionInit />
          <PublicSidebarShell usuario={usuario}>{children}</PublicSidebarShell>
          {usuario?.rol !== 'administrador' && usuario?.rol !== 'root' && <Chatbot />}
          <SiteFooter />
          <InvalidSessionGuard invalid={sesionInvalida} />
          {usuario && <InactivityWatcher minutos={MINUTOS_INACTIVIDAD_SESION} />}
          <Toaster richColors position="top-center" />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </TimeFormatProvider>
      </body>
    </html>
  )
}
