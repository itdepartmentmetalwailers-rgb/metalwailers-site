import { describe, expect, it } from 'vitest';
import { anuncioDirecto, sumarCharlasDirectas } from './directo';
import { nombreAnuncio } from './meta';

const de = (texto: string | null, fromMe = false) => anuncioDirecto({ fromMe, texto });

describe('anuncioDirecto', () => {
  it('reconoce el mensaje precargado de cada anuncio', () => {
    expect(de('Hola! Vi el anuncio de las medidas y quiero saber cuál me conviene')).toBe('120252737699550171');
    expect(de('Hola! Vi el anuncio de los 3 errores y quiero saber qué fogonero me conviene')).toBe('120252737699480171');
    expect(de('Hola! Vi el anuncio de las 5 cosas y quiero saber qué fogonero me conviene')).toBe('120252737699960171');
    expect(de('Hola! Vi el anuncio y quiero precios y medidas del fogonero')).toBe('120252737700310171');
  });

  it('aguanta que la persona edite el final del mensaje', () => {
    expect(de('Hola! Vi el anuncio y quiero saber el valor y forma de pago del 15 y 20')).toBe('120252737700310171');
  });

  it('no marca charlas comunes ni mensajes nuestros', () => {
    expect(de('Hola! Quiero saber qué fogonero me conviene')).toBeNull();
    expect(de('Vi el anuncio de las medidas', true)).toBeNull();
    expect(de(null)).toBeNull();
  });
});

describe('sumarCharlasDirectas', () => {
  it('cuenta nuestras charlas por día argentino y no toca los demás anuncios', () => {
    const filas = [
      { fecha: '2026-12-28', anuncio_id: '120252736704040171', conversaciones: 0 },
      { fecha: '2026-12-29', anuncio_id: '120252736704040171', conversaciones: 0 },
      { fecha: '2026-12-28', anuncio_id: '999', conversaciones: 7 },
    ];
    const chats = [
      { anuncio_id: '120252736704040171', creado: '2026-12-28T20:00:00Z' },
      { anuncio_id: '120252736704040171', creado: '2026-12-29T02:30:00Z' },
      { anuncio_id: '120252736704040171', creado: '2026-12-29T03:30:00Z' },
    ];
    expect(sumarCharlasDirectas(filas, chats).map((f) => f.conversaciones)).toEqual([2, 1, 7]);
  });
});

describe('nombreAnuncio', () => {
  it('junta la versión por link con el anuncio de siempre', () => {
    expect(nombreAnuncio('5 cosas antes de comprar · directo')).toBe('5 cosas antes de comprar');
    expect(nombreAnuncio('5 cosas antes de comprar · pagina')).toBe('5 cosas antes de comprar');
    expect(nombreAnuncio('Que medida te conviene · directo')).toBe('Qué medida te conviene');
  });
});
