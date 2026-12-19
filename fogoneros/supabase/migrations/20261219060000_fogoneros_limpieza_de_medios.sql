alter table public.fg_mensajes add column if not exists media_vencida_at timestamptz;

create index if not exists fg_mensajes_media_path_idx on public.fg_mensajes (media_path) where media_path is not null;

-- Suelta las filas y devuelve los archivos a borrar. Borrar el objeto es de la API de Storage
-- (borrar storage.objects por SQL deja el archivo ocupando lugar); si esa parte falla, el
-- archivo queda sin ninguna fila que lo use y sale como huérfano en la corrida siguiente.
-- Sólo mira media/ y salientes/: catalogo/, bienvenida/ y backup/ no vencen nunca.
create or replace function public.fg_vencer_medios(p_tope bigint, p_objetivo bigint, p_limite int default 500)
returns table (ruta text, motivo text, bytes bigint)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_total bigint;
begin
  select coalesce(sum((o.metadata->>'size')::bigint), 0) into v_total from storage.objects o;

  return query
  with uso as (
    select m.media_path, max(m.creado) as ultimo, bool_or(m.autor = 'cliente') as de_cliente
    from public.fg_mensajes m where m.media_path is not null group by m.media_path
  ),
  objetos as (
    select o.name,
           coalesce((o.metadata->>'size')::bigint, 0) as peso,
           coalesce(o.metadata->>'mimetype', '') as mime,
           u.media_path is null as suelto,
           coalesce(u.de_cliente, false) as de_cliente,
           greatest(o.created_at, o.updated_at, u.ultimo) as ultimo
    from storage.objects o left join uso u on u.media_path = o.name
    where o.bucket_id = 'fogoneros'
      and (o.name like 'media/%' or o.name like 'salientes/%')
      and not exists (select 1 from public.fg_producto_medios pm where pm.path = o.name)
      and not exists (select 1 from public.fg_config c where c.audio_path = o.name)
  ),
  viejos as (
    select b.*, case
      when b.suelto and b.ultimo < now() - interval '2 days' then 'huerfano'
      when b.mime like 'video/%' and b.ultimo < now() - interval '30 days' then 'video'
      when b.mime like 'audio/%' and b.ultimo < now() - interval '60 days' then 'audio'
      when b.ultimo < now() - interval '120 days' then 'archivo'
    end as motivo
    from objetos b
  ),
  restante as (select v_total - coalesce(sum(v.peso) filter (where v.motivo is not null), 0) as total from viejos v),
  -- Si con lo vencido no alcanza, sale lo más pesado y menos útil primero; las fotos y
  -- comprobantes del cliente, al final. Lo de las últimas 24 h no se toca.
  fila as (
    select v.name, coalesce(sum(v.peso) over (
      order by case when v.mime like 'video/%' then 0 when v.mime like 'audio/%' then 1 when not v.de_cliente then 2 else 3 end, v.ultimo, v.name
      rows between unbounded preceding and 1 preceding), 0) as antes
    from viejos v where v.motivo is null and v.ultimo < now() - interval '1 day'
  ),
  elegidos as (
    select v.name, v.peso, coalesce(v.motivo, 'tope') as motivo
    from viejos v left join fila f on f.name = v.name cross join restante r
    where v.motivo is not null or (f.name is not null and r.total > p_tope and r.total - f.antes > p_objetivo)
    order by (v.motivo is null), v.ultimo
    limit p_limite
  ),
  soltados as (
    update public.fg_mensajes m set media_path = null, media_vencida_at = now()
    from elegidos e where m.media_path = e.name
  )
  select e.name, e.motivo, e.peso from elegidos e;
end;
$$;

revoke all on function public.fg_vencer_medios(bigint, bigint, int) from public, anon, authenticated;
grant execute on function public.fg_vencer_medios(bigint, bigint, int) to service_role;
