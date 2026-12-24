import type { Metadata } from 'next';
import { Imagen } from '@/componentes/imagen';
import { Pagina } from '@/componentes/pagina';
import { Camino } from '@/componentes/camino';
import { Flecha } from '@/componentes/marca';
import { Cierre } from '@/componentes/portada-resto';
import { TALLER } from '@/lib/datos';
import s from './nosotros.module.css';

export const metadata: Metadata = {
  title: 'Taller metalúrgico en El Talar, Tigre',
  description: 'Más de 30 años diseñando y fabricando piezas y estructuras de metal a medida en El Talar, Tigre. Asesoramiento desde el diseño hasta la entrega.',
  alternates: { canonical: '/sobre-nosotros' }, openGraph: { url: '/sobre-nosotros' },
};

export default function SobreNosotros() {
  return (
    <Pagina>
      <section className={`claro seccion ${s.inicio}`} data-tema="claro">
        <div className="caja">
          <h1 className={`t1 ${s.titulo}`}>Más de 30 años haciendo piezas de metal en El Talar.</h1>
          <Imagen slug="familia-de-piezas" formato="16x9" celu="4x5" alt="Piezas de chapa cortadas, plegadas y pintadas, una al lado de la otra" sizes="(min-width: 1440px) 1320px, 92vw" prioridad className={s.foto} />
          <div className={`grilla ${s.texto}`}>
            <p className={s.primero} data-aparece>Diseñamos, desarrollamos y fabricamos piezas y estructuras de metal a medida.</p>
            <div className={s.sigue} data-aparece>
              <p>Trabajamos con empresas chicas y grandes, desde una pieza única hasta series completas.</p>
              <p>El trato es directo: te asesoramos desde el diseño hasta la entrega.</p>
            </div>
          </div>
        </div>
      </section>
      <Camino />
      <section className={`claro seccion ${s.donde}`} data-tema="claro">
        <div className="caja" data-aparece>
          <h2 className={s.rotulo}>Dónde estamos</h2>
          <p className={`t1 ${s.direccion}`}>{TALLER.calle}, {TALLER.localidad}</p>
          <p className="bajada">Partido de {TALLER.partido}, Buenos Aires.</p>
          <a href={TALLER.mapa} target="_blank" rel="noopener" className={`enlace ${s.ir}`}><span>Cómo llegar</span><Flecha /></a>
        </div>
      </section>
      <Cierre />
    </Pagina>
  );
}
