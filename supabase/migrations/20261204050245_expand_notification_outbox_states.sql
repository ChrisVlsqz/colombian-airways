begin;

alter table public.notificacion_correo
  drop constraint if exists notificacion_correo_estado_check;

alter table public.notificacion_correo
  add constraint notificacion_correo_estado_check
  check (estado in ('PENDIENTE', 'ENVIANDO', 'ENVIADO', 'FALLIDO', 'RESULTADO_INCIERTO'));

commit;
