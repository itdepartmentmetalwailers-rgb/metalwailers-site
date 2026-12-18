import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { ESTADOS, diasEntre, hoyEnArgentina, sumarDias, type Estado, type Etapa, type Movimiento, type Pago, type Pedido } from './pedidos';

type Fila = {
  id: string;
  numero: number;
  cliente: string;
  telefono: string;
  descripcion: string;
  tipos: string[];
  etapas: Etapa[];
  estado: string;
  estado_antes: string | null;
  motivo: string | null;
  presupuesto: number | string | null;
  pagos: Pago[];
  entrega: string | null;
  origen: string;
  historial: Movimiento[];
  archivado: boolean;
  es_demo: boolean;
  demo_base: string | null;
  created_at: string;
};

const COLUMNAS = 'id,numero,cliente,telefono,descripcion,tipos,etapas,estado,estado_antes,motivo,presupuesto,pagos,entrega,origen,historial,archivado,es_demo,demo_base,created_at';

function base() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

const esEstado = (x: string | null): x is Estado => x != null && (ESTADOS as readonly string[]).includes(x);

function aPedido(f: Fila): Pedido {
  return {
    id: f.id,
    numero: f.numero,
    cliente: f.cliente,
    telefono: f.telefono,
    descripcion: f.descripcion,
    tipos: f.tipos ?? [],
    etapas: f.etapas ?? [],
    estado: esEstado(f.estado) ? f.estado : 'pendiente',
    estadoAntes: esEstado(f.estado_antes) ? f.estado_antes : null,
    motivo: f.motivo,
    presupuesto: f.presupuesto == null ? null : Number(f.presupuesto),
    pagos: f.pagos ?? [],
    entrega: f.entrega,
    origen: f.origen === 'whatsapp' ? 'whatsapp' : 'manual',
    historial: f.historial ?? [],
    archivado: f.archivado,
    creado: f.created_at,
  };
}

const correr = (iso: string, dias: number) => new Date(Date.parse(iso) + dias * 86400000).toISOString();

// Los pedidos de prueba se sembraron con fechas relativas a un día: se corren al día de hoy
// para que "para hoy" y "atrasado" sigan teniendo sentido cuando Santi lo abra otro día.
async function demoAlDia(filas: Fila[], hoy: string): Promise<Fila[]> {
  const viejas = filas.filter((f) => f.es_demo && f.demo_base && f.demo_base < hoy);
  if (viejas.length === 0) return filas;
  const corridas = new Map<string, Fila>();
  for (const f of viejas) {
    const d = diasEntre(f.demo_base!, hoy);
    corridas.set(f.id, {
      ...f,
      demo_base: hoy,
      entrega: f.entrega ? sumarDias(f.entrega, d) : null,
      created_at: correr(f.created_at, d),
      etapas: f.etapas.map((e) => ({ ...e, hechaEl: e.hechaEl ? correr(e.hechaEl, d) : null })),
      pagos: f.pagos.map((p) => ({ ...p, fecha: sumarDias(p.fecha, d) })),
      historial: f.historial.map((m) => ({ ...m, at: correr(m.at, d) })),
    });
  }
  const db = base();
  await Promise.all(
    [...corridas.values()].map((f) =>
      db
        .from('mw_pedidos')
        .update({ demo_base: f.demo_base, entrega: f.entrega, created_at: f.created_at, etapas: f.etapas, pagos: f.pagos, historial: f.historial })
        .eq('id', f.id)
        .eq('demo_base', viejas.find((v) => v.id === f.id)!.demo_base!),
    ),
  );
  return filas.map((f) => corridas.get(f.id) ?? f);
}

export async function traerPedidos(): Promise<{ pedidos: Pedido[]; hoy: string; demo: boolean }> {
  const hoy = hoyEnArgentina();
  const desde = sumarDias(hoy, -45);
  const { data, error } = await base()
    .from('mw_pedidos')
    .select(COLUMNAS)
    .eq('archivado', false)
    .or(`estado.neq.entregado,updated_at.gte.${desde}`)
    .order('created_at', { ascending: false })
    .limit(400);
  if (error) throw new Error(`No se pudieron leer los pedidos: ${error.message}`);
  const filas = await demoAlDia((data ?? []) as Fila[], hoy);
  return { pedidos: filas.map(aPedido), hoy, demo: filas.some((f) => f.es_demo) };
}

export async function guardarPedido(p: Pedido): Promise<void> {
  const fila = {
    id: p.id,
    cliente: p.cliente,
    telefono: p.telefono,
    descripcion: p.descripcion,
    tipos: p.tipos,
    etapas: p.etapas,
    estado: p.estado,
    estado_antes: p.estadoAntes,
    motivo: p.motivo,
    presupuesto: p.presupuesto,
    pagos: p.pagos,
    entrega: p.entrega,
    origen: p.origen,
    historial: p.historial,
    archivado: p.archivado,
    updated_at: new Date().toISOString(),
  };
  const { error } = await base().from('mw_pedidos').upsert(fila, { onConflict: 'id' });
  if (error) throw new Error(`No se pudo guardar el pedido: ${error.message}`);
}
