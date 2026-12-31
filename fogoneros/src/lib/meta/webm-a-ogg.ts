// Chrome graba el panel en WebM y WhatsApp sólo acepta notas de voz en Ogg. Los dos llevan los
// mismos paquetes Opus adentro: se cambian de caja sin volver a comprimir, así no hace falta ffmpeg.

const ID = { segment: 0x18538067, cluster: 0x1f43b675, tracks: 0x1654ae6b, track: 0xae, privado: 0x63a2, simple: 0xa3, grupo: 0xa0, bloque: 0xa1 };
const CONTENEDORES = new Set([ID.segment, ID.cluster, ID.tracks, ID.track, ID.grupo]);
const PAQUETES_POR_PAGINA = 50;
const MUESTRAS_48K = 48;

function leerVint(b: Buffer, pos: number, conMarca: boolean): { valor: number; largo: number; desconocido: boolean } | null {
  const primero = b[pos];
  if (!primero) return null;
  const largo = Math.clz32(primero) - 23;
  if (pos + largo > b.length) return null;
  let valor = conMarca ? primero : primero & (0xff >> largo);
  let unos = (primero & (0xff >> largo)) === 0xff >> largo;
  for (let i = 1; i < largo; i++) {
    valor = valor * 256 + b[pos + i];
    unos &&= b[pos + i] === 0xff;
  }
  return { valor, largo, desconocido: unos };
}

function recorrer(b: Buffer, desde: number, hasta: number, ver: (id: number, datos: Buffer) => void): void {
  let pos = desde;
  while (pos < hasta) {
    const id = leerVint(b, pos, true);
    const tam = id && leerVint(b, pos + id.largo, false);
    if (!id || !tam) return;
    const inicio = pos + id.largo + tam.largo;
    // El grabador escribe en vivo y deja el tamaño sin declarar: se sigue leyendo adentro.
    const fin = tam.desconocido ? hasta : Math.min(hasta, inicio + tam.valor);
    if (CONTENEDORES.has(id.valor)) {
      if (tam.desconocido) {
        pos = inicio;
        continue;
      }
      recorrer(b, inicio, fin, ver);
    } else ver(id.valor, b.subarray(inicio, fin));
    pos = fin;
  }
}

// Duración del paquete en muestras de 48 kHz, según el primer byte (RFC 6716, 3.1).
function muestras(paquete: Buffer): number {
  const config = paquete[0] >> 3;
  const ms = config < 12 ? [10, 20, 40, 60][config & 3] : config < 16 ? [10, 20][config & 1] : [2.5, 5, 10, 20][config & 3];
  const codigo = paquete[0] & 3;
  const cuadros = codigo === 0 ? 1 : codigo < 3 ? 2 : (paquete[1] ?? 1) & 0x3f;
  return ms * cuadros * MUESTRAS_48K;
}

const TABLA_CRC = Uint32Array.from({ length: 256 }, (_, i) => {
  let r = i << 24;
  for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
  return r >>> 0;
});

function pagina(paquetes: Buffer[], granulo: number, orden: number, marca: number): Buffer {
  const segmentos: number[] = [];
  for (const p of paquetes) {
    for (let resto = p.length; ; resto -= 255) {
      segmentos.push(Math.min(resto, 255));
      if (resto < 255) break;
    }
  }
  const cabeza = Buffer.alloc(27);
  cabeza.write('OggS', 0, 'latin1');
  cabeza[5] = marca;
  cabeza.writeBigUInt64LE(BigInt(Math.round(granulo)), 6);
  cabeza.writeUInt32LE(0x4647, 14);
  cabeza.writeUInt32LE(orden, 18);
  cabeza[26] = segmentos.length;
  const todo = Buffer.concat([cabeza, Buffer.from(segmentos), ...paquetes]);
  let crc = 0;
  for (const byte of todo) crc = ((crc << 8) ^ TABLA_CRC[((crc >>> 24) ^ byte) & 0xff]) >>> 0;
  todo.writeUInt32LE(crc, 22);
  return todo;
}

export function webmAOgg(webm: Buffer): Buffer | null {
  let cabecera: Buffer | null = null;
  const paquetes: Buffer[] = [];
  recorrer(webm, 0, webm.length, (id, datos) => {
    if (id === ID.privado && datos.subarray(0, 8).toString('latin1') === 'OpusHead') cabecera ??= datos;
    if (id !== ID.simple && id !== ID.bloque) return;
    const pista = leerVint(datos, 0, false);
    if (!pista) return;
    const conLazo = (datos[pista.largo + 2] & 0x06) !== 0;
    const paquete = datos.subarray(pista.largo + 3);
    if (!conLazo && paquete.length > 0) paquetes.push(paquete);
  });
  if (!cabecera || paquetes.length === 0) return null;

  const autor = Buffer.from('fogoneros');
  const tags = Buffer.alloc(8 + 4 + autor.length + 4);
  tags.write('OpusTags', 0, 'latin1');
  tags.writeUInt32LE(autor.length, 8);
  autor.copy(tags, 12);

  const paginas = [pagina([cabecera], 0, 0, 2), pagina([tags], 0, 1, 0)];
  let granulo = 0;
  let lote: Buffer[] = [];
  let segmentos = 0;
  const cerrar = (ultima: boolean) => {
    paginas.push(pagina(lote, granulo, paginas.length, ultima ? 4 : 0));
    lote = [];
    segmentos = 0;
  };
  for (const p of paquetes) {
    const suyos = Math.floor(p.length / 255) + 1;
    if (lote.length === PAQUETES_POR_PAGINA || segmentos + suyos > 255) cerrar(false);
    lote.push(p);
    segmentos += suyos;
    granulo += muestras(p);
  }
  cerrar(true);
  return Buffer.concat(paginas);
}
