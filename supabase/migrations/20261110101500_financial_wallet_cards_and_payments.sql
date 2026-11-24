begin;

create table public.tarjeta (
  id serial primary key,
  user_id text not null references public."user"("id") on delete cascade,
  tipo text not null check (tipo in ('CREDITO', 'DEBITO')),
  titular text not null check (length(trim(titular)) between 2 and 120),
  ultimos_cuatro varchar(4) not null check (ultimos_cuatro ~ '^[0-9]{4}$'),
  token_cifrado text not null unique,
  mes_vencimiento integer not null check (mes_vencimiento between 1 and 12),
  anio_vencimiento integer not null check (anio_vencimiento between 2020 and 2200),
  created_at timestamp without time zone not null default now(),
  updated_at timestamp without time zone not null default now()
);
create index tarjeta_user_id_idx on public.tarjeta(user_id);

create table public.movimiento_financiero (
  id serial primary key,
  cuenta_financiera_id integer not null references public.cuenta_financiera(id) on delete restrict,
  tipo text not null check (tipo in ('RECARGA', 'DEBITO', 'REINTEGRO')),
  valor numeric(12, 2) not null check (valor > 0),
  referencia text not null unique,
  created_at timestamp without time zone not null default now()
);
create index movimiento_cuenta_fecha_idx on public.movimiento_financiero(cuenta_financiera_id, created_at desc);

create function public.rechazar_cambio_movimiento_financiero()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  raise exception 'Los movimientos financieros son inmutables';
end;
$$;
revoke all on function public.rechazar_cambio_movimiento_financiero() from public, anon, authenticated;
create trigger movimiento_financiero_inmutable
before update or delete on public.movimiento_financiero
for each row execute function public.rechazar_cambio_movimiento_financiero();

create table public.pago (
  id serial primary key,
  user_id text not null references public."user"("id") on delete restrict,
  tarjeta_id integer references public.tarjeta(id) on delete set null,
  metodo text not null check (metodo in ('SALDO', 'TARJETA')),
  valor numeric(12, 2) not null check (valor > 0),
  referencia text not null unique,
  estado text not null check (estado in ('APROBADO')),
  created_at timestamp without time zone not null default now(),
  check ((metodo = 'TARJETA' and tarjeta_id is not null) or (metodo = 'SALDO' and tarjeta_id is null))
);
create index pago_user_created_idx on public.pago(user_id, created_at desc);

insert into public.cuenta_financiera(user_id)
select id from public."user" where role = 'cliente'
on conflict (user_id) do nothing;

alter table public.tarjeta enable row level security;
alter table public.movimiento_financiero enable row level security;
alter table public.pago enable row level security;
revoke all privileges on table public.tarjeta, public.movimiento_financiero, public.pago from anon, authenticated;
revoke all privileges on sequence public.tarjeta_id_seq, public.movimiento_financiero_id_seq, public.pago_id_seq from anon, authenticated;

commit;
