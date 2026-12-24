declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void }
}

export const GTM = 'GTM-MJP9DZHK';
export const ADS = 'AW-18649461502';

// Los nombres de los eventos son los que ya escucha el contenedor GTM-MJP9DZHK: si cambian, se pierden las conversiones de los anuncios.
const empujar = (e: Record<string, unknown>) => { (window.dataLayer ??= []).push(e); };
const contactoDeAds = () => window.gtag?.('event', 'conversion', { send_to: `${ADS}/NPmQCLr26dEdEP7l4LxF` });

export function tocoWhatsApp(lugar: string) {
  empujar({ event: 'whatsapp_click', location: lugar });
  empujar({ event: 'generate_lead', form_id: 'whatsapp', service: location.pathname });
  contactoDeAds();
}

export function envioFormulario() {
  empujar({ event: 'conversion', conversion_send_to: 'AW-17585177806/HI5BCJvxwZ4bEM6JosFB', value: 1.0, currency: 'ARS' });
  empujar({ event: 'social_click', social_network: 'form', social_action: 'submit', social_target: 'contactanos', value: 1 });
  contactoDeAds();
}

export const tocoMenu = (etiqueta: string, lugar: string) => empujar({ event: 'nav_click', label: etiqueta, location: lugar });
export const vioPagina = (ruta: string, titulo: string) => empujar({ event: 'virtual_page_view', page_path: ruta, page_title: titulo });
