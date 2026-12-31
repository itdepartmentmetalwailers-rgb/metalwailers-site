import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { firmaValida, leerEventos } from '../parseo';

const AHORA = Date.parse('2027-01-02T15:00:00Z');
const seg = (haceMs = 0) => String(Math.floor((AHORA - haceMs) / 1000));
const cuerpo = (field: string, value: object, extra: object = {}) => ({
  object: 'whatsapp_business_account',
  entry: [{ id: 'W1', ...extra, changes: [{ field, value: { metadata: { phone_number_id: 'P1' }, ...value } }] }],
});
const contacto = { profile: { name: 'Juan' }, wa_id: '5491155550000', user_id: 'AR.123abc' };
const uno = (m: object, c: object = contacto) =>
  leerEventos(cuerpo('messages', { contacts: [c], messages: [{ from: '5491155550000', id: 'wamid.1', timestamp: seg(), ...m }] }), 'P1', AHORA).mensajes[0];

describe('firmaValida', () => {
  const firma = `sha256=${createHmac('sha256', 's3').update('{"a":"ñ"}').digest('hex')}`;
  it('acepta sólo la firma del cuerpo exacto', () => {
    expect(firmaValida('{"a":"ñ"}', firma, 's3')).toBe(true);
    expect(firmaValida('{"a":"n"}', firma, 's3')).toBe(false);
    expect(firmaValida('{"a":"ñ"}', firma, 'otro')).toBe(false);
    expect(firmaValida('{"a":"ñ"}', null, 's3')).toBe(false);
    expect(firmaValida('{"a":"ñ"}', 'sha256=zz', 's3')).toBe(false);
  });
  it('sin secreto cargado no pasa nada', () => expect(firmaValida('{}', firma, undefined)).toBe(false));
});

describe('mensajes del cliente', () => {
  it('un texto cae en el mismo chat que tenía por el QR', () => {
    expect(uno({ type: 'text', text: { body: 'hola' } })).toMatchObject({
      waId: 'wamid.1', fromMe: false, jid: '5491155550000@s.whatsapp.net', telefono: '5491155550000', waUsuario: 'AR.123abc',
      nombre: 'Juan', tipo: 'texto', texto: 'hola', atrasado: false,
    });
  });
  it('quien no comparte el teléfono también entra', () => {
    const m = uno({ from: undefined, from_user_id: 'AR.123abc', type: 'text', text: { body: 'hola' } }, { profile: { name: 'Ana' }, user_id: 'AR.123abc' });
    expect(m).toMatchObject({ jid: 'AR.123abc@usuario', telefono: null, waUsuario: 'AR.123abc', nombre: 'Ana' });
  });
  it('un usuario con forma rara no llega a la base', () => {
    expect(uno({ from: undefined, from_user_id: 'AR.1",id.eq.1', type: 'text', text: { body: 'x' } }, {})).toBeUndefined();
  });
  it('del anuncio queda qué anuncio fue', () => {
    const m = uno({ type: 'text', text: { body: 'info' }, referral: { source_type: 'ad', source_id: '120252308240340171', ctwa_clid: 'abc' } });
    expect(m).toMatchObject({ origen: 'instagram', anuncioId: '120252308240340171', ctwaClid: 'abc' });
  });
  it('un audio lleva el id para bajarlo', () => {
    expect(uno({ type: 'audio', audio: { id: '99', mime_type: 'audio/ogg; codecs=opus' } })).toMatchObject({ tipo: 'audio', texto: null, crudo: { metaMediaId: '99' } });
  });
  it('una foto con pie', () => {
    expect(uno({ type: 'image', image: { id: '9', mime_type: 'image/jpeg', caption: 'mi patio' } })).toMatchObject({ tipo: 'imagen', texto: 'mi patio' });
  });
  it('ubicación es otro; una reacción no es un mensaje', () => {
    expect(uno({ type: 'location', location: {} }).tipo).toBe('otro');
    expect(uno({ type: 'reaction', reaction: { emoji: '👍' } })).toBeUndefined();
  });
  it('el aviso vacío del anuncio se saltea porque Meta lo manda de nuevo', () => {
    expect(uno({ type: 'unsupported', errors: [{ code: 131060 }] })).toBeUndefined();
    expect(uno({ type: 'unsupported', errors: [{ code: 131051 }] }).tipo).toBe('otro');
  });
  it('lo que llega tarde queda marcado', () => {
    expect(uno({ type: 'text', text: { body: 'x' }, timestamp: seg(11 * 60_000) }).atrasado).toBe(true);
  });
  it('lo de otro número de la misma app no entra', () => {
    expect(leerEventos(cuerpo('messages', { messages: [{ from: '5491155550000', id: 'w', type: 'text', text: { body: 'x' } }] }), 'OTRO', AHORA).mensajes).toEqual([]);
  });
});

it('lo que Claudia escribe en el celular es nuestro y va al chat del cliente', () => {
  const r = leerEventos(cuerpo('smb_message_echoes', { message_echoes: [{ from: '5491171070390', to: '5491155550000', id: 'wamid.2', timestamp: seg(), type: 'text', text: { body: 'dale' } }] }), 'P1', AHORA);
  expect(r.mensajes[0]).toMatchObject({ fromMe: true, jid: '5491155550000@s.whatsapp.net', nombre: null, texto: 'dale' });
});

it('lee lo que no llegó y no confunde los otros estados', () => {
  const r = leerEventos(cuerpo('messages', { statuses: [{ id: 'a', status: 'delivered' }, { id: 'b', status: 'failed', errors: [{ code: 131026 }] }] }), 'P1', AHORA);
  expect(r.fallas).toEqual([{ waId: 'b', codigo: 131026 }]);
});

it('lee la baja con su fecha', () => {
  const r = leerEventos(cuerpo('account_update', { event: 'PARTNER_REMOVED', waba_info: { waba_id: 'W1' }, disconnection_info: { reason: 'PRIMARY_INACTIVITY' } }, { time: 1766540000 }), 'P1', AHORA);
  expect(r.bajas).toEqual([{ wabaId: 'W1', motivo: 'PRIMARY_INACTIVITY', atMs: 1766540000000 }]);
});

it.each([null, 'x', [], {}, { object: 'page' }, { object: 'whatsapp_business_account', entry: [null, { changes: 'x' }] }])('un cuerpo raro no rompe: %j', (b) => {
  expect(leerEventos(b, 'P1', AHORA)).toEqual({ mensajes: [], fallas: [], bajas: [] });
});
