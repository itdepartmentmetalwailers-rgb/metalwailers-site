'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TALLER, enlaceWhatsApp } from '@/lib/datos';
import { irA } from '@/lib/desplazamiento';
import { anotarPedido } from '@/lib/envio';
import { envioFormulario } from '@/lib/medicion';
import { guardar, olvidar, recordar } from '@/lib/memoria';
import { CANTIDADES, ELEGIBLES, MATERIALES, VACIO, erroresDe, mensajeDe, type Errores, type Pedido } from '@/lib/pedido';
import { Boton } from './boton';
import { Enlace } from './enlace';
import { GlifoWhatsApp, Isotipo } from './marca';
import s from './formulario.module.css';

const BORRADOR = 'mw-borrador';
const leer = (f: HTMLFormElement): Pedido => {
  const d = new FormData(f), t = (k: string) => String(d.get(k) ?? '');
  return { nombre: t('nombre'), empresa: t('empresa'), telefono: t('telefono'), servicios: d.getAll('servicios').map(String), material: t('material'), cantidad: t('cantidad'), detalle: t('detalle') };
};

function volcar(f: HTMLFormElement, p: Pedido) {
  for (const e of f.elements) {
    if (e instanceof HTMLTextAreaElement) e.value = p.detalle;
    else if (e instanceof HTMLInputElement) {
      if (e.name === 'servicios') e.checked = p.servicios.includes(e.value);
      else if (e.name === 'material' || e.name === 'cantidad') e.checked = p[e.name] === e.value;
      else if (e.name === 'nombre' || e.name === 'empresa' || e.name === 'telefono') e.value = p[e.name];
    }
  }
}

type Estado = 'escribiendo' | 'abriendo' | 'listo' | 'falta-whatsapp';

