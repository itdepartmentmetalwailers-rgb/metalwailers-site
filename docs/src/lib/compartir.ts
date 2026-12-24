import type { Metadata } from 'next';

const LOGO = 'El logo de Metalwailers calado en una chapa de acero, con luz detrás';

// Next no mezcla el `openGraph` del layout con el de la página, lo reemplaza entero: por eso cada una lo arma completo acá.
export const fichaDe = (ruta: string, imagen = 'inicio', alt = LOGO): Pick<Metadata, 'alternates' | 'openGraph'> => ({
  alternates: { canonical: ruta },
  openGraph: { type: 'website', locale: 'es_AR', siteName: 'Metalwailers', url: ruta, images: [{ url: `/og/${imagen}.jpg`, width: 1200, height: 630, alt }] },
});
