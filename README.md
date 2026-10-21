# Colombian Airways

Sistema web para la gestión de Colombian Airways. La primera iteración implementa registro e inicio de sesión por roles, edición de perfil, administración de cuentas root, suscripción a noticias y mensajería entre clientes y administradores.

## Tecnologías

- Next.js 16 y React 19
- TypeScript
- PostgreSQL en Supabase
- Drizzle ORM
- Better Auth
- Tailwind CSS

## Requisitos

- Node.js 20 o superior
- pnpm
- Un proyecto de Supabase con PostgreSQL

## Instalación y configuración

1. Instala las dependencias:

   ```bash
   pnpm install
   ```

2. Copia `.env.example` a `.env.local` y configura las variables:

   ```env
   DATABASE_URL="postgresql://..."
   ROOT_ID="root"
   ROOT_INITIAL_PASSWORD="una-clave-inicial-segura"
   ```

   Obtén `DATABASE_URL` desde **Connect** en Supabase. Copia la cadena de conexión PostgreSQL de **Session pooler** y conserva el host, usuario, puerto y opciones que proporciona Supabase. `.env.local` contiene secretos: no lo publiques ni lo subas a Git.

3. Aplica la migración inicial a tu proyecto Supabase desde la raíz del repositorio:

   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npx supabase db push --dry-run
   npx supabase db push
   ```

   Revisa el resultado de `--dry-run` antes de ejecutar el último comando. La migración crea las tablas, índices, claves foráneas, parámetros iniciales y políticas de seguridad. El proyecto usa Better Auth para autenticación; no requiere configurar Supabase Auth.

4. Inicia el servidor de desarrollo:

   ```bash
   pnpm dev
   ```

5. Abre [http://localhost:3000](http://localhost:3000).

## Primer acceso root

Después de aplicar la migración, el primer inicio con el valor de `ROOT_ID` y `ROOT_INITIAL_PASSWORD` crea la cuenta root. La aplicación pide cambiar la contraseña inicial antes de habilitar el panel root. Guarda ambos valores de forma segura y elige una contraseña inicial que tenga al menos 8 caracteres e incluya letras y números.

## Rutas principales

- `/` — Inicio
- `/registro` — Registro de clientes
- `/iniciar-sesion` — Acceso
- `/perfil` — Edición del perfil y contraseña
- `/noticias` — Gestión de suscripción a noticias
- `/mensajes` — Conversaciones para clientes
- `/admin/mensajes` — Bandeja de mensajes para administradores
- `/root` — Panel root para crear administradores
- `/root/cambiar-contrasena` — Cambio de contraseña root

## Scripts

```bash
pnpm dev      # Servidor local de desarrollo
pnpm build    # Compila la aplicación para producción
pnpm start    # Inicia la compilación de producción
```

## Migraciones futuras

Guarda los cambios de base de datos como nuevos archivos SQL en `supabase/migrations/` y aplícalos con `npx supabase db push`. Evita cambiar el esquema directamente en el panel de Supabase para mantener sincronizado el historial de migraciones.
