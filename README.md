# Colombian Airways

Plataforma web para buscar vuelos, reservar y comprar tiquetes, realizar check-in y administrar las operaciones de una aerolínea. Incluye experiencias separadas para visitantes, clientes, administradores y usuarios root.

## Funcionalidades

- Búsqueda de vuelos directos e itinerarios de una escala, con filtros de fecha, horario y precio.
- Reservas para trayectos de ida o ida y regreso, selección de asientos y consulta de disponibilidad.
- Compra con saldo de cuenta o tarjeta registrada; gestión de reservas, pagos y reembolsos dentro del sistema.
- Check-in individual por pasajero, pasabordo en PDF y envío al titular de la cuenta y al correo registrado del pasajero.
- Administración de vuelos, rutas, promociones, noticias, ciudades e imágenes.
- Mensajería entre clientes y administradores, auditoría y herramientas de gestión de usuarios.
- Asistente de ayuda para visitantes y clientes; no se muestra a administradores ni a usuarios root.

### Reglas principales de vuelos

- Se permiten vuelos nacionales directos entre ciudades colombianas del catálogo.
- Los vuelos internacionales directos desde Colombia salen de Pereira, Bogotá, Medellín, Cali o Cartagena y conectan con destinos internacionales activos.
- Las conexiones tienen una escala y respetan el tiempo mínimo y máximo configurado en el sistema (60 y 360 minutos por defecto).
- La búsqueda y la compra solo admiten vuelos con más de dos horas antes de la salida. El check-in abre 24 horas antes y cierra 60 minutos antes.
- Las reservas vencen a las 24 horas o dos horas antes del primer vuelo, lo que ocurra primero.

## Tecnologías

- Next.js 16 con App Router y React 19
- TypeScript
- PostgreSQL en Supabase y Drizzle ORM
- Better Auth para autenticación y sesiones
- Supabase Storage para imágenes de destinos
- Tailwind CSS
- SMTP para notificaciones transaccionales

## Requisitos

- Node.js 20.9 o posterior
- pnpm 12 (el repositorio declara `pnpm@12.3.4` en `package.json`)
- Un proyecto de Supabase con PostgreSQL
- Credenciales SMTP para enviar correos de verificación y notificaciones

## Desarrollo local

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd colombian-airways
   corepack enable
   pnpm install
   ```

2. Crea `.env.local` a partir de `.env.example` y completa las variables. Consulta la tabla de configuración más abajo.

   ```bash
   cp .env.example .env.local
   ```

   En PowerShell puedes usar:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Vincula el proyecto Supabase y aplica las migraciones desde la raíz del repositorio:

   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npx supabase db push --dry-run
   npx supabase db push
   ```

   Revisa el resultado de `--dry-run` antes de aplicar cambios. Las migraciones crean y actualizan el esquema, índices, rutas, parámetros, políticas de seguridad y recursos de almacenamiento. La autenticación de la aplicación usa Better Auth; no configures Supabase Auth para iniciar sesión en Colombian Airways.

4. Inicia Next.js:

   ```bash
   pnpm dev
   ```

