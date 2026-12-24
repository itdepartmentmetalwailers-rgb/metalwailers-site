import type { ReactNode } from 'react';
import { Enlace } from './enlace';
import { Flecha } from './marca';
import s from './boton.module.css';

type Props = { href?: string; children: ReactNode; chico?: boolean; luz?: boolean; ancho?: boolean; className?: string; onClick?: () => void; type?: 'submit' | 'button'; disabled?: boolean; icono?: ReactNode };

export function Boton({ href, children, chico, luz, ancho, className = '', icono, ...p }: Props) {
  const adentro = <><span className={s.texto}>{children}</span>{icono ?? <Flecha className={s.flecha} />}</>;
  const clase = `${s.boton} ${chico ? s.chico : ''} ${ancho ? s.ancho : ''}`;
  return (
    <span className={`${s.marco} ${luz ? s.luz : ''} ${ancho ? s.ancho : ''} ${className}`}>
      {href?.startsWith('http') ? <a href={href} target="_blank" rel="noopener" className={clase} onClick={p.onClick}>{adentro}</a>
        : href ? <Enlace href={href} className={clase} onClick={p.onClick}>{adentro}</Enlace> : <button className={clase} {...p}>{adentro}</button>}
    </span>
  );
}
