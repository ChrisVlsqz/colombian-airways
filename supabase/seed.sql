-- Catálogo base reproducible: 32 capitales departamentales y ciudades
-- internacionales utilizadas por HU-09.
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

-- La migración de conectividad agrega esta columna; mantener las categorías
-- correctas también cuando el catálogo se repuebla después de migrar.
UPDATE public.ciudad
SET categoria_conectividad = CASE
  WHEN nombre = 'Bogotá' AND pais = 'Colombia' THEN 'HUB_NACIONAL'
  WHEN nombre = 'Medellín' AND pais = 'Colombia' THEN 'HUB_INTERNACIONAL'
  WHEN pais = 'Colombia' AND nombre IN ('Cali', 'Barranquilla', 'Bucaramanga', 'Pereira', 'San Andrés', 'Cartagena', 'Santa Marta') THEN 'IMPORTANTE_TURISTICA'
  WHEN pais = 'Colombia' THEN 'SECUNDARIA'
  ELSE 'INTERNACIONAL'
END;
