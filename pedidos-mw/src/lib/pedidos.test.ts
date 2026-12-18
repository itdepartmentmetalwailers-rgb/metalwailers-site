import { describe, expect, it } from 'vitest';
import { anotarPago, armarHoy, cambiarEstado, destrabar, etapasDe, linkWhatsApp, plazo, progreso, saldo, tildarEtapa, type Pedido } from './pedidos';

let n = 0;
const id = () => `e${++n}`;
const AHORA = '2026-12-17T15:00:00.000Z';

function pedido(extra: Partial<Pedido> = {}): Pedido {
  return {
    id: 'p1',
    numero: 1,
    cliente: 'Agro Don Mario',
    telefono: '11 5555-0101',
    descripcion: '',
    tipos: ['laser', 'plegado', 'pintura'],
    etapas: etapasDe(['pintura', 'laser', 'plegado'], id),
    estado: 'pendiente',
    estadoAntes: null,
    motivo: null,
    presupuesto: 100000,
    pagos: [],
    entrega: null,
    origen: 'manual',
    historial: [],
    archivado: false,
    creado: AHORA,
    ...extra,
  };
}

describe('etapas', () => {
  it('se arman en el orden del taller, no en el que se tocaron', () => {
    expect(pedido().etapas.map((e) => e.nombre)).toEqual(['Corte láser', 'Plegado', 'Pintura a horno']);
  });

  it('al cambiar los trabajos conserva lo ya tildado y las etapas propias', () => {
    let p = pedido();
    p = tildarEtapa(p, p.etapas[0].id, AHORA);
    const propias = [...p.etapas, { id: 'x', nombre: 'Embalar', hecha: false, hechaEl: null }];
    const nuevas = etapasDe(['laser', 'soldadura'], id, propias);
    expect(nuevas.map((e) => [e.nombre, e.hecha])).toEqual([['Corte láser', true], ['Soldadura', false], ['Embalar', false]]);
  });

  it('tildar la primera lo pone en proceso y la última lo termina', () => {
    let p = pedido();
    p = tildarEtapa(p, p.etapas[0].id, AHORA);
    expect(p.estado).toBe('en_proceso');
    p = tildarEtapa(p, p.etapas[1].id, AHORA);
    p = tildarEtapa(p, p.etapas[2].id, AHORA);
    expect(p.estado).toBe('terminado');
    expect(progreso(p)).toEqual({ hechas: 3, total: 3 });
  });

  it('destildar una etapa de un terminado lo devuelve al taller', () => {
    let p = cambiarEstado(pedido(), 'terminado', AHORA);
    expect(p.etapas.every((e) => e.hecha)).toBe(true);
    p = tildarEtapa(p, p.etapas[2].id, AHORA);
    expect(p.estado).toBe('en_proceso');
  });

  it('tildar en un frenado no lo destraba', () => {
    let p = cambiarEstado(pedido(), 'frenado', AHORA, 'Falta material');
    p = tildarEtapa(p, p.etapas[0].id, AHORA);
    expect(p.estado).toBe('frenado');
  });
});

describe('frenado', () => {
  it('guarda el motivo y al destrabar vuelve a donde estaba', () => {
    let p = cambiarEstado(pedido({ estado: 'en_proceso' }), 'frenado', AHORA, 'Falta material');
    expect(p.motivo).toBe('Falta material');
    p = destrabar(p, AHORA);
    expect(p.estado).toBe('en_proceso');
    expect(p.motivo).toBeNull();
  });
});

describe('plata', () => {
  it('el saldo es lo que falta y nunca negativo', () => {
    let p = anotarPago(pedido(), { id: 'a', monto: 40000, fecha: '2026-12-17', medio: 'Transferencia' }, AHORA);
    expect(saldo(p)).toBe(60000);
    p = anotarPago(p, { id: 'b', monto: 90000, fecha: '2026-12-17', medio: 'Efectivo' }, AHORA);
    expect(saldo(p)).toBe(0);
    expect(saldo(pedido({ presupuesto: null }))).toBeNull();
  });
});

describe('hoy', () => {
  it('reparte cada pedido en un solo lugar', () => {
    const t = armarHoy(
      [
        pedido({ id: 'a', estado: 'en_proceso' }),
        pedido({ id: 'b', entrega: '2026-12-16' }),
        pedido({ id: 'c', entrega: '2026-12-22' }),
        pedido({ id: 'd', estado: 'frenado', motivo: 'Falta seña' }),
        pedido({ id: 'e', estado: 'terminado' }),
        pedido({ id: 'f', estado: 'entregado', pagos: [{ id: 'x', monto: 100000, fecha: '2026-12-10', medio: 'Efectivo' }] }),
        pedido({ id: 'g', estado: 'entregado' }),
        pedido({ id: 'h', estado: 'por_confirmar' }),
        pedido({ id: 'i', archivado: true, estado: 'en_proceso' }),
      ],
      '2026-12-17',
    );
    expect(t.paraHoy.map((p) => p.id)).toEqual(['b', 'a']);
    expect(t.despues.map((p) => p.id)).toEqual(['c']);
    expect(t.frenados.map((p) => p.id)).toEqual(['d']);
    expect(t.listos.map((p) => p.id)).toEqual(['e', 'g']);
    expect(t.porConfirmar.map((p) => p.id)).toEqual(['h']);
    expect(t.aCobrar).toBe(600000);
  });

  it('dice el plazo con palabras', () => {
    expect(plazo('2026-12-15', '2026-12-17')).toEqual({ texto: 'Atrasado 2 días', tono: 'tarde' });
    expect(plazo('2026-12-17', '2026-12-17')?.texto).toBe('Para hoy');
    expect(plazo('2026-12-18', '2026-12-17')?.texto).toBe('Para mañana');
    expect(plazo('2026-12-22', '2026-12-17')?.texto).toBe('Para el mar 22 dic');
  });
});

describe('whatsapp', () => {
  it('arma el link con 549', () => {
    expect(linkWhatsApp('11 6291-3437')).toBe('https://wa.me/5491162913437');
    expect(linkWhatsApp('011 15 6291-3437')).toBe('https://wa.me/5491162913437');
    expect(linkWhatsApp('')).toBeNull();
  });
});
