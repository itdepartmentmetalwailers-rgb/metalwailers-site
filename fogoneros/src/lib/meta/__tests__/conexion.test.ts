import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearDoble, type Doble } from '@/lib/bot/__tests__/doble-supabase';
import { WEBM_CORTO } from './webm-corto';

const h = vi.hoisted(() => ({ doble: null as unknown }));
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: () => h.doble }));
vi.mock('@/lib/bot/modo', () => ({ SOLO_ESCUCHAR: false }));

import { enviarComoHumano, registrarYEnviar } from '@/lib/enviar';
import { bajarMedia, enviarAudio, enviarMedia, enviarTexto, mensajeDeEnvio } from '@/lib/evolution';
import { refrescarEstado } from '@/lib/vinculacion';
import { seguirLeads } from '@/lib/bot/leads';
import { conectarNumero } from '../alta';
import { apagarConexion, cifrar, descifrar, MOTIVO_VENTANA, ventanaCerrada } from '../conexion';
import { avisarBaja, marcarFallas } from '../novedades';

let d: Doble;
type Pedido = { url: string; metodo: string; cuerpo: unknown };
let pedidos: Pedido[];
let responder: (url: string, metodo: string) => { status?: number; json: unknown };
const HACE_UN_DIA = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();

function conectada(desde = HACE_UN_DIA) {
  d.tablas.fg_meta_wa = [{ id: 1, activo: true, waba_id: 'W1', phone_number_id: 'P1', token_cifrado: cifrar('el-token'), conectado_at: desde }];
  Object.assign(d.config(), { wa_via: 'meta' });
}

