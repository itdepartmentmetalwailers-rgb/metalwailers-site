'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { sonido } from '@/cine/sonido';
import s from './boton-sonido.module.css';

// En el encabezado se presenta con su nombre unos segundos; como `chapa`, sobre una imagen, es sólo el ícono.
export function BotonSonido({ chapa = false }: { chapa?: boolean }) {
  const estado = useSyncExternalStore(sonido.suscribir, sonido.estado, () => 'nada' as const);
  const [nuevo, setNuevo] = useState(true);
  const hay = estado !== 'nada';
  useEffect(() => { if (!hay) return; const t = setTimeout(() => setNuevo(false), 6000); return () => clearTimeout(t); }, [hay]);
  if (!hay) return null;
  return (
    <button className={`${s.boton} ${chapa ? s.chapa : ''}`} data-ancho={!chapa && nuevo && estado === 'no'} aria-pressed={estado === 'si'} aria-label={estado === 'si' ? 'Apagar el sonido' : 'Activar el sonido'} onClick={() => { setNuevo(false); void sonido.alternar(); }}>
      <span className={s.barras} aria-hidden="true"><i /><i /><i /><i /></span><span className={s.texto} aria-hidden="true"><span className={s.largo}>Activar sonido</span><span className={s.corto}>Sonido</span></span>
    </button>
  );
}
