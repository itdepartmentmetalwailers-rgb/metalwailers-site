'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { IconoCruz } from '@/components/ui/iconos';
import { buscarLocalidad, type Localidad } from '@/lib/envios/calculo';

type Fila = [string, string, string, number, number];
let pedido: Promise<Localidad[]> | null = null;
function traerLocalidades() {
  pedido ??= fetch('/localidades.json')
    .then((r) => (r.ok ? (r.json() as Promise<Fila[]>) : Promise.reject(new Error(String(r.status)))))
    .then((filas) => filas.map(([nombre, partido, provincia, lat, lon]) => ({ nombre, partido, provincia, lat, lon })))
    .catch((e) => {
      pedido = null;
      throw e;
    });
  return pedido;
}

export const lugar = (l: Localidad) => [l.partido !== l.nombre ? l.partido : '', l.provincia].filter(Boolean).join(', ');

export function Buscador({ elegida, alElegir }: { elegida: Localidad | null; alElegir: (l: Localidad | null) => void }) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [todas, setTodas] = useState<Localidad[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const [texto, setTexto] = useState('');
  const [marcada, setMarcada] = useState(0);
  const [abierto, setAbierto] = useState(false);

  const cargar = () => {
    setFallo(false);
    traerLocalidades().then(setTodas, () => setFallo(true));
  };
  useEffect(() => {
    traerLocalidades().then(setTodas, () => setFallo(true));
    if (matchMedia('(pointer: fine)').matches) campo.current?.focus({ preventScroll: true });
  }, []);

  const opciones = useMemo(() => (todas && !elegida ? buscarLocalidad(texto, todas) : []), [todas, texto, elegida]);
  const mostrar = abierto && !elegida && texto.trim().length >= 2;

  // En el celular el teclado tapa media pantalla: el campo sube para que se vean las sugerencias.
  useEffect(() => {
    if (mostrar && matchMedia('(max-width: 1023px)').matches) caja.current?.scrollIntoView({ block: 'start' });
  }, [mostrar]);

  function elegir(l: Localidad) {
    alElegir(l);
    setTexto(l.nombre);
    setAbierto(false);
    campo.current?.blur();
  }

  function limpiar() {
    alElegir(null);
    setTexto('');
    campo.current?.focus();
  }

  return (
    <div ref={caja} className="scroll-mt-3">
      <label htmlFor={id} className="mb-1 block font-semibold">
        Localidad
      </label>
      <div className="relative">
        <input
          ref={campo}
          id={id}
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={mostrar && opciones[marcada] ? `${id}-${marcada}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Rosario, Tigre, Bahía Blanca…"
          value={texto}
          onFocus={() => setAbierto(true)}
          onBlur={() => setAbierto(false)}
          onChange={(e) => {
            if (elegida) alElegir(null);
            setTexto(e.target.value);
            setMarcada(0);
            setAbierto(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setAbierto(false);
            if (!opciones.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setMarcada((m) => (m + (e.key === 'ArrowDown' ? 1 : opciones.length - 1)) % opciones.length);
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              elegir(opciones[marcada] ?? opciones[0]);
            }
          }}
          className="min-h-14 w-full rounded-xl border border-control bg-fondo/60 px-3.5 pr-14 text-lg text-tinta transition-colors duration-150 placeholder:text-tinta-3 focus:border-brasa-texto"
        />
        {texto ? (
          <button type="button" onClick={limpiar} aria-label="Borrar la localidad" className="absolute inset-y-0 right-1 my-auto grid size-11 place-items-center rounded-lg text-tinta-2 hover:text-tinta">
            <IconoCruz />
          </button>
        ) : null}
      </div>
      {elegida ? <p className="mt-1 text-tinta-2">{lugar(elegida)}</p> : null}
      {mostrar ? (
        <div className="mt-2 animate-entra overflow-hidden rounded-xl border border-linea bg-alta">
          <ul id={`${id}-lista`} role="listbox" aria-label="Localidades" className="divide-y divide-linea">
            {opciones.map((l, i) => (
              <li
                key={`${l.nombre}-${l.partido}-${l.provincia}-${l.lat}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === marcada}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => elegir(l)}
                className={`flex min-h-14 cursor-pointer flex-col justify-center px-3.5 py-1.5 leading-tight ${i === marcada ? 'bg-linea/60' : 'hover:bg-linea/40'}`}
              >
                <span className="text-lg font-semibold">{l.nombre}</span>
                <span className="text-tinta-2">{lugar(l)}</span>
              </li>
            ))}
          </ul>
          {fallo ? (
            <p className="px-3.5 py-3">
              No pudimos cargar las localidades.{' '}
              <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={cargar} className="min-h-11 font-semibold text-brasa-texto">
                Reintentar
              </button>
            </p>
          ) : !todas ? (
            <div className="esqueleto m-3 h-10" />
          ) : opciones.length === 0 ? (
            <p className="px-3.5 py-3 text-tinta-2">No encontramos «{texto.trim()}». Probá con la ciudad más cercana.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
