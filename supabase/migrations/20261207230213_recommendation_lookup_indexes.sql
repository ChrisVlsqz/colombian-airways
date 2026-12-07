CREATE INDEX IF NOT EXISTS busqueda_registrada_user_created_idx
  ON public.busqueda_registrada (user_id, created_at);

CREATE INDEX IF NOT EXISTS reserva_compra_cliente_tipo_idx
  ON public.reserva_compra (cliente_id, tipo);

CREATE INDEX IF NOT EXISTS tiquete_reserva_created_idx
  ON public.tiquete (reserva_compra_id, created_at);
