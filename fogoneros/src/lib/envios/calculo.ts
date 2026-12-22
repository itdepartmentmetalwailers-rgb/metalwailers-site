export type Medida = 'p60' | 'p80' | 'p100' | 'p120' | 'campero100' | 'carreton100' | 'carreton120';
export type Via = 'propio' | 'andreani';
export type Localidad = { nombre: string; partido: string; provincia: string; lat: number; lon: number };
export type EnvioReal = { id: string; localidad: string; provincia: string; km: number; medida: Medida | null; via: Via; monto: number; fecha: string };

type Bulto = { nombre: string; corto: string; ruedas: boolean; kg: number; alto: number; ancho: number; largo: number; valor: number };

// Kilos del combo más pesado de cada medida (tabla de Claudia del 20/12/2026, sin embalaje).
export const BULTOS: Record<Medida, Bulto> = {
  p60: { nombre: 'Fogonero 60 cm', corto: '60', ruedas: false, kg: 27, alto: 40, ancho: 60, largo: 60, valor: 397_000 },
  p80: { nombre: 'Fogonero 80 cm', corto: '80', ruedas: false, kg: 35, alto: 40, ancho: 80, largo: 80, valor: 517_000 },
  p100: { nombre: 'Fogonero 100 cm', corto: '100', ruedas: false, kg: 58, alto: 40, ancho: 100, largo: 100, valor: 650_000 },
  p120: { nombre: 'Fogonero 120 cm', corto: '120', ruedas: false, kg: 68, alto: 40, ancho: 120, largo: 120, valor: 795_000 },
  campero100: { nombre: 'Campero 100', corto: 'Campero 100', ruedas: true, kg: 71, alto: 65, ancho: 120, largo: 120, valor: 907_000 },
  carreton100: { nombre: 'Carretón 100', corto: 'Carretón 100', ruedas: true, kg: 80, alto: 75, ancho: 120, largo: 120, valor: 960_000 },
  carreton120: { nombre: 'Carretón 120', corto: 'Carretón 120', ruedas: true, kg: 90, alto: 75, ancho: 140, largo: 120, valor: 1_138_000 },
};
export const MEDIDAS = Object.keys(BULTOS) as Medida[];

const SALIDA = { lat: -34.4166, lon: -58.6886 };
export const KM_PROPIO = 50;

const rad = (g: number) => (g * Math.PI) / 180;
export function kmDesdeBenavidez({ lat, lon }: { lat: number; lon: number }) {
  const a = Math.sin(rad(lat - SALIDA.lat) / 2) ** 2 + Math.cos(rad(SALIDA.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lon - SALIDA.lon) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)));
}

// Andreani cobra el volumen como si pesara 350 kg por m³, y desde 50 kg.
export const kiloQueSeCobra = (m: Medida) => {
  const { alto, ancho, largo, kg } = BULTOS[m];
  return Math.max(50, kg, (alto * ancho * largo * 350) / 1_000_000);
};

// Servicio Bigger a domicilio, cotizado en andreani.com desde el 1621 el 21/12/2026, sin el seguro (1,21 % del valor).
const FLETE: [number, number][] = [
  [50.4, 109_732],
  [89.6, 114_481],
  [201.6, 222_317],
  [327.6, 289_867],
];
const ESCALONES: [number, number][] = [
  [200, 0.6313],
  [700, 1],
  [1100, 1.2442],
  [Infinity, 1.5288],
];
const SEGURO = 0.0121;

function fleteBase(kilos: number) {
  const i = Math.max(1, FLETE.findIndex(([k]) => kilos <= k));
  const tramo = kilos > FLETE[FLETE.length - 1][0] ? FLETE.length - 1 : i;
  const [k0, f0] = FLETE[tramo - 1];
  const [k1, f1] = FLETE[tramo];
  return Math.max(FLETE[0][1], f0 + ((kilos - k0) * (f1 - f0)) / (k1 - k0));
}

export function mostradorAndreani(m: Medida, km: number) {
  const escalon = ESCALONES.find(([hasta]) => km <= hasta)![1];
  return Math.round(fleteBase(kiloQueSeCobra(m)) * escalon + BULTOS[m].valor * SEGURO);
}

// Recta de lo que se cobró en diciembre de 2026 por los envíos propios. El tamaño casi no movió el precio.
const basePropio = (km: number) => 25_000 + 2_400 * km;

const mediana = (xs: number[]) => {
  const o = [...xs].sort((a, b) => a - b);
  const m = o.length >> 1;
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};
export const redondear = (n: number) => Math.round(n / 5_000) * 5_000;

const esperado = (via: Via, m: Medida | null, km: number) => (via === 'propio' ? basePropio(km) : mostradorAndreani(m ?? 'p80', km));

function correccion(via: Via, km: number, reales: EnvioReal[]) {
  const utiles = reales.filter((r) => r.via === via && (via === 'propio' || r.medida));
  if (utiles.length < 3) return { factor: 1, usados: 0 };
  const lejania = (r: EnvioReal) => Math.abs(Math.log((r.km + 5) / (km + 5)));
  const cercanos = [...utiles].sort((a, b) => lejania(a) - lejania(b)).slice(0, 7);
  // La raíz corrige a medias: con pocos envíos, uno raro no arrastra la cuenta.
  return { factor: Math.sqrt(mediana(cercanos.map((r) => r.monto / esperado(via, r.medida, r.km)))), usados: cercanos.length };
}

