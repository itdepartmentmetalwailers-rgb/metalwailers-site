-- El saludo de Año Nuevo con video (Manuel, 31/12/2026): a quién le sale y qué pasó con cada uno.
-- Una fila por chat: se reclama antes de mandar, así nadie lo recibe dos veces.
create table if not exists public.fg_saludos (
  chat_id uuid primary key references public.fg_chats(id) on delete cascade,
  orden integer not null,
  armado_at timestamptz not null default now(),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'tomado', 'enviado', 'error', 'salteado')),
  tomado_at timestamptz,
  pausa_s integer,
  motivo text
);
create index if not exists fg_saludos_pendientes on public.fg_saludos (orden) where estado = 'pendiente';
alter table public.fg_saludos enable row level security;
revoke all on public.fg_saludos from anon, authenticated;
grant select, insert, update, delete on public.fg_saludos to service_role;
