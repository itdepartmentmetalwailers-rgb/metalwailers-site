import { Materiales } from '@/componentes/materiales';
import { Pagina } from '@/componentes/pagina';
import { Portada } from '@/componentes/portada';
import { Cierre, Dudas, Oficio, Sectores, Servicios } from '@/componentes/portada-resto';
import { Recorrido } from '@/componentes/recorrido';
import { Serie } from '@/componentes/serie';
import { fichaDe } from '@/lib/compartir';

export const metadata = fichaDe('/');

export default function Inicio() {
  return (
    <Pagina>
      <Portada />
      <Recorrido />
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
