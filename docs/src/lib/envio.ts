import { CONSULTAS } from './datos';
import { guardar, olvidar, recordar } from './memoria';
import type { Pedido } from './pedido';

const CLAVE = 'mw-por-enviar', ESPERAS = [0, 1500, 5000, 15000];
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

// `keepalive` porque en el celular la página pasa a segundo plano apenas se abre WhatsApp.
async function intentar(cuerpo: string): Promise<'ok' | 'rechazado' | 'otra-vez'> {
  try {
    const r = await fetch(CONSULTAS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, keepalive: true });
    return r.ok ? 'ok' : r.status >= 500 || r.status === 429 ? 'otra-vez' : 'rechazado';
  } catch { return 'otra-vez'; }
}

async function mandar(cuerpo: string) {
  for (const ms of ESPERAS) {
    await dormir(ms);
    const r = await intentar(cuerpo);
    if (r !== 'otra-vez') { olvidar(CLAVE); return r === 'ok'; }
  }
  return false;
}

// El `id` es el mismo en cada intento: el CRM lo usa para no anotar dos veces el mismo pedido.
export function anotarPedido(id: string, p: Pedido, web2: string) {
  const cuerpo = JSON.stringify({ id, ...p, pagina: location.pathname, web2 });
  guardar(CLAVE, cuerpo);
  return mandar(cuerpo);
}

export function reintentarPendiente() {
  const cuerpo = recordar(CLAVE);
  if (cuerpo) void mandar(cuerpo);
}
