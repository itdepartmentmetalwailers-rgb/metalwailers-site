-- Conexión oficial de WhatsApp (coexistencia de Meta). El token va cifrado con META_WA_CLAVE y la
-- tabla es sólo del servidor: el panel mira fg_config.wa_via.
create table if not exists public.fg_meta_wa (
  id smallint primary key default 1 check (id = 1),
  activo boolean not null default false,
  waba_id text,
  phone_number_id text,
  numero text,
  token_cifrado text,
  conectado_at timestamptz,
  desconectado_at timestamptz,
  motivo text
);
alter table public.fg_meta_wa enable row level security;
revoke all on public.fg_meta_wa from anon, authenticated;
grant select, insert, update on public.fg_meta_wa to service_role;

alter table public.fg_config
  add column if not exists wa_via text not null default 'qr' check (wa_via in ('qr', 'meta'));

-- Para volver a pedirle el archivo a Meta si la descarga quedó a medias.
alter table public.fg_mensajes add column if not exists meta_media_id text;

-- Meta identifica así a quien escribe con nombre de usuario y no comparte su teléfono.
alter table public.fg_chats add column if not exists wa_usuario text unique;
