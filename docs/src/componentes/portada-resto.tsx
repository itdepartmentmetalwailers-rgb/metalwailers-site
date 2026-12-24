import { SECTORES, TALLER } from '@/lib/datos';
import { PREGUNTAS } from '@/contenido/preguntas';
import { Boton } from './boton';
import { Enlace, WhatsApp } from './enlace';
import { ListaServicios } from './lista-servicios';
import { Flecha } from './marca';
import { Preguntas } from './preguntas';
import { Treinta } from './treinta';
import s from './portada-resto.module.css';

export const Servicios = () => (
  <section id="servicios" className={`claro seccion ${s.servicios}`} data-tema="claro">
    <div className="caja">
      <div className={s.cabeza} data-aparece><h2 className="t2">Once procesos, un solo taller.</h2><Enlace data-aparta href="/servicios" className="enlace"><span>Ver servicios</span><Flecha /></Enlace></div>
      <ListaServicios />
    </div>
  </section>
);

export const Sectores = () => (
  <section className="claro seccion" data-tema="claro">
    <div className="caja">
      <h2 className={s.para} data-aparece>Trabajamos para</h2>
      <ul className={s.sectores} data-aparece>{SECTORES.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  </section>
);

export const Oficio = () => (
  <section className={`claro seccion ${s.oficio}`} data-tema="claro">
    <div className={`caja grilla ${s.oficioGrilla}`}>
      <Treinta />
      <div className={s.oficioLetra} data-aparece>
        <h2 className="t2">Más de 30 años haciendo piezas de metal.</h2>
        <p className="bajada">Te asesoramos desde el diseño hasta la entrega.</p>
        <Enlace href="/sobre-nosotros" className="enlace"><span>Conocé el taller</span><Flecha /></Enlace>
      </div>
    </div>
  </section>
);

export const Dudas = () => (
  <section className={`claro seccion ${s.dudas}`} data-tema="claro">
    <div className={s.columna}><h2 className="t2" data-aparece>Preguntas frecuentes</h2><Preguntas lista={PREGUNTAS} /></div>
  </section>
);

export const Cierre = ({ titulo = 'Contanos qué necesitás fabricar.', href = '/contacto' }: { titulo?: string; href?: string }) => (
  <section className={`oscuro ${s.cierre}`} data-tema="oscuro" data-cierre>
    <div className={s.foto} aria-hidden="true" />
    <div className={`caja ${s.cierreLetra}`} data-aparece>
      <h2 className="t2">{titulo}</h2>
      <Boton href={href} luz>Pedir presupuesto</Boton>
      <p className={s.telefono}>o escribinos al <WhatsApp lugar="cierre">{TALLER.telefonoVisible}</WhatsApp></p>
    </div>
  </section>
);
