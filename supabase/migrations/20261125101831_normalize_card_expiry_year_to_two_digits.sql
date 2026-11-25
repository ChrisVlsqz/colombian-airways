BEGIN;

ALTER TABLE public.tarjeta DROP CONSTRAINT IF EXISTS tarjeta_anio_vencimiento_check;
UPDATE public.tarjeta
SET anio_vencimiento = anio_vencimiento % 100
WHERE anio_vencimiento > 99;
ALTER TABLE public.tarjeta
  ADD CONSTRAINT tarjeta_anio_vencimiento_check
  CHECK (anio_vencimiento BETWEEN 0 AND 99);

COMMIT;