export type Estimacion = { via: Via; km: number; monto: number; desde: number; hasta: number; mostrador: number; ultimo: EnvioReal | null; usados: number };

export function estimar(m: Medida, destino: Localidad, reales: EnvioReal[]): Estimacion {
  const km = kmDesdeBenavidez(destino);
  const via: Via = km <= KM_PROPIO ? 'propio' : 'andreani';
  const mostrador = redondear(mostradorAndreani(m, km));
  const ultimo =
    reales
      .filter((r) => r.localidad === destino.nombre && r.provincia === destino.provincia && r.via === via && (r.medida === m || (via === 'propio' && !r.medida)))
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null;
  const { factor, usados } = correccion(via, km, reales);
  const cuenta = esperado(via, m, km) * factor;
  const monto = redondear(ultimo ? ultimo.monto : via === 'andreani' ? Math.min(cuenta, mostrador) : cuenta);
  const margen = ultimo ? 0.1 : 0.2;
  const hasta = via === 'andreani' && !ultimo ? Math.max(monto, mostrador) : redondear(monto * (1 + margen));
  return { via, km, monto, desde: redondear(monto * (1 - margen)), hasta, mostrador, ultimo, usados };
}

export function parecidos(m: Medida, destino: Localidad, reales: EnvioReal[], cuantos = 4) {
  const km = kmDesdeBenavidez(destino);
  const puntaje = (r: EnvioReal) =>
    (r.localidad === destino.nombre && r.provincia === destino.provincia ? 0 : 1 + Math.abs(Math.log((r.km + 5) / (km + 5))) * 4 + (r.provincia === destino.provincia ? 0 : 0.5)) + (r.medida === m ? 0 : 0.4);
  return [...reales].sort((a, b) => puntaje(a) - puntaje(b) || b.fecha.localeCompare(a.fecha)).slice(0, cuantos);
}

export const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[.,]/g, '').trim();

const CAPITALES = new Set(['La Plata', 'Córdoba', 'Santa Fe', 'Rosario', 'Mar del Plata', 'Bahía Blanca', 'Mendoza', 'Salta', 'San Miguel de Tucumán', 'San Salvador de Jujuy', 'San Fernando del Valle de Catamarca', 'La Rioja', 'San Juan', 'San Luis', 'Santa Rosa', 'Neuquén', 'Viedma', 'Rawson', 'Río Gallegos', 'Ushuaia', 'Paraná', 'Corrientes', 'Resistencia', 'Formosa', 'Posadas', 'Santiago del Estero']);

const APODOS: Record<string, string> = { capital: 'ciudad de buenos aires', 'capital federal': 'ciudad de buenos aires', caba: 'ciudad de buenos aires', baires: 'ciudad de buenos aires', bariloche: 'san carlos de bariloche', mardel: 'mar del plata', 'la boca': 'boca', maschwitz: 'ingeniero maschwitz', pacheco: 'general pacheco' };

export function buscarLocalidad(texto: string, todas: Localidad[], cuantas = 6): Localidad[] {
  const escrito = sinTildes(texto);
  const q = APODOS[escrito] ?? escrito;
  if (q.length < 2) return [];
  const puntos: [number, number, Localidad][] = [];
  for (const l of todas) {
    const nombre = sinTildes(l.nombre);
    const lugar = `${nombre} ${sinTildes(l.partido)} ${sinTildes(l.provincia)}`;
    let p = nombre === q ? 0 : nombre.startsWith(q) ? (nombre === sinTildes(l.partido) || CAPITALES.has(l.nombre) ? 0.5 : 1) : nombre.split(' ').some((x) => x.startsWith(q)) ? 2 : -1;
    if (p < 0 && sinTildes(l.provincia) === q && CAPITALES.has(l.nombre)) p = 0;
    if (p < 0 && q.split(' ').every((parte) => lugar.includes(parte))) p = nombre.startsWith(q.split(' ')[0]) ? 3 : 4;
    if (p < 0) continue;
    puntos.push([p, CAPITALES.has(l.nombre) && p <= 1 ? -1 : kmDesdeBenavidez(l), l]);
  }
  return puntos.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, cuantas).map((x) => x[2]);
}

export function textoCliente(m: Medida, destino: Localidad, e: Estimacion, conPromo: boolean) {
  const plata = (n: number) => `$${n.toLocaleString('es-AR')}`;
  const que = BULTOS[m].nombre.replace(/^Fogonero/, 'fogonero de');
  const base =
    e.via === 'propio'
      ? `Te lo llevamos nosotros a ${destino.nombre}: el envío del ${que} sale alrededor de ${plata(e.monto)}`
      : `El envío del ${que} a ${destino.nombre} sale alrededor de ${plata(e.monto)}`;
  return conPromo ? `${base}. Con la promo te bonificamos la mitad: te queda en ${plata(e.monto / 2)}` : base;
}
