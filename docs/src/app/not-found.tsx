import type { Metadata } from 'next';
import { Boton } from '@/componentes/boton';
import { Pagina } from '@/componentes/pagina';
import s from './no-esta.module.css';

export const metadata: Metadata = { title: 'Esta pieza no está', robots: { index: false } };

export default function NoEsta() {
  return (
    <Pagina>
      <section className={`oscuro ${s.noEsta}`} data-tema="oscuro" data-suelto>
        <div className={s.chapa} aria-hidden="true"><i /></div>
        <div className={`caja ${s.letra}`}>
          <h1 className="t1">Esta pieza no está.</h1>
          <p className="bajada">La página que buscás no existe o cambió de lugar.</p>
          <Boton href="/">Volver al inicio</Boton>
        </div>
      </section>
    </Pagina>
  );
}
