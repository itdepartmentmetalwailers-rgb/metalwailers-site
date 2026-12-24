import type { Metadata } from 'next';
import { Pagina } from '@/componentes/pagina';
import { TALLER } from '@/lib/datos';
import { fichaDe } from '@/lib/compartir';
import s from './privacidad.module.css';

export const metadata: Metadata = { title: 'Privacidad', description: 'Qué datos guarda Metalwailers, para qué los usa y cómo pedir que los borremos.', ...fichaDe('/privacidad') };

export default function Privacidad() {
  const mail = <a href={`mailto:${TALLER.mail}`}>{TALLER.mail}</a>;
  return (
    <Pagina>
      <section className={`claro seccion ${s.privacidad}`} data-tema="claro">
        <article className={s.hoja}>
          <h1 className="t2">Privacidad</h1>
          <p className="bajada">Qué datos guardamos cuando nos pedís un presupuesto y qué hacemos con ellos.</p>
          <h2>Quién los guarda</h2>
          <p>Metalwailers, taller metalúrgico de {TALLER.calle}, {TALLER.localidad}, {TALLER.partido}, provincia de Buenos Aires. Escribinos a {mail}.</p>
          <h2>Qué guardamos</h2>
          <p>Lo que escribís en el formulario: tu nombre, tu empresa si la pusiste, tu número de WhatsApp y el detalle del pedido. También los mensajes que nos mandás por WhatsApp sobre ese trabajo.</p>
          <h2>Para qué</h2>
          <p>Para responderte, armar el presupuesto y hacer el seguimiento del trabajo. No vendemos tus datos ni los usamos para mandarte publicidad.</p>
          <h2>Medición de la página</h2>
          <p>Usamos herramientas de Google para contar las visitas y saber qué anuncio las trajo. Google puede guardar cookies en tu navegador. Las podés borrar o bloquear desde su configuración, y la página funciona igual. Si nos mandás el formulario, Google también puede recibir tu nombre y tu teléfono convertidos en un código, para saber si el contacto vino de un anuncio.</p>
          <p>Mientras escribís el formulario, tu navegador guarda una copia para que no la pierdas. Se borra al cerrar la pestaña. Si justo no hay conexión, el pedido queda en tu navegador hasta dos días y se manda solo cuando volvés a entrar.</p>
          <h2>Tus derechos</h2>
          <p>Podés pedirnos ver, corregir o borrar tus datos en cualquier momento, sin costo. Escribinos a {mail} y lo hacemos.</p>
          <p>Te amparan los artículos 14 y 16 de la Ley 25.326 de Protección de Datos Personales. La Agencia de Acceso a la Información Pública, órgano de control de esa ley, recibe las denuncias y los reclamos de quienes sientan afectados sus derechos.</p>
          <p className={s.fecha}>Actualizado en diciembre de 2026.</p>
        </article>
      </section>
    </Pagina>
  );
}
