'use client';

import { Check, MessageCircle, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ESTADOS, NOMBRE_ESTADO, TRABAJOS, cambiarEstado, destrabar, fechaCorta, pagado, plata, plazo, progreso, saldo, siguienteEtapa, tildarEtapa, type Estado, type Pedido } from '@/lib/pedidos';
import { Seccion, usePanel } from './panel';

export function Tramos({ pedido }: { pedido: Pedido }) {
  const { hechas, total } = progreso(pedido);
  if (total < 2) return null;
  return (
    <div className="tramos" data-fin={hechas === total} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechas} aria-label={`${hechas} de ${total} etapas`}>
      {pedido.etapas.map((e) => (
        <span key={e.id} className="tramo" data-hecha={e.hecha} />
      ))}
    </div>
  );
}

function Plazo({ pedido }: { pedido: Pedido }) {
  const { hoy } = usePanel();
  if (pedido.estado === 'entregado' || pedido.estado === 'por_confirmar') return null;
  if (pedido.estado === 'terminado') return saldo(pedido) === 0 ? <span className="text-[13px] font-semibold text-verde">Pagado</span> : null;
  const p = plazo(pedido.entrega, hoy);
  if (!p) return null;
  const tarde = p.tono === 'tarde';
  return <span className={`text-[13px] font-semibold ${tarde ? 'text-oxido' : p.tono === 'hoy' ? 'text-tinta' : 'text-tinta-3'}`}>{p.texto}</span>;
}

export function Tarjeta({ pedido, i = 0, conEstado = false }: { pedido: Pedido; i?: number; conEstado?: boolean }) {
  const { abrir, aplicar, ahora, ir } = usePanel();
  const sigue = siguienteEtapa(pedido);
  const { hechas, total } = progreso(pedido);
  const debe = saldo(pedido) ?? 0;
  const e = pedido.estado;

  return (
    <article className="tarjeta entra" style={{ ['--i' as string]: Math.min(i, 10) }}>
      <button className="tarjeta-toque" onClick={() => abrir(pedido.id)} aria-label={`Abrir el pedido de ${pedido.cliente}`} />
      <div className="tarjeta-cuerpo p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate text-[16.5px] font-semibold leading-snug">{pedido.cliente}</h3>
          <div className="flex flex-none items-center gap-2 pt-0.5">
            {conEstado ? <span className="estado" data-e={e}>{NOMBRE_ESTADO[e]}</span> : <Plazo pedido={pedido} />}
          </div>
        </div>
        <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-tinta-2">{pedido.descripcion || pedido.tipos.map((t) => TRABAJOS.find((x) => x.id === t)?.nombre).join(' · ')}</p>
        {conEstado && (
          <div className="mt-1.5">
            <Plazo pedido={pedido} />
          </div>
        )}

        {e === 'frenado' && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-[12px] bg-oxido-fondo py-1.5 pl-3 pr-1.5">
            <span className="min-w-0 truncate text-[14px] font-semibold text-oxido">{pedido.motivo}</span>
            <button className="boton boton-chico flex-none" onClick={() => aplicar(destrabar(pedido, ahora()), `${pedido.cliente}: destrabado`)}>
              Destrabar
            </button>
          </div>
        )}

        {total > 1 && e !== 'por_confirmar' && e !== 'entregado' && (
          <div className="mt-3.5">
            <Tramos pedido={pedido} />
            <div className="mt-1.5 flex justify-between text-[12.5px] text-tinta-3">
              <span>{sigue ? `Sigue ${sigue.nombre.toLowerCase()}` : 'Todas las etapas listas'}</span>
              <span className="cifra">
                {hechas}/{total}
              </span>
            </div>
          </div>
        )}

        {(e === 'pendiente' || e === 'en_proceso') && sigue && (
          <button className="boton mt-3 w-full justify-start gap-2.5 pl-3" onClick={() => aplicar(tildarEtapa(pedido, sigue.id, ahora()), total === hechas + 1 ? `${pedido.cliente}: terminado` : `${sigue.nombre}: listo`)}>
            <span className="grid h-6 w-6 place-items-center rounded-[8px] border-[1.5px] border-linea-2">
              <Check size={14} strokeWidth={3} className="opacity-25" />
            </span>
            {total > 1 ? sigue.nombre : 'Terminado'}
          </button>
        )}

        {(e === 'pendiente' || e === 'en_proceso') && !sigue && (
          <button className="boton mt-3 w-full" onClick={() => aplicar(cambiarEstado(pedido, 'terminado', ahora()), `${pedido.cliente}: terminado`)}>
            Terminado
          </button>
        )}

        {e === 'terminado' && (
          <div className="mt-3 flex gap-2">
            <button className="boton boton-tinta flex-1" onClick={() => aplicar(cambiarEstado(pedido, 'entregado', ahora()), `${pedido.cliente}: entregado`)}>
              Entregado
            </button>
            {debe > 0 && (
              <button className="boton flex-1" onClick={() => abrir(pedido.id)}>
                Cobrar {plata(debe)}
              </button>
            )}
          </div>
        )}

        {e === 'entregado' && debe > 0 && (
          <button className="boton mt-3 w-full" onClick={() => abrir(pedido.id)}>
            Falta cobrar {plata(debe)}
          </button>
        )}

        {e === 'por_confirmar' && (
          <div className="mt-3 flex gap-2">
            <button className="boton boton-tinta flex-1" onClick={() => aplicar(cambiarEstado(pedido, 'pendiente', ahora()), `${pedido.cliente}: confirmado`)}>
              Es un pedido
            </button>
            <button className="boton flex-1" onClick={() => aplicar({ ...pedido, archivado: true }, 'Descartado')}>
              No es trabajo
            </button>
          </div>
        )}

        {e !== 'terminado' && e !== 'entregado' && e !== 'por_confirmar' && debe > 0 && pagado(pedido) === 0 && pedido.presupuesto != null && (
          <button className="mt-2.5 text-[12.5px] font-medium text-ambar underline-offset-2 hover:underline" onClick={() => ir('cobros')}>
            Sin seña · {plata(pedido.presupuesto)}
          </button>
        )}
      </div>
    </article>
  );
}

