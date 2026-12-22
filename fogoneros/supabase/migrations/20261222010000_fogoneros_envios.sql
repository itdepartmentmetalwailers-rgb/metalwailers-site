-- Sección Envíos: lo que se cobró de verdad por cada envío. Sin datos del cliente a propósito.
create table if not exists public.fg_envios (
  id uuid primary key default gen_random_uuid(),
  localidad text not null check (char_length(localidad) between 2 and 120),
  provincia text not null check (char_length(provincia) between 2 and 60),
  km integer not null check (km between 0 and 5000),
  medida text check (medida in ('p60', 'p80', 'p100', 'p120', 'campero100', 'carreton100', 'carreton120')),
  via text not null check (via in ('propio', 'andreani')),
  monto integer not null check (monto between 1000 and 5000000),
  fecha date not null,
  autor text,
  creado timestamptz not null default now()
);

alter table public.fg_envios enable row level security;
drop policy if exists fg_envios_equipo on public.fg_envios;
create policy fg_envios_equipo on public.fg_envios for select to authenticated using ((select public.fg_es_equipo()));

revoke all on public.fg_envios from anon, authenticated;
grant select on public.fg_envios to authenticated;
grant all on public.fg_envios to service_role;
