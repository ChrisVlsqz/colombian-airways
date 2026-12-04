BEGIN;

CREATE OR REPLACE FUNCTION public.validar_regla_ruta_aerea() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE origen public.ciudad%ROWTYPE; destino public.ciudad%ROWTYPE;
BEGIN
  SELECT * INTO STRICT origen FROM public.ciudad WHERE id = NEW.origen_id;
  SELECT * INTO STRICT destino FROM public.ciudad WHERE id = NEW.destino_id;
  IF NEW.tipo = 'INTERNACIONAL' THEN
    IF origen.pais = destino.pais
      OR NOT ((origen.pais = 'Colombia' AND origen.nombre IN ('Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena') AND destino.categoria_conectividad = 'INTERNACIONAL' AND destino.es_destino_internacional)
        OR (destino.pais = 'Colombia' AND destino.nombre IN ('Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena') AND origen.categoria_conectividad = 'INTERNACIONAL' AND origen.es_destino_internacional)) THEN
      RAISE EXCEPTION 'Ruta internacional directa no permitida: % → %', origen.nombre, destino.nombre;
    END IF;
  ELSE
    IF origen.pais <> 'Colombia' OR destino.pais <> 'Colombia' OR origen.pais <> destino.pais THEN
      RAISE EXCEPTION 'Ruta nacional directa no permitida: % → %', origen.nombre, destino.nombre;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

INSERT INTO public.ruta_aerea (origen_id, destino_id, tipo, frecuencia_diaria_minima)
SELECT origen.id, destino.id, 'INTERNACIONAL', 4
FROM public.ciudad origen
JOIN public.ciudad destino ON origen.id <> destino.id
WHERE origen.pais = 'Colombia'
  AND origen.nombre IN ('Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena')
  AND destino.categoria_conectividad = 'INTERNACIONAL'
  AND destino.es_destino_internacional
ON CONFLICT (origen_id, destino_id) DO UPDATE SET
  tipo = EXCLUDED.tipo,
  frecuencia_diaria_minima = EXCLUDED.frecuencia_diaria_minima,
  activa = true;

INSERT INTO public.ruta_aerea (origen_id, destino_id, tipo, frecuencia_diaria_minima)
SELECT destino.id, origen.id, 'INTERNACIONAL', 4
FROM public.ciudad origen
JOIN public.ciudad destino ON origen.id <> destino.id
WHERE origen.pais = 'Colombia'
  AND origen.nombre IN ('Pereira', 'Bogotá', 'Medellín', 'Cali', 'Cartagena')
  AND destino.categoria_conectividad = 'INTERNACIONAL'
  AND destino.es_destino_internacional
ON CONFLICT (origen_id, destino_id) DO UPDATE SET
  tipo = EXCLUDED.tipo,
  frecuencia_diaria_minima = EXCLUDED.frecuencia_diaria_minima,
  activa = true;

COMMIT;