function Compacta({ pedido, i }: { pedido: Pedido; i: number }) {
  const { abrir } = usePanel();
  const debe = saldo(pedido) ?? 0;
  const sigue = siguienteEtapa(pedido);
  const e = pedido.estado;
  return (
    <article className="tarjeta entra min-w-0" style={{ ['--i' as string]: Math.min(i, 10) }}>
      <button className="tarjeta-toque" onClick={() => abrir(pedido.id)} aria-label={`Abrir el pedido de ${pedido.cliente}`} />
      <div className="tarjeta-cuerpo p-3.5">
        <h3 className="text-[15px] font-semibold leading-snug">{pedido.cliente}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-tinta-2">{pedido.descripcion}</p>
        {e === 'frenado' && <p className="mt-2.5 rounded-[10px] bg-oxido-fondo px-2.5 py-1.5 text-[13px] font-semibold text-oxido">{pedido.motivo}</p>}
        {pedido.etapas.length > 1 && e !== 'entregado' && (
          <div className="mt-3">
            <Tramos pedido={pedido} />
            {sigue && <p className="mt-1.5 text-[12px] text-tinta-3">Sigue {sigue.nombre.toLowerCase()}</p>}
          </div>
        )}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 empty:hidden">
          <Plazo pedido={pedido} />
          {debe > 0 && (e === 'terminado' || e === 'entregado') && <span className="cifra text-[13px] font-semibold text-ambar">Debe {plata(debe)}</span>}
        </div>
      </div>
    </article>
  );
}

function Vacio({ texto }: { texto: string }) {
  return <p className="rounded-[18px] border border-dashed border-linea-2 px-4 py-5 text-[14px] text-tinta-3">{texto}</p>;
}

