import { CONSULTAS } from './datos';
import { enElEquipo } from './memoria';
import { cuerpoDe, type Pedido } from './pedido';

const CLAVE = 'mw-por-enviar', ESPERAS = [0, 1500, 5000, 15000], DOS_DIAS = 172_800_000;
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

// En el equipo y no en la pestaña: si se cortó internet y la persona cierra, sale solo cuando vuelve a entrar.
type Pendientes = Record<string, { cuerpo: string; desde: number }>;
const leer = (): Pendientes => { try { return JSON.parse(enElEquipo.recordar(CLAVE) ?? '{}'); } catch { return {}; } };
const escribir = (p: Pendientes) => { if (Object.keys(p).length) enElEquipo.guardar(CLAVE, JSON.stringify(p)); else enElEquipo.olvidar(CLAVE); };
const sacar = (id: string) => { const p = leer(); delete p[id]; escribir(p); };

// `keepalive` porque en el celular la página pasa a segundo plano apenas se abre WhatsApp.
async function intentar(cuerpo: string): Promise<'ok' | 'rechazado' | 'otra-vez'> {
  try {
    const r = await fetch(CONSULTAS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, keepalive: true });
    return r.ok ? 'ok' : r.status >= 500 || r.status === 429 ? 'otra-vez' : 'rechazado';
  } catch { return 'otra-vez'; }
}

async function insistir(id: string, cuerpo: string) {
  for (const ms of ESPERAS) {
    await dormir(ms);
    const r = await intentar(cuerpo);
    if (r !== 'otra-vez') { sacar(id); return r === 'ok'; }
  }
  return false;
}

const saliendo = new Map<string, Promise<boolean>>();
function mandar(id: string, cuerpo: string) {
  const p = saliendo.get(id) ?? insistir(id, cuerpo).finally(() => saliendo.delete(id));
  saliendo.set(id, p);
  return p;
}

// El `id` es el mismo en cada intento: el CRM lo usa para no anotar dos veces el mismo pedido.
export function anotarPedido(id: string, p: Pedido, web2: string) {
  const cuerpo = JSON.stringify(cuerpoDe(id, p, location.pathname, web2));
  escribir({ ...leer(), [id]: { cuerpo, desde: Date.now() } });
  return mandar(id, cuerpo);
}

export const retomarPedido = async (id: string) => { const x = leer()[id]; return x ? mandar(id, x.cuerpo) : false; };

export function reintentarPendientes() {
  for (const [id, { cuerpo, desde }] of Object.entries(leer())) {
    if (Date.now() - desde < DOS_DIAS) void mandar(id, cuerpo); else sacar(id);
  }
}
