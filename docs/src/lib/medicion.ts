declare global {
  interface Window { __mw?: boolean; dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void }
}

export const GTM = 'GTM-MJP9DZHK';
export const ADS = 'AW-18649461502';

// Los nombres de los eventos y de sus campos son los que lee el contenedor GTM-MJP9DZHK: con otros, Analytics los recibe vacíos.
// Los cambios de página no se avisan: Analytics ya los cuenta mirando el historial y saldrían dobles.
const empujar = (e: Record<string, unknown>) => { (window.dataLayer ??= []).push({ ...e, route: location.pathname }); };
const contactoDeAds = () => window.gtag?.('event', 'conversion', { send_to: `${ADS}/NPmQCLr26dEdEP7l4LxF` });

export function tocoWhatsApp(lugar: string) {
  empujar({ event: 'whatsapp_click', location: lugar });
  empujar({ event: 'generate_lead', form_id: 'whatsapp', service: location.pathname });
  contactoDeAds();
}

export function envioFormulario(servicios: string[]) {
  empujar({ event: 'conversion', conversion_send_to: 'AW-17585177806/HI5BCJvxwZ4bEM6JosFB', value: 1.0, currency: 'ARS' });
  // En Analytics `social_click` está marcado como conversión: no usarlo para nada más que un formulario enviado.
  empujar({ event: 'social_click', social_network: 'form', social_action: 'submit', social_target: 'contactanos', value: 1, network: 'form', placement: 'contactanos', url: location.href });
  empujar({ event: 'generate_lead', form_id: 'presupuesto', service: servicios.join(',') || 'sin elegir' });
  contactoDeAds();
}

export const tocoMenu = (etiqueta: string, lugar: string, destino: string) => empujar({ event: 'nav_click', label: etiqueta, location: lugar, element: lugar, element_text: etiqueta, to_route: destino });
