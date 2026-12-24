import type { Metadata, Viewport } from 'next';
import { Archivo, Geist, Geist_Mono } from 'next/font/google';
import Script from 'next/script';
import { Ambiente } from '@/componentes/ambiente';
import { Encabezado } from '@/componentes/encabezado';
import { Flotante } from '@/componentes/flotante';
import { Pie } from '@/componentes/pie';
import { Saltar } from '@/componentes/saltar';
import { SITIO, TALLER } from '@/lib/datos';
import { DECIDIR_LUZ } from '@/lib/luz';
import { ADS, GTM } from '@/lib/medicion';
import './globals.css';

const titulo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--f-titulo', display: 'swap' });
const texto = Geist({ subsets: ['latin'], variable: '--f-texto', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--f-mono', display: 'swap', preload: false });

const descripcion = 'Piezas y estructuras de metal a medida en El Talar, Tigre: corte láser y plasma, plegado, soldadura y pintura a horno. Más de 30 años de oficio.';

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: 'Metalwailers: piezas y estructuras de metal a medida en Tigre', template: '%s | Metalwailers' },
  description: descripcion,
  applicationName: 'Metalwailers',
  formatDetection: { telephone: false, address: false, email: false },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#0e0e10', colorScheme: 'light', viewportFit: 'cover' };

// Decide antes de pintar qué va: videos (no con movimiento reducido ni con datos medidos), escenas 3D (además, si el equipo puede) y si a
// la portada todavía le falta prender la luz. Cambiarlo después haría saltar la página.
// A los ocho segundos, si el JavaScript no llegó o el navegador es viejo y no lo entiende, queda como página común en vez de a medias.
const DECIDIR = `(function(){var h=document.documentElement,n=navigator,c=n.connection||{},quieto=false,video=false,si=false;h.dataset.js='';try{var celu=matchMedia('(pointer: coarse)').matches;
quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;video=!quieto&&!c.saveData&&!/2g/.test(c.effectiveType||'');if(video&&!(celu&&n.deviceMemory&&n.deviceMemory<4)){
var g=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});si=!!g&&!!g.getExtension('EXT_color_buffer_float')||!!g&&!!g.getExtension('EXT_color_buffer_half_float');if(g){var x=g.getExtension('WEBGL_lose_context');x&&x.loseContext()}}}catch(e){}h.dataset.cine=si?'si':'no';h.dataset.video=video?'si':'no';${DECIDIR_LUZ}
setTimeout(function(){if(!window.__mw){h.removeAttribute('data-js');h.dataset.cine='no';h.dataset.luz='si'}},8000)})()`;

const negocio = {
  '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': `${SITIO}/#taller`, name: 'Metalwailers', url: SITIO, description: descripcion,
  image: `${SITIO}/og/inicio.jpg`, logo: `${SITIO}/icono-512.png`, telephone: '+54 9 11 6291-3437', email: TALLER.mail,
  address: { '@type': 'PostalAddress', streetAddress: TALLER.calle, addressLocality: TALLER.localidad, addressRegion: 'Buenos Aires', addressCountry: 'AR' },
  hasMap: TALLER.mapa, areaServed: { '@type': 'Country', name: 'Argentina' }, sameAs: [TALLER.instagram],
};

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${titulo.variable} ${texto.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: DECIDIR }} /></head>
      <body>
        <Saltar a="contenido" className="saltear">Ir al contenido</Saltar>
        <Encabezado />
        {children}
        <Pie />
        <Flotante />
        <Ambiente />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(negocio) }} />
        <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f)})(window,document,'script','dataLayer','${GTM}');
window.gtag=function(){window.dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${ADS}');`}</Script>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${ADS}`} strategy="afterInteractive" />
        <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM}`} height="0" width="0" style={{ display: 'none', visibility: 'hidden' }} title="Google Tag Manager" /></noscript>
      </body>
    </html>
  );
}
