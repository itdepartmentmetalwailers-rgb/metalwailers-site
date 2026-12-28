// Anuncios que llegan al chat por una página nuestra (public/anuncio) en vez de "clic a WhatsApp".
// Por ese camino Meta no manda el id del anuncio ni cuenta la charla: lo único que dice de dónde
// viene es el mensaje precargado. Texto y anuncio se cambian juntos (campaña 120252737698990171).
const DIRECTOS: { marca: RegExp; anuncioId: string }[] = [
  { marca: /vi el anuncio de las medidas/i, anuncioId: '120252737699550171' },
  { marca: /vi el anuncio de los 3 errores/i, anuncioId: '120252737699480171' },
  { marca: /vi el anuncio de las 5 cosas/i, anuncioId: '120252737699960171' },
  { marca: /vi el anuncio y quiero precios y medidas/i, anuncioId: '120252737700310171' },
];

// Los de la primera versión (28/12, campaña 120252736670870171): sus charlas se siguen contando.
const ANTERIORES = ['120252736704040171', '120252736706150171', '120252736708970171', '120252736711400171'];

export const IDS_DIRECTOS = [...DIRECTOS.map((d) => d.anuncioId), ...ANTERIORES];

export function anuncioDirecto(m: { fromMe: boolean; texto: string | null }): string | null {
  if (m.fromMe) return null;
  return DIRECTOS.find((x) => x.marca.test(m.texto ?? ''))?.anuncioId ?? null;
}

const diaAR = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// Las charlas de estos anuncios se cuentan de nuestros chats, por día argentino en que entraron.
export function sumarCharlasDirectas<T extends { fecha: string; anuncio_id: string; conversaciones: number }>(filas: T[], chats: { anuncio_id: string | null; creado: string }[]): T[] {
  const cuantas = new Map<string, number>();
  for (const c of chats) {
    const clave = `${c.anuncio_id}|${diaAR.format(new Date(c.creado))}`;
    cuantas.set(clave, (cuantas.get(clave) ?? 0) + 1);
  }
  return filas.map((f) => (IDS_DIRECTOS.includes(f.anuncio_id) ? { ...f, conversaciones: cuantas.get(`${f.anuncio_id}|${f.fecha}`) ?? 0 } : f));
}
