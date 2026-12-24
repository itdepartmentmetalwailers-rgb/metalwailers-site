import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Boton } from '@/componentes/boton';
import { Enlace } from '@/componentes/enlace';
import { Imagen } from '@/componentes/imagen';
import { Flecha } from '@/componentes/marca';
import { Pagina } from '@/componentes/pagina';
import { Cierre } from '@/componentes/portada-resto';
import { Preguntas } from '@/componentes/preguntas';
import { Tapa } from '@/componentes/tapa';
import { Toma } from '@/componentes/toma';
import { RENDERS } from '@/contenido/renders';
import { SERVICIOS, servicioDe } from '@/contenido/servicios';
import { fichaDe } from '@/lib/compartir';
import { SITIO } from '@/lib/datos';
import s from './servicio.module.css';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => SERVICIOS.map(({ slug }) => ({ slug }));

const recortar = (t: string) => (t.length <= 158 ? t : t.slice(0, 158).replace(/[\s,.:;]+\S*$/, '…'));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = servicioDe((await params).slug);
  if (!x) return {};
  const ruta = `/servicios/${x.slug}`;
  return { title: `${x.nombre} en Tigre, Buenos Aires`, description: recortar(`${x.linea} ${x.que[0]}`), ...fichaDe(ruta, x.slug, RENDERS[x.slug]) };
}

export default async function Servicio({ params }: Props) {
  const x = servicioDe((await params).slug);
  if (!x) notFound();
  const nombre = x.nombre.toLowerCase(), pedir = `/contacto?servicio=${x.slug}`;
  const datos = [
    { '@context': 'https://schema.org', '@type': 'Service', name: x.nombre, serviceType: x.nombre, description: x.que.join(' '), url: `${SITIO}/servicios/${x.slug}`, image: `${SITIO}/og/${x.slug}.jpg`, provider: { '@id': `${SITIO}/#taller` }, areaServed: { '@type': 'Country', name: 'Argentina' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Servicios', item: `${SITIO}/servicios` }, { '@type': 'ListItem', position: 2, name: x.nombre, item: `${SITIO}/servicios/${x.slug}` }] },
  ];
  return (
    <Pagina>
      <Tapa slug={x.slug} alt={RENDERS[x.slug]}>
        <h1 className="t1">{x.nombre}</h1>
        <p className="bajada">{x.linea.replace(/\.$/, '')}, en Tigre, Buenos Aires.</p>
        <Boton href={pedir}>Pedir presupuesto<span className={s.resto}> de {nombre}</span></Boton>
      </Tapa>
      <section className="claro seccion" data-tema="claro">
        <div className={`caja grilla ${s.que}`}>
          <h2 className={`t2 ${s.rotulo}`} data-aparece>Qué hacemos</h2>
          <div className={s.texto} data-aparece>{x.que.map((p, i) => <p key={p} className={i ? s.sigue : s.primero}>{p}</p>)}</div>
          <div className={s.ideal} data-aparece><h3>Ideal para</h3><ul>{x.ideal.map((y) => <li key={y}>{y}</li>)}</ul></div>
        </div>
      </section>
      {x.toma && <Toma clave={x.toma} texto={x.tomaTexto!} />}
      <section className={`claro seccion ${s.combina}`} data-tema="claro">
        <div className="caja">
          <h2 className="t2" data-aparece>Se combina con</h2>
          <ul className={s.otros}>
            {x.combina.map(servicioDe).map((y) => y && (
              <li key={y.slug} data-aparece>
                <Enlace href={`/servicios/${y.slug}`} className={s.otro}>
                  <Imagen slug={y.slug} formato="4x5" alt="" sizes="(min-width: 900px) 160px, 88px" className={s.mini} />
                  <span><b>{y.nombre}</b><small>{y.linea}</small></span><i><Flecha /></i>
                </Enlace>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="claro seccion" data-tema="claro"><div className={s.columna}><h2 className="t2" data-aparece>Preguntas frecuentes</h2><Preguntas lista={x.preguntas} /></div></section>
      <Cierre href={pedir} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos) }} />
    </Pagina>
  );
}
