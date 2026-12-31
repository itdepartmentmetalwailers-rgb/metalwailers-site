'use client';

import { useEffect, useRef, useState } from 'react';
import { conectarConMeta } from '@/app/(panel)/whatsapp/acciones';
import { usePanel } from '@/components/panel/vivo';
import { Boton } from '@/components/ui/boton';
import { GRAPH_VERSION, META_APP_ID, META_CONFIG_ID } from '@/lib/meta/app';

type Respuesta = { authResponse?: { code?: string } | null };
type Facebook = {
  init: (o: Record<string, unknown>) => void;
  login: (alVolver: (r: Respuesta) => void, o: Record<string, unknown>) => void;
};
declare global {
  interface Window {
    FB?: Facebook;
    fbAsyncInit?: () => void;
  }
}

const ESPERA_EVENTO_MS = 300;
const VUELTAS_EVENTO = 20;
const ID_SDK = 'sdk-de-meta';

const PASOS = [
  'Hacelo en una computadora, con el celular de Fogoneros a mano',
  'En la ventana de Meta elegí la empresa de Fogoneros y después “Ingresar un nuevo número de teléfono”',
  'Escribí el 11 7107-0390',
  'Va a aparecer un código: escanealo desde el WhatsApp Business del celular',
];

function esDeFacebook(origen: string): boolean {
  try {
    const { hostname, protocol } = new URL(origen);
    return protocol === 'https:' && (hostname === 'facebook.com' || hostname.endsWith('.facebook.com'));
  } catch {
    return false;
  }
}

export function ConectarMeta({ conQr }: { conQr: boolean }) {
  const { parcharConfig } = usePanel();
  const [sdk, setSdk] = useState<'cargando' | 'listo' | 'falla'>('cargando');
  const [fase, setFase] = useState<'quieto' | 'en-meta' | 'terminando'>('quieto');
  const [error, setError] = useState<string>();
  const evento = useRef<{ waba: string | null; corte: string | null }>({ waba: null, corte: null });

  useEffect(() => {
    const listo = () => {
      window.FB?.init({ appId: META_APP_ID, xfbml: false, version: GRAPH_VERSION });
      setSdk('listo');
    };
    window.fbAsyncInit = listo;
    if (window.FB) {
      const espera = setTimeout(listo, 0);
      return () => clearTimeout(espera);
    }
    document.getElementById(ID_SDK)?.remove();
    const script = document.createElement('script');
    script.id = ID_SDK;
    script.src = 'https://connect.facebook.net/es_LA/sdk.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onerror = () => setSdk('falla');
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    function recibir(e: MessageEvent) {
      if (!esDeFacebook(e.origin)) return;
      try {
        const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (d?.type !== 'WA_EMBEDDED_SIGNUP') return;
        if (String(d.event ?? '').startsWith('FINISH')) evento.current = { waba: String(d.data?.waba_id ?? '') || null, corte: null };
        else if (d.data?.error_message) evento.current = { waba: null, corte: String(d.data.error_message).slice(0, 200) };
      } catch {
        // Facebook manda por el mismo canal mensajes suyos que no son JSON.
      }
    }
    window.addEventListener('message', recibir);
    return () => window.removeEventListener('message', recibir);
  }, []);

  async function terminar(code: string) {
    setFase('terminando');
    // El aviso con la cuenta puede llegar después que el code, y el code vence a los 30 segundos.
    for (let i = 0; i < VUELTAS_EVENTO && !evento.current.waba; i++) await new Promise((r) => setTimeout(r, ESPERA_EVENTO_MS));
    const r = await conectarConMeta({ code, waba: evento.current.waba }).catch(() => ({ ok: false as const, error: 'Se cortó la conexión. Probá de nuevo.' }));
    setFase('quieto');
    if (r.ok) parcharConfig({ wa_via: 'meta', wa_estado: 'conectado', wa_numero: r.numero });
    else setError(r.error);
  }

  // Sin nada esperando antes de FB.login: si no sale directo del clic, el navegador bloquea la ventana.
  function abrir() {
    if (!window.FB) return;
    evento.current = { waba: null, corte: null };
    setError(undefined);
    setFase('en-meta');
    window.FB.login(
      (r) => {
        const code = r?.authResponse?.code;
        if (code) return void terminar(code);
        setFase('quieto');
        setError(evento.current.corte ? `Meta avisó: ${evento.current.corte}` : 'La ventana se cerró antes de terminar. Tocá Conectar para seguir.');
      },
      {
        config_id: META_CONFIG_ID,
        response_type: 'code',
        override_default_response_type: true,
        auth_type: 'rerequest',
        extras: { setup: {}, version: 'v5' },
      },
    );
  }

  const texto =
    fase === 'terminando' ? 'Terminando de conectar…' : fase === 'en-meta' ? 'Seguí en la ventana de Meta…' : sdk === 'cargando' ? 'Preparando…' : 'Conectar con Meta';

  return (
    <section className="placa rounded-2xl p-5">
      <h2 className="text-3xl font-bold">{conQr ? 'Pasate a la conexión oficial' : 'Conectá el WhatsApp'}</h2>
      <p className="mt-2 text-tinta-2">Es la conexión de Meta. El número sigue andando igual en el celular y el bot contesta por el mismo chat.</p>
      <ul className="mt-5 flex flex-col">
        {PASOS.map((paso, i) => (
          <li key={paso} className="relative flex gap-3.5 pb-4 last:pb-0">
            <span aria-hidden="true" className="mt-2 size-2.5 shrink-0 rounded-full bg-brasa" />
            {i < PASOS.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[4.5px] top-5 w-px bg-linea" />}
            <span>{paso}</span>
          </li>
        ))}
      </ul>
      {(error || sdk === 'falla') && (
        <p role="alert" className="mt-5 rounded-xl border border-peligro/40 bg-peligro-fondo px-3.5 py-2.5">
          {sdk === 'falla' ? 'No cargó la ventana de Meta. Desactivá el bloqueador de anuncios y volvé a abrir esta página.' : error}
        </p>
      )}
      <Boton grande className="mt-5 w-full" onClick={abrir} disabled={sdk !== 'listo' || fase !== 'quieto'} aria-live="polite">
        {texto}
      </Boton>
    </section>
  );
}
