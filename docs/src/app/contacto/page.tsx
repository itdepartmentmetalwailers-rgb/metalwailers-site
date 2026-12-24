import type { Metadata } from 'next';
import { WhatsApp } from '@/componentes/enlace';
import { Formulario } from '@/componentes/formulario';
import { Pagina } from '@/componentes/pagina';
import { TALLER } from '@/lib/datos';
import s from './contacto.module.css';

export const metadata: Metadata = {
  title: 'Pedí tu presupuesto',
  description: 'Contanos qué pieza necesitás y pedí tu presupuesto por WhatsApp. Taller en Gorriti 1399, El Talar, Tigre.',
  alternates: { canonical: '/contacto' }, openGraph: { url: '/contacto' },
};

export default function Contacto() {
  return (
    <Pagina>
      <section className={`claro seccion ${s.contacto}`} data-tema="claro">
        <div className="caja">
          <h1 className={`t1 ${s.titulo}`}>Pedí tu presupuesto.</h1>
          <Formulario />
          <address className={s.directo}>
            <p><span>WhatsApp</span><WhatsApp lugar="contacto">{TALLER.telefonoVisible}</WhatsApp></p>
            <p><span>Mail</span><a href={`mailto:${TALLER.mail}`}>{TALLER.mail}</a></p>
            <p><span>Taller</span><a href={TALLER.mapa} target="_blank" rel="noopener">{TALLER.calle}, {TALLER.localidad}, {TALLER.partido}</a></p>
          </address>
        </div>
      </section>
    </Pagina>
  );
}
