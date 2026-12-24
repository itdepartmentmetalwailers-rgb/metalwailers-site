import { PRENDER } from '@/lib/luz';
import { Boton } from './boton';
import { Enlace } from './enlace';
import { LogoEncendido } from './logo-encendido';
import { Flecha } from './marca';
import s from './portada.module.css';

export const Portada = () => (
  <section className={`oscuro ${s.portada}`} data-tema="oscuro" data-portada aria-labelledby="titulo-de-inicio">
    <LogoEncendido />
    <script dangerouslySetInnerHTML={{ __html: PRENDER }} />
    <div className={s.zona}>
      <div className={s.letra}>
        <h1 id="titulo-de-inicio" className={`t1 ${s.h1}`}><span className={s.renglon}>Fabricamos piezas</span> <span className={s.renglon}>y estructuras</span> <span className={s.renglon}>de metal a medida.</span></h1>
        <p className={`bajada ${s.bajada}`}>Corte, plegado, soldadura y pintura a horno en un mismo taller de El Talar, Tigre. Más de 30 años de oficio.</p>
        <div className={s.botones}><Boton href="/contacto" className={s.pedir}>Pedir presupuesto</Boton><Enlace href="/servicios" className={`enlace ${s.ver}`}><span>Ver servicios</span><Flecha /></Enlace></div>
      </div>
    </div>
  </section>
);
