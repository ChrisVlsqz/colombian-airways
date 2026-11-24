BEGIN;

-- 32 capitales departamentales. Se conservan las banderas internacionales
-- de las ciudades colombianas autorizadas para origen.
INSERT INTO public.ciudad (
  nombre, pais, zona_horaria_iana, es_capital_nacional,
  es_origen_internacional, es_destino_internacional
) VALUES
  ('Leticia', 'Colombia', 'America/Bogota', true, false, false),
  ('Medellín', 'Colombia', 'America/Bogota', true, true, false),
  ('Arauca', 'Colombia', 'America/Bogota', true, false, false),
  ('Barranquilla', 'Colombia', 'America/Bogota', true, false, false),
  ('Cartagena', 'Colombia', 'America/Bogota', true, true, false),
  ('Tunja', 'Colombia', 'America/Bogota', true, false, false),
  ('Manizales', 'Colombia', 'America/Bogota', true, false, false),
  ('Florencia', 'Colombia', 'America/Bogota', true, false, false),
  ('Yopal', 'Colombia', 'America/Bogota', true, false, false),
  ('Popayán', 'Colombia', 'America/Bogota', true, false, false),
  ('Valledupar', 'Colombia', 'America/Bogota', true, false, false),
  ('Quibdó', 'Colombia', 'America/Bogota', true, false, false),
  ('Montería', 'Colombia', 'America/Bogota', true, false, false),
  ('Bogotá', 'Colombia', 'America/Bogota', true, true, false),
  ('Inírida', 'Colombia', 'America/Bogota', true, false, false),
  ('San José del Guaviare', 'Colombia', 'America/Bogota', true, false, false),
  ('Neiva', 'Colombia', 'America/Bogota', true, false, false),
  ('Riohacha', 'Colombia', 'America/Bogota', true, false, false),
  ('Santa Marta', 'Colombia', 'America/Bogota', true, false, false),
  ('Villavicencio', 'Colombia', 'America/Bogota', true, false, false),
  ('Pasto', 'Colombia', 'America/Bogota', true, false, false),
  ('Cúcuta', 'Colombia', 'America/Bogota', true, false, false),
  ('Mocoa', 'Colombia', 'America/Bogota', true, false, false),
  ('Armenia', 'Colombia', 'America/Bogota', true, false, false),
  ('Pereira', 'Colombia', 'America/Bogota', true, true, false),
  ('San Andrés', 'Colombia', 'America/Bogota', true, false, false),
  ('Bucaramanga', 'Colombia', 'America/Bogota', true, false, false),
  ('Sincelejo', 'Colombia', 'America/Bogota', true, false, false),
  ('Ibagué', 'Colombia', 'America/Bogota', true, false, false),
  ('Cali', 'Colombia', 'America/Bogota', true, true, false),
  ('Mitú', 'Colombia', 'America/Bogota', true, false, false),
  ('Puerto Carreño', 'Colombia', 'America/Bogota', true, false, false),
  ('Madrid', 'España', 'Europe/Madrid', false, false, true),
  ('Londres', 'Reino Unido', 'Europe/London', false, false, true),
  ('New York', 'Estados Unidos', 'America/New_York', false, false, true),
  ('Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires', false, false, true),
  ('Miami', 'Estados Unidos', 'America/New_York', false, false, true)
ON CONFLICT (nombre) DO UPDATE SET
  pais = EXCLUDED.pais,
  zona_horaria_iana = EXCLUDED.zona_horaria_iana,
  es_capital_nacional = EXCLUDED.es_capital_nacional,
  es_origen_internacional = EXCLUDED.es_origen_internacional,
  es_destino_internacional = EXCLUDED.es_destino_internacional;

-- Conserva la promoción activa más reciente por vuelo y cierra las demás.
-- Los tiquetes vendidos y sus valores_pagados no se modifican.
WITH promociones_ordenadas AS (
  SELECT id,
         row_number() OVER (PARTITION BY vuelo_id ORDER BY created_at DESC, id DESC) AS posicion
  FROM public.promocion
  WHERE activa = true
), promociones_cerradas AS (
  UPDATE public.promocion AS p
  SET activa = false,
      cupos_disponibles = 0
  FROM promociones_ordenadas AS orden
  WHERE p.id = orden.id AND orden.posicion > 1
  RETURNING p.id
)
UPDATE public.noticia AS n
SET activa = false
FROM promociones_cerradas AS cerrada
WHERE n.promocion_id = cerrada.id;

CREATE UNIQUE INDEX IF NOT EXISTS promocion_una_activa_por_vuelo_idx
  ON public.promocion (vuelo_id)
  WHERE activa = true;

COMMIT;
