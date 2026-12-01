BEGIN;

-- reserva_compra es ahora el carrito persistente: conserva los vuelos elegidos,
-- sus tiquetes, el estado de reserva y su vencimiento sin una tabla puente.
-- El vínculo anterior solo apuntaba al carrito legado y no contiene datos de vuelo.
ALTER TABLE IF EXISTS public.reserva_compra
  DROP COLUMN IF EXISTS carrito_id;

-- item_carrito puede haber sido retirado manualmente en algunos entornos.
DROP TABLE IF EXISTS public.item_carrito;
DROP TABLE IF EXISTS public.carrito;

COMMIT;
