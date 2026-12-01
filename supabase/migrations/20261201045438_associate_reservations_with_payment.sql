BEGIN;

ALTER TABLE public.reserva_compra
  ADD COLUMN IF NOT EXISTS pago_id integer REFERENCES public.pago(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS reserva_compra_pago_id_idx
  ON public.reserva_compra (pago_id);

COMMIT;
