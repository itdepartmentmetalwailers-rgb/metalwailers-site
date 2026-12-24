import { CRM, TALLER } from '@/lib/datos';
import { SERVICIOS } from '@/contenido/servicios';
import { Enlace, WhatsApp } from './enlace';
import { Isotipo } from './marca';
import s from './pie.module.css';

export function Pie() {
  return (
    <footer className={`oscuro ${s.pie}`} data-tema="oscuro">
      <div className={s.marco}><Isotipo className={s.calado} /></div>
      <div className={`caja ${s.columnas}`}>
        <address className={s.donde}>
          <p className={s.nombre}>Metalwailers</p>
          <a href={TALLER.mapa} target="_blank" rel="noopener">{TALLER.calle}, {TALLER.localidad}<br />{TALLER.partido}, Buenos Aires</a>
          <WhatsApp lugar="footer">{TALLER.telefonoVisible}</WhatsApp>
          <a href={`mailto:${TALLER.mail}`}>{TALLER.mail}</a>
          <a href={TALLER.instagram} target="_blank" rel="noopener">Instagram</a>
        </address>
        <nav className={s.servicios} aria-label="Servicios">
          {SERVICIOS.map((x) => <Enlace key={x.slug} href={`/servicios/${x.slug}`}>{x.nombre}</Enlace>)}
        </nav>
        <nav aria-label="Páginas">
          <Enlace href="/servicios">Servicios</Enlace><Enlace href="/sobre-nosotros">Sobre nosotros</Enlace><Enlace href="/contacto">Contacto</Enlace><Enlace href="/privacidad">Privacidad</Enlace>
        </nav>
      </div>
      <div className={`caja ${s.base}`}><span>© {new Date().getFullYear()} Metalwailers</span><a href={CRM} rel="nofollow">Ingreso del taller</a></div>
    </footer>
  );
}
