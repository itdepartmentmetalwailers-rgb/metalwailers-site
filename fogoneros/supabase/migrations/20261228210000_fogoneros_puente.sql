-- Vistas y toques de la página que está entre el anuncio y WhatsApp, por día argentino.
create table if not exists public.fg_puente_dia (
  fecha date not null,
  anuncio text not null check (anuncio in ('medidas', 'errores', 'cinco', 'fabrica')),
  evento text not null check (evento in ('vista', 'toque', 'otra')),
  cantidad integer not null default 0,
  primary key (fecha, anuncio, evento)
);
alter table public.fg_puente_dia enable row level security;
revoke all on public.fg_puente_dia from anon, authenticated;

create or replace function public.fg_contar_puente(p_anuncio text, p_evento text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.fg_puente_dia (fecha, anuncio, evento, cantidad)
  values ((now() at time zone 'America/Argentina/Buenos_Aires')::date, p_anuncio, p_evento, 1)
  on conflict (fecha, anuncio, evento) do update set cantidad = public.fg_puente_dia.cantidad + 1;
$$;
revoke execute on function public.fg_contar_puente(text, text) from public, anon, authenticated;
grant select, insert, update on public.fg_puente_dia to service_role;
grant execute on function public.fg_contar_puente(text, text) to service_role;
