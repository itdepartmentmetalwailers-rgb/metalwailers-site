// Arma public/localidades.json con el listado oficial (georef, datos.gob.ar): node scripts/localidades.mjs
import { writeFileSync } from 'node:fs';

const URL_GEOREF = 'https://apis.datos.gob.ar/georef/api/v2.0/localidades?max=5000&campos=nombre,provincia.nombre,departamento.nombre,centroide.lat,centroide.lon';
const { localidades } = await (await fetch(URL_GEOREF)).json();
const corta = (p) => (p.startsWith('Ciudad Aut') ? 'CABA' : p.startsWith('Tierra del Fuego') ? 'Tierra del Fuego' : p);
const cerca = (a, b) => Math.abs(a[3] - b[3]) < 0.2 && Math.abs(a[4] - b[4]) < 0.2;
const vistas = new Map();
const filas = [];
for (const l of localidades) {
  const provincia = corta(l.provincia.nombre);
  const partido = provincia === 'CABA' ? '' : (l.departamento.nombre ?? '');
  const fila = [l.nombre, partido, provincia, Number(l.centroide.lat.toFixed(3)), Number(l.centroide.lon.toFixed(3))];
  // Una localidad partida entre dos partidos (Tortuguitas, El Palomar) viene repetida: para el envío es la misma.
  const clave = `${l.nombre}|${provincia}`;
  const iguales = vistas.get(clave) ?? [];
  if (iguales.some((x) => cerca(x, fila))) continue;
  vistas.set(clave, [...iguales, fila]);
  filas.push(fila);
}
// Lugares que la gente nombra y el listado oficial no trae.
filas.push(
  ['Nordelta', 'Tigre', 'Buenos Aires', -34.402, -58.65],
  ['Parque Leloir', 'Ituzaingó', 'Buenos Aires', -34.623, -58.68],
  ['San Martín', 'General San Martín', 'Buenos Aires', -34.576, -58.537],
  ['Mar de las Pampas', 'Villa Gesell', 'Buenos Aires', -37.328, -57.023],
  ['Las Gaviotas', 'Villa Gesell', 'Buenos Aires', -37.334, -57.028],
  ['Mar Azul', 'Villa Gesell', 'Buenos Aires', -37.341, -57.034],
);
filas.sort((a, b) => a[0].localeCompare(b[0], 'es') || a[2].localeCompare(b[2], 'es'));
writeFileSync('public/localidades.json', JSON.stringify(filas));
console.log(filas.length, 'localidades');
