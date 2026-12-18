alter table public.mw_pedidos
  add column if not exists chat text,
  add column if not exists pagos_por_confirmar jsonb not null default '[]';

create index if not exists mw_pedidos_chat on public.mw_pedidos (chat) where chat is not null and not archivado;

create table if not exists public.mw_wa_chats (
  chat text primary key,
  nombre text not null default '',
  motivo text not null check (motivo in ('excluido', 'descartado')),
  created_at timestamptz not null default now()
);

-- Sólo se guarda un mensaje si su chat tiene un pedido: del resto no queda ni el texto.
create table if not exists public.mw_wa_mensajes (
  id text primary key,
  chat text not null,
  pedido_id uuid not null references public.mw_pedidos (id) on delete cascade,
  de_santi boolean not null default false,
  tipo text not null default 'texto',
  texto text not null default '',
  at timestamptz not null default now()
);
create index if not exists mw_wa_mensajes_pedido on public.mw_wa_mensajes (pedido_id, at);

-- Sólo el id, para no procesar dos veces un mensaje que el gateway reintenta. Sin chat ni contenido.
create table if not exists public.mw_wa_vistos (
  id text primary key,
  at timestamptz not null default now()
);

create table if not exists public.mw_wa_conexion (
  id boolean primary key default true check (id),
  estado text not null,
  motivo text,
  at timestamptz not null default now()
);

alter table public.mw_wa_chats enable row level security;
alter table public.mw_wa_mensajes enable row level security;
alter table public.mw_wa_vistos enable row level security;
alter table public.mw_wa_conexion enable row level security;
revoke all on public.mw_wa_chats, public.mw_wa_mensajes, public.mw_wa_vistos, public.mw_wa_conexion from anon, authenticated;
grant select, insert, update, delete on public.mw_wa_chats, public.mw_wa_mensajes, public.mw_wa_vistos, public.mw_wa_conexion to service_role;
