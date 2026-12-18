create table if not exists public.mw_pedidos (
  id uuid primary key default gen_random_uuid(),
  numero integer generated always as identity,
  cliente text not null check (char_length(cliente) between 1 and 120),
  telefono text not null default '',
  descripcion text not null default '',
  tipos text[] not null default '{}',
  etapas jsonb not null default '[]',
  estado text not null default 'pendiente' check (estado in ('por_confirmar','pendiente','en_proceso','frenado','terminado','entregado')),
  estado_antes text,
  motivo text,
  presupuesto numeric(14,2),
  pagos jsonb not null default '[]',
  entrega date,
  origen text not null default 'manual' check (origen in ('manual','whatsapp')),
  historial jsonb not null default '[]',
  archivado boolean not null default false,
  es_demo boolean not null default false,
  demo_base date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint mw_pedidos_frenado_con_motivo check (estado <> 'frenado' or coalesce(motivo, '') <> '')
);

create index if not exists mw_pedidos_vivos on public.mw_pedidos (estado) where not archivado;

-- Sin policies a propósito: el proyecto lo comparten otras apps con signups abiertos, así que
-- sólo entra el servidor del panel con la service role. Cuando haya usuarios por persona,
-- las policies pasan por mw_es_equipo().
alter table public.mw_pedidos enable row level security;
revoke all on public.mw_pedidos from anon, authenticated;
grant select, insert, update, delete on public.mw_pedidos to service_role;
