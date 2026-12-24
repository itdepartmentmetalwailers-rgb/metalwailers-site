import type { Metadata } from 'next';
import { Catalogo } from '@/componentes/catalogo';
import { Enlace } from '@/componentes/enlace';
import { Imagen } from '@/componentes/imagen';
import { Flecha } from '@/componentes/marca';
import { Pagina } from '@/componentes/pagina';
import { Cierre } from '@/componentes/portada-resto';
import { SERVICIOS } from '@/contenido/servicios';
import { SITIO } from '@/lib/datos';
import s from './servicios.module.css';

export const metadata: Metadata = {
  title: 'Servicios de corte, plegado, soldadura y pintura a horno',
  description: 'Corte láser y plasma, guillotinado, punzonado, balancinado, plegado, curvado, cilindrado, rolado, soldadura y pintura a horno en un mismo taller de El Talar, Tigre.',
  alternates: { canonical: '/servicios' }, openGraph: { url: '/servicios' },
};

const lista = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: SERVICIOS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.nombre, url: `${SITIO}/servicios/${x.slug}` })) };

export default function Servicios() {
  return (
    <Pagina>
      <section className={`claro seccion ${s.inicio}`} data-tema="claro">
        <div className="caja">
          <h1 className="t1">Servicios</h1>
          <p className={`bajada ${s.bajada}`}>Todo el proceso, de la chapa a la pieza pintada.</p>
          <Catalogo />
        </div>
      </section>
      <section className={`oscuro ${s.banda}`} data-tema="oscuro">
        <Imagen slug="plano-y-pieza" formato="16x9" celu="4x5" alt="Un plano sobre la mesa y, al lado, la pieza de chapa que salió de ese plano" sizes="100vw" className={s.foto} />
        <div className={`caja ${s.letra}`} data-aparece>
          <h2 className="t2">Asesoramiento y diseño</h2>
          <p className="bajada">Si todavía no tenés el plano, lo vemos juntos.</p>
          <Enlace href="/contacto?servicio=asesoramiento" className="enlace"><span>Contanos tu idea</span><Flecha /></Enlace>
        </div>
      </section>
      <Cierre />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lista) }} />
    </Pagina>
  );
}
