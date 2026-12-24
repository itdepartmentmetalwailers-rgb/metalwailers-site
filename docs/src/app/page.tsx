import { Materiales } from '@/componentes/materiales';
import { Pagina } from '@/componentes/pagina';
import { Pelicula, Portada } from '@/componentes/pelicula';
import { Cierre, Dudas, Oficio, Sectores, Servicios } from '@/componentes/portada-resto';
import { Serie } from '@/componentes/serie';
import { fichaDe } from '@/lib/compartir';

export const metadata = fichaDe('/');

const PRIMER_CUADRO = [
  { href: '/cine/inicio-vertical.avif', media: '(prefers-reduced-motion: no-preference) and (max-aspect-ratio: 1/1)' },
  { href: '/cine/inicio-apaisada.avif', media: '(prefers-reduced-motion: no-preference) and (min-aspect-ratio: 1/1)' },
  { href: '/cine/portada-vertical.avif', media: '(prefers-reduced-motion: reduce) and (max-aspect-ratio: 1/1)' },
  { href: '/cine/portada-apaisada.avif', media: '(prefers-reduced-motion: reduce) and (min-aspect-ratio: 1/1)' },
];

export default function Inicio() {
  return (
    <Pagina>
      {PRIMER_CUADRO.map((x) => <link key={x.href} rel="preload" as="image" type="image/avif" fetchPriority="high" href={x.href} media={x.media} />)}
      <Pelicula portada={<Portada />} />
      <Servicios />
      <Serie />
      <Materiales />
      <Sectores />
      <Oficio />
      <Dudas />
      <Cierre />
    </Pagina>
  );
}
