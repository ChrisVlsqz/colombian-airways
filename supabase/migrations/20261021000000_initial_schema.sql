-- Initial schema for Colombian Airways.
-- Better Auth owns authentication; it does not use Supabase Auth tables.

begin;

create table public."user" (
  "id" text primary key,
  "name" text not null,
  "email" text not null unique,
  "emailVerified" boolean not null default false,
  "image" text,
  "createdAt" timestamp without time zone not null default now(),
  "updatedAt" timestamp without time zone not null default now(),
  "username" text unique,
  "displayUsername" text,
  "role" text not null default 'cliente',
  "mustChangePassword" boolean not null default false
);

create table public."session" (
  "id" text primary key,
  "expiresAt" timestamp without time zone not null,
  "token" text not null unique,
  "createdAt" timestamp without time zone not null default now(),
  "updatedAt" timestamp without time zone not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references public."user"("id") on delete cascade
);
create index session_user_id_idx on public."session" ("userId");

create table public."account" (
  "id" text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references public."user"("id") on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp without time zone,
  "refreshTokenExpiresAt" timestamp without time zone,
  "scope" text,
  "password" text,
  "createdAt" timestamp without time zone not null default now(),
  "updatedAt" timestamp without time zone not null default now()
);
create index account_user_id_idx on public."account" ("userId");

create table public."verification" (
  "id" text primary key,
  "identifier" text not null,
  "value" text not null,
  "expiresAt" timestamp without time zone not null,
  "createdAt" timestamp without time zone default now(),
  "updatedAt" timestamp without time zone default now()
);
create index verification_identifier_idx on public."verification" ("identifier");

create table public.perfil (
  user_id text primary key references public."user"("id") on delete cascade,
  dni text unique,
  nombres text,
  apellidos text,
  fecha_nacimiento date,
  lugar_nacimiento text,
  direccion_facturacion text,
  genero text,
  acepta_tratamiento_datos boolean not null default false,
  registro_completo boolean not null default false,
  created_at timestamp without time zone not null default now(),
  updated_at timestamp without time zone not null default now()
);

create table public.cuenta_financiera (
  id serial primary key,
  user_id text not null unique references public."user"("id") on delete cascade,
  saldo numeric not null default 0,
  created_at timestamp without time zone not null default now()
);

create table public.intento_login (
  identificador text primary key,
  intentos integer not null default 0,
  bloqueado_hasta timestamp without time zone,
  updated_at timestamp without time zone not null default now()
);

create table public.registro_actividad (
  id serial primary key,
  user_id text references public."user"("id") on delete set null,
  accion text not null,
  detalle text,
  created_at timestamp without time zone not null default now()
);
create index registro_actividad_user_id_idx on public.registro_actividad (user_id);

create table public.parametro_sistema (
  clave text primary key,
  valor text not null,
  descripcion text
);

create table public.suscripcion_noticias (
  user_id text primary key references public."user"("id") on delete cascade,
  activa boolean not null default true,
  suscrito_en timestamp without time zone not null default now(),
  cancelado_en timestamp without time zone
);

create table public.mensaje (
  id serial primary key,
  cliente_id text not null references public."user"("id") on delete cascade,
  remitente_id text not null references public."user"("id") on delete restrict,
  destinatario_id text references public."user"("id") on delete set null,
  texto text not null,
  leido boolean not null default false,
  created_at timestamp without time zone not null default now()
);
create index mensaje_cliente_created_idx on public.mensaje (cliente_id, created_at);
create index mensaje_remitente_id_idx on public.mensaje (remitente_id);
create index mensaje_destinatario_id_idx on public.mensaje (destinatario_id);

insert into public.parametro_sistema (clave, valor, descripcion) values
  ('MAX_INTENTOS_LOGIN', '5', 'Intentos fallidos antes del bloqueo temporal'),
  ('MINUTOS_BLOQUEO_LOGIN', '15', 'Duración del bloqueo tras intentos fallidos')
on conflict (clave) do nothing;

-- The application accesses these tables only from the trusted Next.js server.
-- Keep the Supabase Data API roles from reading or changing application data.
alter table public."user" enable row level security;
alter table public."session" enable row level security;
alter table public."account" enable row level security;
alter table public."verification" enable row level security;
alter table public.perfil enable row level security;
alter table public.cuenta_financiera enable row level security;
alter table public.intento_login enable row level security;
alter table public.registro_actividad enable row level security;
alter table public.parametro_sistema enable row level security;
alter table public.suscripcion_noticias enable row level security;
alter table public.mensaje enable row level security;

revoke all privileges on table
  public."user", public."session", public."account", public."verification",
  public.perfil, public.cuenta_financiera, public.intento_login,
  public.registro_actividad, public.parametro_sistema,
  public.suscripcion_noticias, public.mensaje
from anon, authenticated;
revoke all privileges on sequence
  public.cuenta_financiera_id_seq, public.registro_actividad_id_seq, public.mensaje_id_seq
from anon, authenticated;
alter default privileges in schema public
  revoke all privileges on tables from anon, authenticated;
alter default privileges in schema public
  revoke all privileges on sequences from anon, authenticated;

commit;
