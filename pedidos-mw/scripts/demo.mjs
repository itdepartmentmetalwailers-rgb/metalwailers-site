// Siembra (o borra) los pedidos de prueba. Sólo toca filas con es_demo = true.
//   envkit run -- node scripts/demo.mjs          vuelve a sembrar
//   envkit run -- node scripts/demo.mjs --borrar  los saca todos
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
const dia = (n) => {
  const d = new Date(hoy + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const hora = (n, h = 14) => `${dia(n)}T${String(h).padStart(2, '0')}:10:00.000Z`;

const NOMBRE = { laser: 'Corte láser', plasma: 'Corte plasma', guillotina: 'Guillotinado', punzonado: 'Punzonado', plegado: 'Plegado', curvado: 'Curvado', cilindrado: 'Cilindrado', soldadura: 'Soldadura', pintura: 'Pintura a horno' };

function pedido({ cliente, tel, pide, tipos, hechas = 0, estado, motivo = null, antes = null, entrega = null, precio = null, pagos = [], creado = -6, origen = 'manual' }) {
  const etapas = tipos.map((t, i) => ({ id: randomUUID(), nombre: NOMBRE[t], hecha: i < hechas, hechaEl: i < hechas ? hora(Math.min(-1, creado + 1 + i)) : null }));
  const historial = [{ at: hora(creado, 13), que: origen === 'whatsapp' ? 'Llegó por WhatsApp' : 'Pedido cargado' }];
  for (const p of pagos) historial.push({ at: hora(p.dia, 15), que: `Pago de $ ${p.monto.toLocaleString('es-AR')} (${p.medio.toLowerCase()})` });
  etapas.filter((e) => e.hecha).forEach((e) => historial.push({ at: e.hechaEl, que: `${e.nombre}: listo` }));
  if (estado === 'frenado') historial.push({ at: hora(-1, 17), que: `Frenado: ${motivo}` });
  if (estado === 'entregado') historial.push({ at: hora(entrega ?? -1, 18), que: 'Entregado' });
  historial.sort((a, b) => a.at.localeCompare(b.at));
  return {
    cliente,
    telefono: tel,
    descripcion: pide,
    tipos,
    etapas,
    estado,
    estado_antes: antes,
    motivo,
    presupuesto: precio,
    pagos: pagos.map((p) => ({ id: randomUUID(), monto: p.monto, fecha: dia(p.dia), medio: p.medio })),
    entrega: entrega == null ? null : dia(entrega),
    origen,
    historial,
    es_demo: true,
    demo_base: hoy,
    created_at: hora(creado, 13),
    updated_at: hora(estado === 'entregado' ? (entrega ?? -1) : 0, 12),
  };
}

const T = 'Transferencia';
const E = 'Efectivo';

const PEDIDOS = [
  pedido({ cliente: 'Leandro Paz', tel: '11 5555-0142', pide: 'Pregunta por 12 ménsulas plegadas en chapa de 3 mm. Mandó foto del plano.', tipos: ['laser', 'plegado'], estado: 'por_confirmar', creado: 0, origen: 'whatsapp' }),
  pedido({ cliente: 'Herrería Los Pinos', tel: '11 5555-0177', pide: 'Mandó comprobante de $ 85.000 por el corte de 6 bridas en chapa de 1/2".', tipos: ['plasma'], estado: 'por_confirmar', creado: 0, origen: 'whatsapp', precio: 170000, pagos: [{ monto: 85000, dia: 0, medio: T }] }),

  pedido({ cliente: 'Agro Servicios Pacheco', tel: '11 5555-0101', pide: '40 protectores de cardan para sembradora en chapa de 2 mm, pintados de negro.', tipos: ['laser', 'plegado', 'soldadura', 'pintura'], estado: 'pendiente', entrega: 6, precio: 1480000, pagos: [{ monto: 500000, dia: -1, medio: T }], creado: -2 }),
  pedido({ cliente: 'Carpintería Benítez', tel: '11 5555-0118', pide: '8 bases de mesa cortadas en chapa de 6 mm según plano.', tipos: ['plasma'], estado: 'pendiente', entrega: 2, precio: 210000, creado: -1 }),
  pedido({ cliente: 'Estudio Varela Arquitectos', tel: '11 5555-0125', pide: 'Baranda de escalera de 4,2 m en caño 40x40 con pasamanos curvo, gris grafito.', tipos: ['curvado', 'soldadura', 'pintura'], estado: 'pendiente', entrega: 9, precio: 960000, pagos: [{ monto: 300000, dia: -2, medio: T }], creado: -3 }),

  pedido({ cliente: 'Metalúrgica Ruta 9', tel: '11 5555-0133', pide: '150 soportes punzonados y plegados en chapa galvanizada de 1,6 mm.', tipos: ['punzonado', 'plegado'], hechas: 1, estado: 'en_proceso', entrega: 0, precio: 620000, pagos: [{ monto: 310000, dia: -5, medio: T }], creado: -6 }),
  pedido({ cliente: 'Gimnasio Fuerza Norte', tel: '11 5555-0150', pide: '6 racks de sentadillas en caño 60x60, pintura a horno negro mate.', tipos: ['laser', 'plegado', 'soldadura', 'pintura'], hechas: 2, estado: 'en_proceso', entrega: 3, precio: 2350000, pagos: [{ monto: 1000000, dia: -7, medio: T }], creado: -8 }),
  pedido({ cliente: 'Tolvas del Delta', tel: '11 5555-0164', pide: '3 virolas de 800 mm de diámetro en chapa de 4,7 mm, soldadas.', tipos: ['guillotina', 'cilindrado', 'soldadura'], hechas: 1, estado: 'en_proceso', entrega: -1, precio: 540000, pagos: [{ monto: 200000, dia: -6, medio: E }], creado: -7 }),
  pedido({ cliente: 'Martín Sosa', tel: '11 5555-0189', pide: 'Portón corredizo de 3,5 m con chapa perforada, pintado de negro.', tipos: ['laser', 'soldadura', 'pintura'], hechas: 1, estado: 'en_proceso', entrega: 1, precio: 890000, pagos: [{ monto: 400000, dia: -4, medio: T }], creado: -5 }),
  pedido({ cliente: 'Ferretería El Talar', tel: '11 5555-0196', pide: '30 chapas de 1 x 2 m cortadas en tiras de 100 mm.', tipos: ['guillotina'], estado: 'en_proceso', entrega: 0, precio: 95000, creado: -1 }),

  pedido({ cliente: 'Agro Don Anselmo', tel: '11 5555-0107', pide: 'Refuerzos plegados y soldados para la plataforma de una cosechadora.', tipos: ['plegado', 'soldadura'], estado: 'frenado', motivo: 'Falta material', antes: 'pendiente', entrega: 1, precio: 730000, pagos: [{ monto: 250000, dia: -3, medio: T }], creado: -4 }),
  pedido({ cliente: 'Cervecería Puerto Tigre', tel: '11 5555-0111', pide: 'Barra de acero inoxidable de 2,8 m con zócalo plegado.', tipos: ['laser', 'plegado', 'soldadura'], hechas: 1, estado: 'frenado', motivo: 'Falta plano o medida', antes: 'en_proceso', entrega: -2, precio: 1150000, pagos: [{ monto: 400000, dia: -9, medio: T }], creado: -10 }),
  pedido({ cliente: 'Juan Cruz Ibarra', tel: '11 5555-0120', pide: '25 letras corpóreas cortadas en chapa de 2 mm.', tipos: ['laser'], estado: 'frenado', motivo: 'Falta seña', antes: 'pendiente', precio: 180000, creado: -3 }),

  pedido({ cliente: 'Talleres General Pacheco', tel: '11 5555-0138', pide: 'Serie de 300 arandelas especiales por balancín.', tipos: ['punzonado'], hechas: 1, estado: 'terminado', entrega: -3, precio: 270000, pagos: [{ monto: 270000, dia: -8, medio: T }], creado: -9 }),
  pedido({ cliente: 'Lucía Fernández', tel: '11 5555-0146', pide: 'Mesa de hierro de 1,6 m pintada a horno de blanco.', tipos: ['laser', 'soldadura', 'pintura'], hechas: 3, estado: 'terminado', entrega: -1, precio: 420000, pagos: [{ monto: 150000, dia: -8, medio: T }], creado: -9 }),
  pedido({ cliente: 'Náutica San Fernando', tel: '11 5555-0153', pide: '4 soportes curvados en caño de acero inoxidable para una lancha.', tipos: ['curvado', 'soldadura'], hechas: 2, estado: 'terminado', entrega: -5, precio: 380000, creado: -11 }),

  pedido({ cliente: 'Frigorífico Norte', tel: '11 5555-0160', pide: '12 bandejas plegadas en acero inoxidable.', tipos: ['laser', 'plegado'], hechas: 2, estado: 'entregado', entrega: -4, precio: 510000, pagos: [{ monto: 200000, dia: -12, medio: T }, { monto: 310000, dia: -4, medio: T }], creado: -13 }),
  pedido({ cliente: 'Distribuidora Benavídez', tel: '11 5555-0171', pide: 'Estanterías: 40 ménsulas y 10 parantes pintados de gris.', tipos: ['laser', 'plegado', 'pintura'], hechas: 3, estado: 'entregado', entrega: -2, precio: 680000, pagos: [{ monto: 480000, dia: -10, medio: T }], creado: -12 }),
  pedido({ cliente: 'Pablo Rinaldi', tel: '11 5555-0184', pide: '2 tapas de 600 mm de diámetro cortadas en chapa de 8 mm.', tipos: ['plasma'], hechas: 1, estado: 'entregado', entrega: -8, precio: 120000, pagos: [{ monto: 120000, dia: -8, medio: E }], creado: -10 }),
];

async function conReintento(nombre, hacer) {
  for (let i = 1; ; i++) {
    const { error } = await hacer();
    if (!error) return;
    if (i === 5) throw new Error(`${nombre}: ${error.message}`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

await conReintento('borrar', () => db.from('mw_pedidos').delete().eq('es_demo', true));
if (process.argv.includes('--borrar')) {
  console.log('Pedidos de prueba borrados');
} else {
  await conReintento('sembrar', () => db.from('mw_pedidos').insert(PEDIDOS));
  console.log(`${PEDIDOS.length} pedidos de prueba sembrados para el ${hoy}`);
}
