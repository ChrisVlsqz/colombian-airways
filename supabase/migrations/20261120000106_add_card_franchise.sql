begin;

alter table public.tarjeta
  add column franquicia text not null default 'OTRA';

alter table public.tarjeta
  add constraint tarjeta_franquicia_check
  check (franquicia in ('VISA', 'MASTERCARD', 'AMEX', 'DISCOVER', 'DINERS', 'JCB', 'UNIONPAY', 'OTRA'));

commit;
