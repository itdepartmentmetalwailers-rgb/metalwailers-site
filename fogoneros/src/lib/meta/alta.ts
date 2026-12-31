import 'server-only';
import { graph, MetaError } from './api';
import { META_APP_ID, NUMERO_FOGONEROS } from './app';
import { apagarConexion, conexionMeta, guardarConexion, mostrarConectado } from './conexion';

type Numero = { id: string; display_phone_number?: string; is_on_biz_app?: boolean };
export type Alta = { ok: true; numero: string } | { ok: false; error: string };

const INTENTOS_NUMERO = 4;
const PAUSA_NUMERO_MS = 2000;
const VENCIO = 'Meta no terminó la conexión. Tocá Conectar y hacelo de nuevo.';

function detalle(error: unknown) {
  // Nunca el mensaje entero: puede traer la dirección del pedido, con el token adentro.
  return error instanceof MetaError ? { codigo: error.codigo, status: error.status } : { nombre: error instanceof Error ? error.name : 'desconocido' };
}

export function esElDeFogoneros(numero: string | undefined): boolean {
  const d = (numero ?? '').replace(/\D/g, '');
  return d.startsWith('54') && d.slice(-10) === NUMERO_FOGONEROS.slice(-10);
}

async function cuentasDelToken(token: string, secreto: string): Promise<string[]> {
  const r = await graph<{ data?: { granular_scopes?: { scope: string; target_ids?: string[] }[] } }>(
    `debug_token?input_token=${encodeURIComponent(token)}`,
    `${META_APP_ID}|${secreto}`,
  );
  const ids = (r.data?.granular_scopes ?? []).filter((g) => g.scope === 'whatsapp_business_management').flatMap((g) => g.target_ids ?? []);
  return [...new Set(ids)].filter((id) => /^\d+$/.test(id));
}

// Recién conectado, el número puede tardar unos segundos en aparecer en la cuenta.
async function buscarNumero(cuentas: string[], token: string): Promise<{ wabaId: string; numero: Numero | null; otros: number }> {
  let otros = 0;
  for (let i = 0; i < INTENTOS_NUMERO; i++) {
    if (i > 0) await new Promise((listo) => setTimeout(listo, PAUSA_NUMERO_MS));
    otros = 0;
    for (const wabaId of cuentas) {
      const r = await graph<{ data?: Numero[] }>(`${wabaId}/phone_numbers?fields=id,display_phone_number,is_on_biz_app`, token).catch((error) => {
        console.error('[meta] no pude leer los números', detalle(error));
        return { data: [] as Numero[] };
      });
      const numero = r.data?.find((n) => esElDeFogoneros(n.display_phone_number));
      if (numero) return { wabaId, numero, otros };
      otros += r.data?.length ?? 0;
    }
  }
  return { wabaId: '', numero: null, otros };
}

export async function conectarNumero(code: string, wabaDelEvento: string | null): Promise<Alta> {
  const secreto = process.env.META_WA_APP_SECRET?.trim();
  if (!secreto) return { ok: false, error: 'La conexión con Meta todavía no está lista. Avisale a Manuel.' };

  // El code vence a los 30 segundos: va primero.
  let token: string;
  let cuentas: string[];
  try {
    const r = await graph<{ access_token: string }>('oauth/access_token', null, {
      method: 'POST',
      form: new URLSearchParams({ client_id: META_APP_ID, client_secret: secreto, code }),
    });
    token = r.access_token;
    cuentas = await cuentasDelToken(token, secreto);
  } catch (error) {
    console.error('[meta] falló el registro', detalle(error));
    return { ok: false, error: VENCIO };
  }
  if (wabaDelEvento && cuentas.includes(wabaDelEvento)) cuentas = [wabaDelEvento, ...cuentas.filter((c) => c !== wabaDelEvento)];
  if (cuentas.length === 0) return { ok: false, error: VENCIO };

  const { wabaId, numero, otros } = await buscarNumero(cuentas, token);
  if (!numero) {
    return { ok: false, error: otros > 0 ? 'Conectaste otro número. Tiene que ser el 11 7107-0390.' : VENCIO };
  }
  // El que figura sólo en la nube de Meta dejó de andar en el celular: no es la conexión que queremos.
  if (numero.is_on_biz_app === false) return { ok: false, error: 'El número no quedó unido al WhatsApp Business del celular. Hacelo de nuevo escaneando el código.' };

  try {
    // Primero queda activa y después se suscribe: así no se pierde un mensaje que entre en el medio.
    await guardarConexion({ wabaId, phoneNumberId: numero.id, token });
    await graph(`${wabaId}/subscribed_apps`, token, { method: 'POST' });
    await mostrarConectado(NUMERO_FOGONEROS);
  } catch (error) {
    console.error('[meta] no pude dejar la conexión andando', detalle(error));
    await apagarConexion('alta incompleta', 'desconectado').catch(() => false);
    return { ok: false, error: 'No pudimos terminar la conexión. Tocá Conectar y hacelo de nuevo.' };
  }

  // Meta deja pedirlo una sola vez y en las primeras 24 h; el bot anda igual si falla.
  for (const sync_type of ['smb_app_state_sync', 'history']) {
    await graph(`${numero.id}/smb_app_data`, token, { method: 'POST', json: { messaging_product: 'whatsapp', sync_type } }).catch((error) =>
      console.error('[meta] no se pudo sincronizar', { sync_type, ...detalle(error) }),
    );
  }
  return { ok: true, numero: `+${NUMERO_FOGONEROS}` };
}

export async function desconectarNumero(): Promise<boolean> {
  const c = await conexionMeta();
  if (!c) return false;
  await graph(`${c.wabaId}/subscribed_apps`, c.token, { method: 'DELETE' }).catch((error) => console.error('[meta] no pude soltar la cuenta', detalle(error)));
  return apagarConexion('desvinculado desde el panel', 'sin_vincular');
}
