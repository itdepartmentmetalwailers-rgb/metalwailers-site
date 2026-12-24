import { describe, expect, it } from 'vitest';
import { VACIO, codigoDe, cuerpoDe, digitosDe, erroresDe, mensajeDe } from './pedido';

const completo = { ...VACIO, nombre: 'Marta', telefono: '11 2345-6789', detalle: 'Diez soportes de 20 x 30 cm' };

describe('digitosDe', () => {
  it.each([
    ['11 2345-6789', '1123456789'], ['+54 9 11 2345-6789', '1123456789'], ['011 2345 6789', '1123456789'], ['011 15 2345-6789', '1123456789'],
    ['54 11 2345 6789', '1123456789'], ['0351 15 234-5678', '3512345678'], ['+54 9 2966 41-2345', '2966412345'], ['02966 15 412345', '2966412345'],
  ])('%s', (escrito, limpio) => expect(digitosDe(escrito)).toBe(limpio));
});

describe('cuerpoDe', () => {
  it.each(['11 2345-6789', '+54 11 15 2345-6789', '+54 9 11 15 2345-6789', '+54 (011) 2345-6789', '0054 11 2345 6789', '011 15 2345 6789'])('manda %s como lo entiende el CRM', (telefono) =>
    expect(cuerpoDe('x', { ...completo, telefono }, '/contacto', '')).toMatchObject({ id: 'x', nombre: 'Marta', telefono: '+5491123456789', pagina: '/contacto', web2: '' }));
  it('también con el 15 en el medio de un número del interior', () => {
    for (const telefono of ['+54 351 15 412-3456', '0351 15 412 3456', '351 412 3456']) expect(cuerpoDe('x', { ...completo, telefono }, '/', '').telefono).toBe('+5493514123456');
  });
});

describe('erroresDe', () => {
  it('acepta un pedido con lo mínimo', () => expect(erroresDe(completo)).toEqual({}));
  it('pide lo que falta', () => expect(erroresDe(VACIO)).toEqual({ nombre: 'Falta tu nombre', telefono: 'Falta tu WhatsApp', detalle: 'Contanos qué necesitás' }));
  it('avisa si el número quedó corto, largo o sin código de área', () => {
    expect(erroresDe({ ...completo, telefono: '2345-6789' }).telefono).toMatch(/faltan/);
    expect(erroresDe({ ...completo, telefono: '11 2345 67890' }).telefono).toMatch(/sobran/);
    expect(erroresDe({ ...completo, telefono: '62 9134 3712' }).telefono).toMatch(/área/);
  });
  it('no toma espacios como respuesta', () => expect(Object.keys(erroresDe({ ...completo, nombre: '  ', detalle: '\n' }))).toEqual(['nombre', 'detalle']));
});

describe('mensajeDe', () => {
  it('arma el mensaje con todo lo elegido y el código al final', () => {
    const id = '7f3a91c2-0000-4000-8000-000000000000';
    expect(mensajeDe({ ...completo, empresa: 'Norte', servicios: ['plegado', 'corte-laser'], material: 'Hierro', cantidad: 'Varias' }, id)).toBe(
      'Hola, soy Marta, de Norte. Quiero pedir un presupuesto.\n\nDiez soportes de 20 x 30 cm\n\nServicios: corte láser, plegado.\nMaterial: hierro.\nCantidad: varias.\n\nPedido web 7F3A91C2',
    );
    expect(codigoDe(id)).toBe('Pedido web 7F3A91C2');
  });
  it('se lee bien con el formulario vacío', () => expect(mensajeDe(VACIO)).toBe('Hola. Quiero pedir un presupuesto.'));
});