beforeEach(() => {
  vi.stubEnv('META_WA_CLAVE', 'ab'.repeat(32));
  vi.stubEnv('META_WA_APP_SECRET', 'secreto');
  vi.stubEnv('EVOLUTION_INSTANCE', 'fogoneros-mw');
  vi.stubEnv('EVOLUTION_API_URL', 'https://gateway.test');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  d = crearDoble();
  h.doble = d;
  pedidos = [];
  responder = () => ({ json: { messages: [{ id: 'wamid.N' }] } });
  vi.stubGlobal('fetch', async (url: string, op: RequestInit = {}) => {
    pedidos.push({ url, metodo: op.method ?? 'GET', cuerpo: typeof op.body === 'string' ? JSON.parse(op.body) : op.body });
    const r = responder(url, op.method ?? 'GET');
    return Response.json(r.json, { status: r.status ?? 200 });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('el token se guarda cifrado y vuelve igual; tocado no se abre', () => {
  const c = cifrar('EAAB');
  expect(c).not.toContain('EAAB');
  expect(descifrar(c)).toBe('EAAB');
  expect(() => descifrar(c.slice(0, -4) + 'AAAA')).toThrow();
});

describe('por dónde salen los mensajes', () => {
  it('sin conectar Meta sigue saliendo por el QR', async () => {
    responder = () => ({ json: { key: { id: 'W9' } } });
    expect(await enviarTexto('5491155550000', 'hola')).toBe('W9');
    expect(pedidos[0].url).toBe('https://gateway.test/message/sendText/fogoneros-mw');
  });
  it('conectado, el texto sale por Meta', async () => {
    conectada();
    expect(await enviarTexto('5491155550000', 'hola')).toBe('wamid.N');
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]).toMatchObject({ url: 'https://graph.facebook.com/v24.0/P1/messages', cuerpo: { to: '5491155550000', type: 'text', text: { body: 'hola' } } });
  });
  it('a quien no comparte el teléfono se le escribe por su usuario', async () => {
    conectada();
    await enviarTexto('AR.123abc@usuario', 'hola');
    expect(pedidos[0].cuerpo).toMatchObject({ recipient: 'AR.123abc' });
    expect(pedidos[0].cuerpo).not.toHaveProperty('to');
  });
  it('lo grabado en el panel sale como nota de voz', async () => {
    conectada();
    responder = (url) => ({ json: url.endsWith('/media') ? { id: 'M1' } : { messages: [{ id: 'wamid.A' }] } });
    expect(await enviarAudio('5491155550000', WEBM_CORTO)).toBe('wamid.A');
    expect((pedidos[0].cuerpo as FormData).get('type')).toBe('audio/ogg');
    expect(pedidos[1].cuerpo).toMatchObject({ type: 'audio', audio: { id: 'M1', voice: true } });
  });
  it('una foto que Meta no muestra va como documento', async () => {
    conectada();
    const foto = { tipo: 'image' as const, url: 'https://x.test/a', nombre: 'a', caption: 'mirá' };
    await enviarMedia('549', { ...foto, mime: 'image/jpeg' });
    await enviarMedia('549', { ...foto, mime: 'image/webp' });
    await enviarMedia('549', { ...foto, mime: 'image/png', tamano: 6 * 1024 * 1024 });
    expect(pedidos.map((p) => (p.cuerpo as { type: string }).type)).toEqual(['image', 'document', 'document']);
    expect(pedidos[0].cuerpo).toMatchObject({ image: { link: 'https://x.test/a', caption: 'mirá' } });
  });
  it('el token no viaja a un servidor que no sea de Meta', async () => {
    conectada();
    responder = () => ({ json: { url: 'https://malo.test/a', mime_type: 'audio/ogg' } });
    expect(await bajarMedia({ metaMediaId: '99' })).toBeNull();
    expect(pedidos).toHaveLength(1);
  });
  it('un archivo demasiado grande no se baja', async () => {
    conectada();
    responder = () => ({ json: { url: 'https://lookaside.fbsbx.com/a', file_size: 90 * 1024 * 1024 } });
    await expect(bajarMedia({ metaMediaId: '99' })).rejects.toThrow('tope');
    expect(pedidos).toHaveLength(1);
  });
  it('el motivo se entiende', async () => {
    conectada();
    responder = () => ({ status: 400, json: { error: { code: 131047, message: 'Re-engagement message' } } });
    const falla = await enviarTexto('549', 'x').catch((e) => e);
    expect(mensajeDeEnvio(falla)).toBe(MOTIVO_VENTANA);
  });
});

describe('ventana de 24 horas', () => {
  const hace = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
  it('abierta con un mensaje de hoy y cerrada con uno de ayer', async () => {
    conectada(hace(100));
    const chat = d.chat();
    expect(await ventanaCerrada(chat.id as string)).toBe(true);
    d.mensaje(chat.id as string, { creado: hace(25) });
    expect(await ventanaCerrada(chat.id as string)).toBe(true);
    d.mensaje(chat.id as string, { creado: hace(2) });
    expect(await ventanaCerrada(chat.id as string)).toBe(false);
  });
  it('lo que escribió antes de conectar no la abre', async () => {
    conectada(hace(1));
    const chat = d.chat();
    d.mensaje(chat.id as string, { creado: hace(2) });
    expect(await ventanaCerrada(chat.id as string)).toBe(true);
  });
  it('por el QR nunca está cerrada', async () => {
    expect(await ventanaCerrada(d.chat().id as string)).toBe(false);
  });
  it('escribir desde el panel con la ventana cerrada avisa y no toca la charla', async () => {
    conectada();
    const chat = d.chat();
    expect(await enviarComoHumano(chat.id as string, 'hola')).toEqual({ ok: false, error: MOTIVO_VENTANA });
    expect(chat.bot_activo).toBe(true);
    expect(pedidos).toHaveLength(0);
  });
  it('los seguimientos no salen ni se gastan', async () => {
    conectada();
    const chat = d.chat({ origen: 'instagram', ultimo_autor: 'bot', ultimo_at: hace(24 * 3) });
    expect(await seguirLeads(new Date('2027-01-05T15:00:00Z'))).toBe(0);
    expect(chat.seguimientos).toBe(0);
    expect(pedidos).toHaveLength(0);
  });
});

it('conectado por Meta, que se caiga el QR no apaga el bot', async () => {
  conectada();
  await refrescarEstado();
  expect(pedidos).toHaveLength(0);
  expect(d.config().wa_estado).toBe('conectado');
});

it('un mensaje que Meta no entregó queda con error y avisa una sola vez', async () => {
  conectada();
  const chat = d.chat();
  await registrarYEnviar(chat as never, { autor: 'bot', tipo: 'texto', texto: 'x', mandar: async () => 'wamid.F' });
  await marcarFallas([{ waId: 'wamid.F', codigo: 131026 }]);
  expect(d.delBot(chat.id as string)[0]).toMatchObject({ estado: 'error', error: 'Ese número no puede recibir el mensaje' });
  expect(chat.atencion).toBe(true);
});

it('la baja apaga la conexión y borra el token', async () => {
  conectada();
  await avisarBaja('PRIMARY_INACTIVITY');
  expect(d.tablas.fg_meta_wa[0]).toMatchObject({ activo: false, token_cifrado: null, motivo: 'PRIMARY_INACTIVITY' });
  expect(d.config()).toMatchObject({ wa_via: 'qr', wa_estado: 'desconectado' });
  expect(await apagarConexion('otra vez', 'desconectado')).toBe(false);
});

describe('alta', () => {
  const numeros = (lista: object[], fallaSuscripcion = false) => (url: string) => {
    if (url.includes('oauth/access_token')) return { json: { access_token: 'tk' } };
    if (url.includes('debug_token')) return { json: { data: { granular_scopes: [{ scope: 'whatsapp_business_management', target_ids: ['11111'] }] } } };
    if (url.includes('phone_numbers')) return { json: { data: lista } };
    if (url.includes('subscribed_apps') && fallaSuscripcion) return { status: 500, json: { error: { code: 1 } } };
    return { json: { success: true } };
  };
  const bueno = { id: 'P7', display_phone_number: '+54 9 11 7107-0390', is_on_biz_app: true };

  it('deja el número conectado y pide la agenda una vez', async () => {
    responder = numeros([{ id: 'P0', display_phone_number: '+1 555-000-1111' }, bueno]);
    expect(await conectarNumero('un-code-largo', null)).toEqual({ ok: true, numero: '+5491171070390' });
    expect(d.config()).toMatchObject({ wa_via: 'meta', wa_estado: 'conectado', wa_numero: '+5491171070390' });
    expect(d.tablas.fg_meta_wa[0]).toMatchObject({ activo: true, waba_id: '11111', phone_number_id: 'P7' });
    expect(d.tablas.fg_meta_wa[0].token_cifrado).not.toContain('tk.');
    expect(pedidos.filter((p) => p.url.includes('smb_app_data'))).toHaveLength(2);
    expect(pedidos.some((p) => p.url.includes('secreto') && p.url.includes('client_secret'))).toBe(false);
    expect(pedidos.some((p) => p.url.includes('/register'))).toBe(false);
  });
  it('si la suscripción falla no queda a medias', async () => {
    responder = numeros([bueno], true);
    expect((await conectarNumero('un-code-largo', '11111')).ok).toBe(false);
    expect(d.tablas.fg_meta_wa[0].activo).toBe(false);
  });
  it('un número que quedó fuera del celular se rechaza', async () => {
    responder = numeros([{ ...bueno, is_on_biz_app: false }]);
    expect((await conectarNumero('un-code-largo', null)).ok).toBe(false);
    expect(d.tablas.fg_meta_wa ?? []).toHaveLength(0);
  });
  it('con otro número lo dice y no toca la conexión que anda', async () => {
    vi.useFakeTimers();
    responder = numeros([{ id: 'P0', display_phone_number: '+54 9 11 5555-0000' }]);
    const espera = conectarNumero('un-code-largo', null);
    await vi.runAllTimersAsync();
    const r = await espera;
    vi.useRealTimers();
    expect(r).toEqual({ ok: false, error: 'Conectaste otro número. Tiene que ser el 11 7107-0390.' });
    expect(d.config().wa_estado).toBe('conectado');
  });
});
