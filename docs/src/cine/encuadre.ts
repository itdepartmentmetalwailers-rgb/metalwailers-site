// Cómo se filma la portada, en píxeles de la página: el cuadro, dónde cae el centro del logo, cuánto mide de alto y a qué distancia está la
// cámara. Lo comparten la filmación (`scripts/tomas.mjs`), el CSS de la portada y la escena en vivo: por eso calzan uno sobre otro.
export const ENCUADRE = {
  vertical: { w: 500, h: 600, x: 250, y: 208, alto: 230, camara: 6 },
  apaisada: { w: 1464, h: 915, x: 1062, y: 414, alto: 558, camara: 4.5 },
} as const;
