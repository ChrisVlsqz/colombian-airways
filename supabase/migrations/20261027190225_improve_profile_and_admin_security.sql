begin;

-- Normalize identifiers for comparisons. Review existing duplicate values before applying
-- if this index creation fails; no user records are removed by this migration.
create unique index if not exists user_email_lower_unique on public."user" (lower("email"));
create unique index if not exists user_username_lower_unique on public."user" (lower("username")) where "username" is not null;
alter table public."user" add column if not exists active boolean not null default true;

alter table public.perfil rename column dni to numero_documento;
alter table public.perfil add column tipo_documento text not null default 'CC';
alter table public.perfil add column pais_origen text;
alter table public.perfil add column departamento text;
alter table public.perfil add column municipio text;

-- Preserve existing free-form billing data in the new additional information field.
alter table public.perfil rename column direccion_facturacion to direccion_adicional;
alter table public.perfil add column tipo_via text not null default 'Otra';
alter table public.perfil add column numero_via text not null default 'Sin número';
alter table public.perfil add column complemento_via text;

create unique index perfil_documento_unico on public.perfil (tipo_documento, upper(numero_documento)) where numero_documento is not null;
create index if not exists mensaje_cliente_fecha_idx on public.mensaje (cliente_id, created_at desc);

commit;
