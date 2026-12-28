// Anuncios que abren el chat por link (wa.me) en vez de "clic a WhatsApp". Por ese camino Meta no
// manda el id del anuncio ni cuenta la charla: lo único que dice de dónde viene es el mensaje
// precargado. Si se cambia ese texto en el anuncio, se cambia acá (campaña 120252736670870171).
const DIRECTOS: { marca: RegExp; anuncioId: string }[] = [
  { marca: /vi el anuncio de las medidas/i, anuncioId: '120252736704040171' },
  { marca: /vi el anuncio de los 3 errores/i, anuncioId: '120252736706150171' },
  { marca: /vi el anuncio de las 5 cosas/i, anuncioId: '120252736708970171' },
  { marca: /vi el anuncio y quiero precios y medidas/i, anuncioId: '120252736711400171' },
];

export const IDS_DIRECTOS = DIRECTOS.map((d) => d.anuncioId);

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
