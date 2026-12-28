import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { anuncioDirecto, IDS_DIRECTOS } from './directo';

describe('página de los anuncios', () => {
  const html = readFileSync('public/anuncio/index.html', 'utf8');

  it('cada mensaje precargado se atribuye a un anuncio distinto', () => {
    const mensajes = [...html.matchAll(/'(Hola! Vi el anuncio[^']+)'/g)].map((m) => m[1]);
    const ids = mensajes.map((texto) => anuncioDirecto({ fromMe: false, texto }));
    expect(new Set(ids).size).toBe(4);
    for (const id of ids) expect(IDS_DIRECTOS).toContain(id);
  });

  it('el botón anda sin JavaScript y va al número de Fogoneros', () => {
    expect(html).toMatch(/id="boton" href="https:\/\/api\.whatsapp\.com\/send\?phone=5491171070390&amp;text=/);
  });
});
