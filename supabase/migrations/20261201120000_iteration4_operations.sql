begin;

alter table public.reserva_compra
  add column if not exists reemplaza_reserva_id integer references public.reserva_compra(id) on delete set null;

alter table public.tiquete
  add column if not exists pdf_pasabordo text;

alter table public.tiquete
  add column if not exists silla_confirmada boolean not null default false,
  add column if not exists cambios_silla integer not null default 0,
  add column if not exists checkin_en timestamptz;

insert into public.parametro_sistema (clave, valor, descripcion) values
  ('CHECKIN_APERTURA_HORAS', '24', 'Horas antes de la salida para abrir el check-in'),
  ('CHECKIN_CIERRE_MINUTOS', '60', 'Minutos antes de la salida para cerrar el check-in')
on conflict (clave) do nothing;

create index if not exists tiquete_documento_vuelo_activo_idx
  on public.tiquete (vuelo_id, pasajero_id) where estado = 'ACTIVO';

commit;
