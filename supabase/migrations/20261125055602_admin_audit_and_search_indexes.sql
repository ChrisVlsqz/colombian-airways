BEGIN;

CREATE TABLE IF NOT EXISTS public.auditoria_admin (
  id serial PRIMARY KEY,
  administrador_id text,
  administrador_nombre text NOT NULL,
  administrador_correo text NOT NULL,
  accion text NOT NULL,
  modulo text NOT NULL,
  entidad text NOT NULL,
  registro_id text,
  valores_anteriores text,
  valores_nuevos text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auditoria_admin_fecha_idx ON public.auditoria_admin (created_at DESC);
CREATE INDEX IF NOT EXISTS auditoria_admin_actor_idx ON public.auditoria_admin (administrador_id, created_at DESC);
CREATE INDEX IF NOT EXISTS auditoria_admin_modulo_accion_idx ON public.auditoria_admin (modulo, accion, created_at DESC);
ALTER TABLE public.auditoria_admin ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auditoria_admin FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS vuelo_estado_fecha_idx ON public.vuelo (estado, fecha_salida, hora_salida);
CREATE INDEX IF NOT EXISTS user_admin_created_idx ON public."user" ("createdAt", id) WHERE role = 'administrador';
COMMIT;
