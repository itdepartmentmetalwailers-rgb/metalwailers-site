'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { anotarEnvio, borrarEnvio } from '@/app/(panel)/envios/acciones';
import { diaCorto, montoEscrito, pesos } from '@/components/campana/formato';
import { useAviso } from '@/components/ui/avisos';
import { Boton } from '@/components/ui/boton';
import { Campo } from '@/components/ui/campo';
import { Dialogo } from '@/components/ui/dialogo';
import { IconoCruz } from '@/components/ui/iconos';
import { BULTOS, estimar, MEDIDAS, parecidos, textoCliente, type EnvioReal, type Localidad, type Medida, type Via } from '@/lib/envios/calculo';
import { Buscador, lugar } from './buscador';
import { Cifra } from './cifra';

const VIAS: { via: Via; texto: string }[] = [
  { via: 'propio', texto: 'Gustavo' },
  { via: 'andreani', texto: 'Andreani' },
];

const chip = (elegido: boolean) =>
  `min-h-14 rounded-xl border px-2 font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-salida active:scale-[0.97] ${
    elegido ? 'border-brasa-texto/60 bg-brasa-fondo text-tinta' : 'border-linea bg-alta text-tinta-2 hover:border-control hover:text-tinta'
  }`;

export function Envios({ inicial, hoy }: { inicial: EnvioReal[]; hoy: string }) {
  const avisar = useAviso();
  const [reales, setReales] = useState(inicial);
  const [medida, setMedida] = useState<Medida>('p80');
  const [destino, setDestino] = useState<Localidad | null>(null);
  const [promo, setPromo] = useState(true);
  const [copiado, setCopiado] = useState(false);
  const [anotando, setAnotando] = useState(false);
  const [via, setVia] = useState<Via>('propio');
  const [error, setError] = useState('');
  const resultado = useRef<HTMLElement>(null);
  const campoMonto = useRef<HTMLInputElement>(null);

  // showModal manda el foco a la cruz; el efecto del padre corre después y lo lleva al monto.
  useEffect(() => {
    if (anotando) campoMonto.current?.focus();
  }, [anotando]);

  const e = useMemo(() => (destino ? estimar(medida, destino, reales) : null), [medida, destino, reales]);
  const cerca = useMemo(() => (destino ? parecidos(medida, destino, reales, 5) : []), [medida, destino, reales]);
  const texto = destino && e ? textoCliente(medida, destino, e, promo) : '';

  function elegirDestino(l: Localidad | null) {
    setDestino(l);
    if (l && matchMedia('(max-width: 1023px)').matches) {
      const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      setTimeout(() => resultado.current?.scrollIntoView({ behavior: suave, block: 'start' }), 120);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      navigator.vibrate?.(10);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      avisar('error', 'No se pudo copiar. Mantené apretado el texto y copialo.');
    }
  }

  async function poner(envio: EnvioReal, conDeshacer: boolean) {
    setReales((r) => [envio, ...r]);
    const r = await anotarEnvio(envio);
    if (!r.ok) {
      setReales((lista) => lista.filter((x) => x.id !== envio.id));
      return avisar('error', r.error);
    }
    if (conDeshacer) avisar('ok', 'Anotado', { texto: 'Deshacer', alHacer: () => void sacar(envio, false) });
  }

  async function sacar(envio: EnvioReal, conDeshacer: boolean) {
    setReales((r) => r.filter((x) => x.id !== envio.id));
    const r = await borrarEnvio(envio.id);
    if (!r.ok) {
      setReales((lista) => [envio, ...lista]);
      return avisar('error', r.error);
    }
    if (conDeshacer) avisar('ok', 'Borrado', { texto: 'Deshacer', alHacer: () => void poner(envio, false) });
  }

  function guardar(form: FormData) {
    if (!destino || !e) return;
    const monto = Math.round(montoEscrito(String(form.get('monto'))));
    if (!(monto >= 1000)) return setError('Escribí cuánto se cobró, por ejemplo 85.000.');
    setAnotando(false);
    void poner({ id: crypto.randomUUID(), localidad: destino.nombre, provincia: destino.provincia, km: e.km, medida, via, monto, fecha: String(form.get('fecha')) }, true);
  }

  const tope = e ? Math.max(e.hasta, e.mostrador, e.monto) * 1.04 : 1;
  const enPista = (n: number) => `${(n / tope) * 100}%`;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 md:px-8">
      <h1 className="text-5xl font-bold">Envíos</h1>
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <section aria-label="Qué y a dónde" className="placa flex animate-entra flex-col gap-5 rounded-2xl p-4 md:p-5 lg:col-span-5">
          {[false, true].map((ruedas) => (
            <div key={String(ruedas)} role="group" aria-label={ruedas ? 'Con ruedas' : 'Con patas'}>
              <p className="mb-1.5 font-semibold">{ruedas ? 'Con ruedas' : 'Con patas'}</p>
              <div className={`grid gap-2 ${ruedas ? 'grid-cols-3' : 'grid-cols-4'}`}>
                {MEDIDAS.filter((m) => BULTOS[m].ruedas === ruedas).map((m) => (
                  <button key={m} type="button" aria-pressed={medida === m} aria-label={BULTOS[m].nombre} onClick={() => setMedida(m)} className={`${chip(medida === m)} ${ruedas ? 'text-[1.0625rem] leading-tight' : 'text-xl tabular-nums'}`}>
                    {BULTOS[m].corto}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Buscador elegida={destino} alElegir={elegirDestino} />
        </section>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <section ref={resultado} aria-label="Precio del envío" className="placa relative flex scroll-mt-3 animate-entra flex-col gap-4 rounded-2xl p-4 [animation-delay:40ms] md:p-5">
            {e && destino ? <span key={`${medida}-${destino.nombre}-${destino.lat}-${e.monto}`} className="luz-envio" /> : null}
            <p className="self-start rounded-full bg-alta px-3.5 py-1.5 font-semibold text-tinta-2">
              {e ? `${e.via === 'propio' ? 'Lo lleva Gustavo' : 'Va por Andreani'} · a ${e.km.toLocaleString('es-AR')} km` : 'Elegí la localidad'}
            </p>
            <div aria-live="polite">
              <p className="text-tinta-2">Envío estimado</p>
              <p className={`mt-1 font-titulo text-6xl leading-none font-bold sm:text-7xl xl:text-8xl ${e ? '' : 'text-tinta-3'}`}>
                <Cifra valor={e?.monto ?? null} />
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-[color-mix(in_oklab,var(--color-exito)_9%,var(--color-placa))] px-4 py-3">
              <p className="font-semibold">Con el 50 % bonificado</p>
              <p className={`font-titulo text-4xl leading-none font-bold ${e ? 'text-exito' : 'text-tinta-3'}`}>
                <Cifra valor={e ? e.monto / 2 : null} />
              </p>
            </div>

            {e && destino ? (
              <>
                <div>
                  <div aria-hidden="true" className="relative h-2 rounded-full bg-alta">
                    <span className="absolute inset-y-0 rounded-full bg-tinta-3/60" style={{ left: enPista(e.desde), right: `calc(100% - ${enPista(e.hasta)})` }} />
                    <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-tinta" style={{ left: enPista(e.monto) }} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap justify-between gap-x-4 text-tinta-2 tabular-nums">
                    <p>
                      Entre {pesos(e.desde)} y {pesos(e.hasta)}
                    </p>
                    {e.via === 'propio' && e.mostrador < e.monto ? (
                      <p className="font-semibold text-tinta">Por Andreani sale menos: {pesos(e.mostrador)}</p>
                    ) : (
                      <p>Mostrador Andreani {pesos(e.mostrador)}</p>
                    )}
                  </div>
                  <p className="mt-1 text-tinta-3">
                    {e.ultimo ? `Es lo que se cobró ahí el ${diaCorto(e.ultimo.fecha)}` : e.usados ? `Según ${e.usados} envíos anteriores` : 'Según la tarifa de Andreani'}
                  </p>
                </div>

                <div className="flex flex-col gap-3 border-t border-linea pt-4">
                  <div role="group" aria-label="Qué se copia" className="flex gap-1 self-start rounded-full border border-linea bg-fondo/50 p-1">
                    {[true, false].map((con) => (
                      <button key={String(con)} type="button" aria-pressed={promo === con} onClick={() => setPromo(con)} className={`h-11 rounded-full px-4 font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.96] ${promo === con ? 'bg-alta text-tinta' : 'text-tinta-3 hover:text-tinta'}`}>
                        {con ? 'Con promo' : 'Sin promo'}
                      </button>
                    ))}
                  </div>
                  <p className="rounded-xl bg-fondo/60 px-4 py-3 select-text">{texto}</p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Boton grande onClick={() => void copiar()} className="sm:flex-1">
                      {copiado ? 'Copiado' : 'Copiar para el cliente'}
                    </Boton>
                    <Boton
                      grande
                      variante="secundario"
                      onClick={() => {
                        setVia(e.via);
                        setError('');
                        setAnotando(true);
                      }}
                    >
                      Anotar lo que se cobró
                    </Boton>
                  </div>
                </div>
              </>
            ) : null}
          </section>

          {destino ? (
            <section className="placa flex animate-entra flex-col gap-2 rounded-2xl p-4 [animation-delay:80ms] md:p-5">
              <h2 className="text-3xl font-bold">Ya cotizados cerca</h2>
              {cerca.length === 0 ? <p className="text-tinta-2">Todavía no hay envíos anotados.</p> : null}
              <ul className="flex flex-col divide-y divide-linea">
                {cerca.map((r) => (
                  <li key={r.id} className="flex min-h-14 items-center gap-3 py-2">
                    <div className="min-w-0 flex-1 leading-snug">
                      <p className="font-semibold">{r.localidad}</p>
                      <p className="text-tinta-2">{[r.medida ? BULTOS[r.medida].nombre : null, `${r.km.toLocaleString('es-AR')} km`, diaCorto(r.fecha)].filter(Boolean).join(' · ')}</p>
                    </div>
                    <span className="shrink-0 text-lg font-semibold tabular-nums">{pesos(r.monto)}</span>
                    <button type="button" onClick={() => void sacar(r, true)} aria-label={`Borrar ${r.localidad}, ${pesos(r.monto)}`} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-tinta-3 hover:bg-alta hover:text-tinta">
                      <IconoCruz />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>

      <Dialogo abierto={anotando} onCerrar={() => setAnotando(false)} titulo="Anotar lo que se cobró" descripcion={destino ? `${BULTOS[medida].nombre} · ${destino.nombre}, ${lugar(destino)}` : undefined}>
        <form key={String(anotando)} action={guardar} className="flex flex-col gap-4">
          <Campo ref={campoMonto} etiqueta="Precio sin la bonificación" name="monto" inputMode="numeric" required autoComplete="off" placeholder={e ? e.monto.toLocaleString('es-AR') : '80.000'} error={error} />
          <div role="group" aria-label="Por dónde fue" className="grid grid-cols-2 gap-2">
            {VIAS.map((v) => (
              <button key={v.via} type="button" aria-pressed={via === v.via} onClick={() => setVia(v.via)} className={chip(via === v.via)}>
                {v.texto}
              </button>
            ))}
          </div>
          <Campo etiqueta="Qué día" name="fecha" type="date" required defaultValue={hoy} max={hoy} />
          <Boton type="submit" grande>
            Anotar
          </Boton>
        </form>
      </Dialogo>
    </div>
  );
}