5. Abre [http://localhost:3000](http://localhost:3000).

Reinicia el servidor después de cambiar `.env.local`. No subas ese archivo al repositorio.

## Variables de entorno

| Variable | Requerida | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Sí | URL de conexión PostgreSQL de Supabase. Usa la cadena de **Session pooler** proporcionada por Supabase. |
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL del proyecto Supabase, utilizada por los clientes de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | Clave publicable de Supabase. Está diseñada para estar disponible en el cliente; el acceso a datos sigue restringido por las políticas correspondientes. |
| `SUPABASE_SECRET_KEY` | Sí | Clave secreta de servidor para operaciones de almacenamiento. Nunca la expongas en el navegador. |
| `BETTER_AUTH_URL` | Sí en producción | URL canónica de la aplicación, por ejemplo `https://tu-sitio.netlify.app`. En local usa `http://localhost:3000`. |
| `BETTER_AUTH_SECRET` | Sí | Secreto aleatorio para Better Auth y la protección de sesiones. Usa al menos 32 caracteres. |
| `ROOT_ID` | Sí para inicializar root | Identificador de la cuenta root que se crea durante el primer acceso. |
| `ROOT_INITIAL_PASSWORD` | Sí para inicializar root | Contraseña inicial root. Better Auth requiere al menos 8 caracteres; se debe cambiar al entrar por primera vez. |
| `CRON_SECRET` | Sí para tareas periódicas | Secreto compartido que protege las rutas de mantenimiento. Usa al menos 16 caracteres aleatorios. |
| `SMTP_HOST` | Sí para enviar correo | Host del servidor SMTP. |
| `SMTP_PORT` | Sí para enviar correo | Puerto SMTP; normalmente 465 para TLS implícito o 587 para STARTTLS. |
| `SMTP_USER` | Sí para enviar correo | Cuenta autenticada y remitente SMTP. |
| `SMTP_PASS` | Sí para enviar correo | Contraseña o credencial SMTP. |
| `CARD_TOKEN_SECRET` | Opcional | Secreto dedicado para tokens de tarjeta. Si no se configura, la aplicación usa `BETTER_AUTH_SECRET`. |

`NEXT_PUBLIC_*` se incluye en el bundle del cliente. Nunca pongas secretos de servidor, contraseñas, `DATABASE_URL` o `SUPABASE_SECRET_KEY` en variables con ese prefijo.

Las imágenes de destinos se guardan en Supabase Storage. Las imágenes que se cargan para vuelos y noticias se escriben actualmente en `data/uploads/` del sistema de archivos local; en entornos serverless como Netlify ese almacenamiento no es persistente ni compartido entre instancias. Para producción, usa URLs externas para esos contenidos o migra esas cargas a un almacenamiento persistente antes de depender de ellas.

## Primer acceso root

Después de configurar la base de datos y las variables `ROOT_ID` y `ROOT_INITIAL_PASSWORD`, inicia sesión con esas credenciales. El primer acceso crea la cuenta si todavía no existe y exige cambiar la contraseña antes de abrir el panel root. La cuenta root gestiona cuentas administrativas y controles globales.

## Scripts

```bash
pnpm dev                         # Servidor local de desarrollo
pnpm build                       # Compilación de producción
pnpm start                       # Sirve la compilación de producción
pnpm test                        # Pruebas unitarias disponibles
pnpm run seed:red-aerea          # Inspecciona la red y prepara vuelos de ejemplo
pnpm run seed:red-aerea -- --ejecutar  # Escribe los datos de ejemplo en la base
```

El poblador de vuelos requiere `DATABASE_URL`. Sin `--ejecutar` no inserta los vuelos de ejemplo. Revisa el script antes de ejecutar una carga en una base compartida.

## Despliegue en Netlify

El repositorio incluye [`netlify.toml`](netlify.toml) con el comando `pnpm run build`. Conecta el repositorio en Netlify y configura las variables de entorno anteriores en la configuración del sitio; define `BETTER_AUTH_URL` con el dominio público definitivo y vuelve a desplegar tras cambiarlas. Netlify adapta las funciones de Next.js App Router, Server Actions y Route Handlers mediante su adaptador actual, sin que este proyecto fije una versión del plugin. Consulta la [guía oficial de Next.js en Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/).

### Tareas periódicas

La aplicación expone estas rutas protegidas por `CRON_SECRET`:

- `GET /api/cron/limpieza-operaciones`: actualiza vencimientos de reservas, libera cupos y procesa notificaciones pendientes.
- `GET /api/cron/archivar-vuelos`: sincroniza el estado de los vuelos realizados.

Next.js no las ejecuta por sí solo. Configura un planificador para llamarlas con el encabezado `Authorization: Bearer <CRON_SECRET>`; programa la limpieza con frecuencia suficiente para procesar correos y vencimientos, y el archivo de vuelos periódicamente. Netlify Scheduled Functions solo se ejecutan automáticamente en despliegues publicados y requieren una función programada que invoque estas rutas. Consulta la [documentación oficial de Scheduled Functions](https://docs.netlify.com/build/functions/scheduled-functions/).

Ejemplo de invocación manual:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  https://TU_DOMINIO/api/cron/limpieza-operaciones
```

## Rutas principales

| Ruta | Descripción |
| --- | --- |
| `/` | Inicio y vuelos recomendados |
| `/vuelos` | Búsqueda de vuelos |
| `/itinerarios/[segmentos]` | Detalle de itinerario con escala |
| `/registro`, `/iniciar-sesion` | Registro e inicio de sesión |
| `/reservar/[vueloId]` | Reserva de vuelos |
| `/mis-reservas`, `/pasarela-pago` | Gestión y pago de reservas |
| `/mis-vuelos`, `/check-in` | Tiquetes y check-in |
| `/noticias`, `/noticias/promociones` | Noticias y promociones |
| `/mensajes` | Mensajes para clientes |
| `/admin/dashboard`, `/admin/vuelos` | Panel y operaciones administrativas |
| `/admin/mensajes`, `/admin/noticias` | Atención y contenido |
| `/root` | Panel de administración global |

## Base de datos y seguridad

- Mantén los cambios de esquema como nuevas migraciones SQL en `supabase/migrations/` y aplícalos con `npx supabase db push`.
- No cambies el esquema solo desde el dashboard de Supabase: el historial de migraciones debe permanecer sincronizado con el repositorio.
- El acceso a PostgreSQL se hace desde el servidor con `DATABASE_URL`. El proyecto no usa Supabase Auth para las sesiones de la aplicación.
- Las claves y contraseñas de producción se configuran como variables del entorno de despliegue, nunca en Git.

## Documentación adicional

- [Configuración de Supabase](supabase/README.md)
- [Requisitos del sistema](docs/Lab%20Software%20-%20Requisitos%20rev.%202.0.md)
- [Historias de usuario y mockups](docs/Lab%20Software%20-%20Historias%20de%20Usuario%20y%20Mockups%20rev.%202.0.md)
