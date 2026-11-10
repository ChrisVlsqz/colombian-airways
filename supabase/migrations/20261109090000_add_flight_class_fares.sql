ALTER TABLE public.vuelo
  ADD COLUMN IF NOT EXISTS costo_economica numeric(12, 2),
  ADD COLUMN IF NOT EXISTS costo_primera numeric(12, 2);

UPDATE public.vuelo
SET costo_economica = COALESCE(costo_economica, costo_persona),
    costo_primera = COALESCE(costo_primera, ROUND(costo_persona * 1.5, 2));

ALTER TABLE public.vuelo
  ALTER COLUMN costo_economica SET NOT NULL,
  ALTER COLUMN costo_primera SET NOT NULL;