function Lista({ pedidos, vacio, conEstado, columnas }: { pedidos: Pedido[]; vacio: string; conEstado?: boolean; columnas?: boolean }) {
  if (pedidos.length === 0) return <Vacio texto={vacio} />;
  return (
    <div className={columnas ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'grid grid-cols-1 gap-3'}>
      {pedidos.map((p, i) => (
        <Tarjeta key={p.id} pedido={p} i={i} conEstado={conEstado} />
      ))}
    </div>
  );
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function fechaLarga(hoy: string) {
  const d = new Date(hoy + 'T12:00:00Z');
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

export function Hoy() {
  const { tablero, hoy, ir, nuevo, pedidos } = usePanel();
  const { paraHoy, frenados, listos, despues, porConfirmar, aCobrar } = tablero;

  if (pedidos.length === 0) {
    return (
      <div className="entra grid min-h-[60dvh] place-items-center text-center">
        <div>
          <h1 className="titulo text-[34px] font-semibold">Todavía no hay pedidos</h1>
          <button className="boton boton-tinta mt-6 px-6" onClick={nuevo}>
            <Plus size={18} strokeWidth={2.4} />
            Cargar el primero
          </button>
        </div>
      </div>
    );
  }

  const cifras = [
    { n: String(paraHoy.length), de: 'para hoy', a: '#para-hoy', tono: '' },
    { n: String(frenados.length), de: frenados.length === 1 ? 'frenado' : 'frenados', a: '#frenados', tono: frenados.length ? 'text-oxido' : '' },
    { n: String(listos.length), de: 'sin retirar', a: '#listos', tono: listos.length ? 'text-verde' : '' },
  ];

  return (
    <div className="grid grid-cols-1 gap-8">
      <header className="entra">
        <p className="text-[14px] font-medium text-tinta-3 first-letter:uppercase">{fechaLarga(hoy)}</p>
        <div className="mt-3 flex items-end gap-x-8 lg:gap-x-9">
          {cifras.map((c) => (
            <a key={c.de} href={c.a} className={`group flex flex-col gap-1 rounded-lg lg:flex-row lg:items-baseline lg:gap-2 ${c.tono}`}>
              <span className="cifra text-[56px] font-semibold leading-[0.85] lg:text-[72px]">{c.n}</span>
              <span className="text-[14px] font-semibold text-tinta-2 underline-offset-4 group-hover:underline lg:text-[15px]">{c.de}</span>
            </a>
          ))}
          <button className="ml-auto hidden items-baseline gap-2 rounded-lg text-right lg:flex" onClick={() => ir('cobros')}>
            <span className="text-[15px] font-semibold text-tinta-2">A cobrar</span>
            <span className="cifra text-[32px] font-semibold leading-none">{plata(aCobrar)}</span>
          </button>
        </div>
      </header>

      {porConfirmar.length > 0 && (
        <Seccion titulo="Llegaron por WhatsApp" cuenta={porConfirmar.length} tono="ambar">
          <Lista pedidos={porConfirmar} vacio="" columnas />
        </Seccion>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
        <div id="para-hoy" className="scroll-mt-24">
          <Seccion titulo="Para hoy" cuenta={paraHoy.length}>
            <Lista pedidos={paraHoy} vacio="Nada para hoy" />
          </Seccion>
        </div>
        <div className="grid grid-cols-1 gap-8">
          <div id="frenados" className="scroll-mt-24">
            <Seccion titulo="Frenados" cuenta={frenados.length} tono={frenados.length ? 'oxido' : undefined}>
              <Lista pedidos={frenados} vacio="Nada frenado" />
            </Seccion>
          </div>
          <div id="listos" className="scroll-mt-24">
            <Seccion titulo="Terminados sin retirar o cobrar" cuenta={listos.length} tono={listos.length ? 'verde' : undefined}>
              <Lista pedidos={listos} vacio="Todo entregado y cobrado" />
            </Seccion>
          </div>
        </div>
      </div>

      {despues.length > 0 && (
        <Seccion titulo="Lo que viene" cuenta={despues.length}>
          <div className="bloque divide-y divide-linea overflow-hidden">
            {despues.map((p) => (
              <Fila key={p.id} pedido={p} />
            ))}
          </div>
        </Seccion>
      )}
    </div>
  );
}

function Fila({ pedido }: { pedido: Pedido }) {
  const { abrir, hoy } = usePanel();
  const p = plazo(pedido.entrega, hoy);
  return (
    <button className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors active:bg-black/5 [@media(hover:hover)]:hover:bg-black/[.03]" onClick={() => abrir(pedido.id)}>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{pedido.cliente}</span>
        <span className="block truncate text-[13.5px] text-tinta-2">{pedido.descripcion}</span>
      </span>
      <span className="flex-none text-[13px] font-medium text-tinta-3">{p ? p.texto.replace('Para el ', '') : 'Sin fecha'}</span>
    </button>
  );
}

const COLUMNAS: Estado[] = ['pendiente', 'en_proceso', 'frenado', 'terminado', 'entregado'];

export function Pedidos() {
  const { pedidos, nuevo } = usePanel();
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado>('en_proceso');

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return pedidos.filter((p) => p.estado !== 'por_confirmar' && (!tipo || p.tipos.includes(tipo)) && (!q || `${p.cliente} ${p.descripcion} ${p.telefono}`.toLowerCase().includes(q)));
  }, [pedidos, busca, tipo]);

  const por = useMemo(() => {
    const m = Object.fromEntries(ESTADOS.map((e) => [e, [] as Pedido[]])) as Record<Estado, Pedido[]>;
    for (const p of filtrados) m[p.estado].push(p);
    for (const e of ESTADOS) m[e].sort((a, b) => (a.entrega ?? '9999').localeCompare(b.entrega ?? '9999'));
    m.entregado.reverse();
    return m;
  }, [filtrados]);

  const usados = useMemo(() => TRABAJOS.filter((t) => pedidos.some((p) => p.tipos.includes(t.id))), [pedidos]);
  const buscando = busca.trim().length > 0;

  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="entra flex flex-wrap items-center gap-3">
        <h1 className="titulo mr-auto text-[34px] font-semibold leading-none lg:text-[40px]">Pedidos</h1>
        <label className="relative order-last w-full lg:order-none lg:w-[300px]">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta-3" />
          <input className="campo !pl-10" placeholder="Buscar cliente o trabajo" aria-label="Buscar cliente o trabajo" value={busca} onChange={(e) => setBusca(e.target.value)} type="search" enterKeyHint="search" />
        </label>
        <button className="boton boton-tinta hidden lg:inline-flex" onClick={nuevo}>
          <Plus size={18} strokeWidth={2.4} />
          Nuevo pedido
        </button>
      </header>

      <div className="sin-barra entra -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" style={{ ['--i' as string]: 1 }} role="group" aria-label="Tipo de trabajo">
        <button className="chip" aria-pressed={tipo === null} onClick={() => setTipo(null)}>
          Todos
        </button>
        {usados.map((t) => (
          <button key={t.id} className="chip" aria-pressed={tipo === t.id} onClick={() => setTipo(tipo === t.id ? null : t.id)}>
            {t.nombre}
          </button>
        ))}
      </div>

      <div className="hidden items-start gap-4 lg:grid lg:grid-cols-5">
        {COLUMNAS.map((e, c) => (
          <section key={e} className="entra min-w-0" style={{ ['--i' as string]: c + 2 }}>
            <h2 className="mb-3 flex items-center gap-2">
              <span className="estado" data-e={e}>{NOMBRE_ESTADO[e]}</span>
              <span className="cifra text-[14px] text-tinta-3">{por[e].length}</span>
            </h2>
            <div className="grid gap-3">
              {por[e].map((p, i) => (
                <Compacta key={p.id} pedido={p} i={i} />
              ))}
              {por[e].length === 0 && <div className="h-20 rounded-[18px] border border-dashed border-linea-2" />}
            </div>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {!buscando && (
          <div className="sin-barra -mx-4 flex gap-1.5 overflow-x-auto border-b border-linea px-4" role="tablist" aria-label="Estado">
            {COLUMNAS.map((e) => (
              <button key={e} role="tab" aria-selected={estado === e} onClick={() => setEstado(e)} className={`relative flex h-11 flex-none items-center gap-1.5 px-2.5 text-[14.5px] font-semibold transition-colors ${estado === e ? 'text-tinta' : 'text-tinta-3'}`}>
                {NOMBRE_ESTADO[e]}
                <span className="cifra text-[13px] font-medium opacity-70">{por[e].length}</span>
                {estado === e && <span className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full bg-tinta" />}
              </button>
            ))}
          </div>
        )}
        <div key={buscando ? 'b' : estado}>
          <Lista pedidos={buscando ? filtrados : por[estado]} conEstado={buscando} vacio={buscando ? 'Ningún pedido con ese nombre' : `Nada ${NOMBRE_ESTADO[estado].toLowerCase()}`} />
        </div>
      </div>
    </div>
  );
}

export function Cobros() {
  const { pedidos, tablero, abrir, hoy } = usePanel();
  const deben = useMemo(() => pedidos.filter((p) => p.estado !== 'por_confirmar' && (saldo(p) ?? 0) > 0).sort((a, b) => (saldo(b) ?? 0) - (saldo(a) ?? 0)), [pedidos]);
  const mes = hoy.slice(0, 7);
  const cobradoMes = useMemo(() => pedidos.flatMap((p) => p.pagos).filter((x) => x.fecha.startsWith(mes)).reduce((s, x) => s + x.monto, 0), [pedidos, mes]);
  const sinPrecio = pedidos.filter((p) => p.presupuesto == null && p.estado !== 'por_confirmar' && p.estado !== 'entregado');

  return (
    <div className="grid grid-cols-1 gap-8">
      <header className="entra flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <p className="text-[15px] font-semibold text-tinta-2">A cobrar</p>
          <p className="cifra mt-1 text-[52px] font-semibold leading-[0.95] lg:text-[72px]">{plata(tablero.aCobrar)}</p>
        </div>
        <div className="lg:text-right">
          <p className="text-[15px] font-semibold text-tinta-2">Cobrado este mes</p>
          <p className="cifra mt-1 text-[28px] font-semibold leading-none text-verde lg:text-[32px]">{plata(cobradoMes)}</p>
        </div>
      </header>

      {deben.length === 0 ? (
        <Vacio texto="Nadie debe nada" />
      ) : (
        <div className="bloque divide-y divide-linea overflow-hidden">
          {deben.map((p, i) => {
            const pago = pagado(p);
            const total = p.presupuesto ?? 0;
            return (
              <button key={p.id} className="entra grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 text-left transition-colors active:bg-black/5 lg:grid-cols-[1.2fr_1fr_auto] [@media(hover:hover)]:hover:bg-black/[.03]" style={{ ['--i' as string]: Math.min(i, 10) }} onClick={() => abrir(p.id)}>
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold">{p.cliente}</span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="estado" data-e={p.estado}>{NOMBRE_ESTADO[p.estado]}</span>
                    {pago === 0 && <span className="text-[12.5px] font-semibold text-ambar">Sin seña</span>}
                  </span>
                </span>
                <span className="cifra text-right text-[20px] font-semibold lg:order-last lg:min-w-[150px]">{plata(saldo(p) ?? 0)}</span>
                <span className="col-span-2 lg:col-span-1">
                  <span className="block h-1.5 overflow-hidden rounded-full bg-black/10">
                    <span className="block h-full origin-left rounded-full bg-verde" style={{ width: `${total ? Math.round((pago / total) * 100) : 0}%` }} />
                  </span>
                  <span className="mt-1 block text-[12.5px] text-tinta-3">
                    Pagó {plata(pago)} de {plata(total)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {sinPrecio.length > 0 && (
        <Seccion titulo="Sin precio cargado" cuenta={sinPrecio.length}>
          <div className="bloque divide-y divide-linea overflow-hidden">
            {sinPrecio.map((p) => (
              <button key={p.id} className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 text-left active:bg-black/5" onClick={() => abrir(p.id)}>
                <span className="truncate font-semibold">{p.cliente}</span>
                <span className="text-[13px] font-medium text-tinta-3">Poner precio</span>
              </button>
            ))}
          </div>
        </Seccion>
      )}
    </div>
  );
}

export function BotonWhatsApp({ href }: { href: string }) {
  return (
    <a className="boton boton-chico" href={href} target="_blank" rel="noreferrer">
      <MessageCircle size={16} />
      WhatsApp
    </a>
  );
}

export { fechaCorta };