export function Formulario() {
  const form = useRef<HTMLFormElement>(null), titulo = useRef<HTMLHeadingElement>(null), id = useRef('');
  const [pedido, setPedido] = useState(VACIO), [errores, setErrores] = useState<Errores>({}), [estado, setEstado] = useState<Estado>('escribiendo'), [enlace, setEnlace] = useState('');

  useEffect(() => {
    const f = form.current; if (!f) return;
    let p = leer(f);
    try { p = { ...p, ...JSON.parse(recordar(BORRADOR) ?? '{}') }; } catch { /* borrador ilegible: se empieza de cero */ }
    const pedidoPorUrl = new URLSearchParams(location.search).get('servicio');
    if (pedidoPorUrl && ELEGIBLES.some((x) => x.slug === pedidoPorUrl) && !p.servicios.includes(pedidoPorUrl)) p = { ...p, servicios: [...p.servicios, pedidoPorUrl] };
    volcar(f, p);
    f.dispatchEvent(new Event('input', { bubbles: true }));
  }, []);
  // El formulario se pliega al enviar: sin este salto la confirmación queda arriba, fuera de la vista.
  useEffect(() => {
    if (estado !== 'listo' && estado !== 'falta-whatsapp') return;
    const t = titulo.current!;
    t.focus({ preventScroll: true });
    irA(scrollY + t.closest('[role=status]')!.getBoundingClientRect().top - 104, { yaMismo: true });
  }, [estado]);

  const cambio = () => {
    const p = leer(form.current!);
    setPedido(p);
    if (Object.keys(errores).length) { const e = erroresDe(p); setErrores((v) => Object.fromEntries(Object.entries(v).filter(([k]) => e[k as keyof Errores]))); }
    guardar(BORRADOR, JSON.stringify(p));
  };

  const enviar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (estado === 'abriendo') return;
    const f = ev.currentTarget, p = leer(f), e = erroresDe(p);
    setErrores(e);
    const primero = Object.keys(e)[0];
    if (primero) { const c = f.elements.namedItem(primero) as HTMLElement; c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    id.current = crypto.randomUUID();
    const url = enlaceWhatsApp(mensajeDe(p, id.current));
    setEnlace(url); setEstado('abriendo');
    // Tiene que abrirse en el mismo toque: después de un `await` el navegador lo toma como ventana emergente y la bloquea.
    window.open(url, '_blank', 'noopener');
    envioFormulario();
    const llego = await Promise.race([anotarPedido(id.current, p, String(new FormData(f).get('web2') ?? '')), new Promise<false>((r) => setTimeout(() => r(false), 9000))]);
    olvidar(BORRADOR);
    setEstado(llego ? 'listo' : 'falta-whatsapp');
  };

  const otro = () => { setPedido(VACIO); setErrores({}); setEstado('escribiendo'); requestAnimationFrame(() => (form.current?.elements.namedItem('nombre') as HTMLElement | null)?.focus()); };

  if (estado === 'listo' || estado === 'falta-whatsapp') {
    return (
      <div className={`oscuro ${s.listo}`} role="status">
        <Isotipo className={s.sello} />
        <h2 ref={titulo} tabIndex={-1} className="t2">{estado === 'listo' ? 'Listo, ya nos llegó tu pedido.' : 'Falta un paso: mandá el mensaje en WhatsApp.'}</h2>
        <p className="bajada">{estado === 'listo' ? 'Si tenés el plano o una foto, mandalos en el chat que se abrió.' : 'Se abrió un chat con tu pedido escrito. Tocá enviar y nos llega.'}</p>
        <div className={s.despues}>
          <a href={enlace} target="_blank" rel="noopener" className={s.abrirOtra}><GlifoWhatsApp />Abrir WhatsApp de nuevo</a>
          <button type="button" className="enlace" onClick={otro}><span>Hacer otro pedido</span></button>
        </div>
      </div>
    );
  }

  const texto = (k: 'nombre' | 'empresa' | 'telefono', rotulo: string, mas: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={s.campo} data-mal={Boolean(errores[k as keyof Errores])}>
      <label htmlFor={k}>{rotulo}</label>
      <div className={s.caja}><input id={k} name={k} aria-invalid={Boolean(errores[k as keyof Errores])} aria-describedby={errores[k as keyof Errores] ? `${k}-error` : undefined} {...mas} /></div>
      {errores[k as keyof Errores] && <p id={`${k}-error`} className={s.error}>{errores[k as keyof Errores]}</p>}
    </div>
  );
  const opciones = (nombre: 'material' | 'cantidad', rotulo: string, lista: string[]) => (
    <fieldset className={s.grupo}><legend>{rotulo}</legend><div className={s.fichas}>{lista.map((x) => <label key={x} className={s.ficha}><input type="radio" name={nombre} value={x} /><span>{x}</span></label>)}</div></fieldset>
  );

  return (
    <div className={s.dos}>
      <form ref={form} className={s.form} onSubmit={enviar} onInput={cambio} noValidate>
        <div className={s.par}>{texto('nombre', 'Nombre', { autoComplete: 'name', maxLength: 80, required: true })}{texto('empresa', 'Empresa (opcional)', { autoComplete: 'organization', maxLength: 80 })}</div>
        {texto('telefono', 'WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 40, required: true, placeholder: '11 2345-6789' })}
        <fieldset className={s.grupo}><legend>Servicios</legend><div className={s.fichas}>{ELEGIBLES.map((x) => <label key={x.slug} className={s.ficha}><input type="checkbox" name="servicios" value={x.slug} /><span>{x.nombre}</span></label>)}</div></fieldset>
        <div className={`${s.par} ${s.opciones}`}>{opciones('material', 'Material', MATERIALES)}{opciones('cantidad', 'Cantidad', CANTIDADES)}</div>
        <div className={s.campo} data-mal={Boolean(errores.detalle)}>
          <label htmlFor="detalle">¿Qué necesitás?</label>
          <div className={s.caja}><textarea id="detalle" name="detalle" rows={5} maxLength={1500} required aria-invalid={Boolean(errores.detalle)} aria-describedby={errores.detalle ? 'detalle-error detalle-ayuda' : 'detalle-ayuda'} /></div>
          {errores.detalle && <p id="detalle-error" className={s.error}>{errores.detalle}</p>}
          <p id="detalle-ayuda" className={s.ayuda}>El plano o la foto los mandás en el mismo chat.</p>
        </div>
        <div className={s.trampa} aria-hidden="true"><label>No completar<input name="web2" tabIndex={-1} autoComplete="off" /></label></div>
        <div className={s.enviar}>
          <Boton type="submit" ancho disabled={estado === 'abriendo'} icono={<GlifoWhatsApp className={s.wa} />}>{estado === 'abriendo' ? 'Abriendo WhatsApp' : 'Enviar por WhatsApp'}</Boton>
          <p className={s.legal}>Usamos tus datos sólo para responderte. <Enlace href="/privacidad">Privacidad</Enlace></p>
        </div>
      </form>
      <aside className={s.chat} aria-label="Vista previa del mensaje">
        <p className={s.con}><Isotipo /><span><b>Metalwailers</b><small>{TALLER.telefonoVisible}</small></span></p>
        <div className={s.charla}><p className={s.burbuja} data-vacio={!pedido.detalle.trim()}>{mensajeDe(pedido)}<i aria-hidden="true"><svg viewBox="0 0 18 11" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 6l3.4 3.6L11 1.5M8 8.6l1 1L15.8 1.5" /></svg></i></p></div>
      </aside>
    </div>
  );
}
