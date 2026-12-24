import type { Cine } from '@/cine/cine';
import { escena, hayEscena, type Huesped } from '@/cine/escena';
import { CLAVES_RECORRIDO, PASOS, puntoEn } from '@/cine/recorrido';
import { sonido } from '@/cine/sonido';
import { PINTURA, PROCESOS } from '@/contenido/recorrido';
import { COLORES } from '@/lib/datos';
import { Pantalla } from '@/lib/pantalla';
import { pintura } from '@/lib/pintura';
import { Rollos, conVideo, foto } from '@/lib/rollos';
import type { Avisos, Motor } from './recorrido-galeria';

// Compu y tableta: un escenario al lado de la lista. En compu es la escena en vivo; mientras carga, o si el equipo no da, van los videos,
// que son la misma toma con la misma cámara: por eso el pasaje de uno a otro no se nota.
export function escenario(lugar: HTMLElement, { alCambiar, alTrabarse }: Avisos): Motor {
  const pantalla = new Pantalla(lugar), rollos = new Rollos('16x10'), lona = document.createElement('div');
  // `segundo`: por dónde va el proceso activo; -1 si todavía no se vio nada de él.
  let activo = 0, segundo = -1, aLaVista = 0, adentro = false, turno = 0, marcha = 0, apuro = 0, vivo: Cine | null = null;
  const clave = () => PROCESOS[activo].clave, sonarVideo = () => { if (conVideo()) sonido.conectar(rollos); };
  const empezar = () => { segundo = -1; if (vivo) correrVivo(); else void correrVideo(); };

  const seguirVivo = () => {
    const c = vivo!, paso = clave(), desde = Math.max(0, segundo); let t0 = 0;
    cancelAnimationFrame(marcha);
    const cuadro = (t: number) => { t0 ||= t; segundo = desde + (t - t0) / 1000; c.irA(puntoEn(paso, segundo)); c.despertar(); if (segundo < PASOS[paso].dura) marcha = requestAnimationFrame(cuadro); };
    marcha = requestAnimationFrame(cuadro);
  };
  const correrVivo = () => {
    const c = vivo!;
    turno++; pantalla.tapar(lona); c.irYa(PASOS[clave()].desde); c.dibujar(0); pantalla.abrir(); aLaVista = activo; seguirVivo();
  };
  const correrVideo = async () => {
    const mio = ++turno, i = activo, hex = pintura.color(), v = conVideo() && !(i === PINTURA && hex !== COLORES[0].hex) ? rollos.pedir(i)! : null;
    // Si el video todavía no llegó, primero la foto: la pestaña que se toca tiene que responder ya.
    if (!v || (v.readyState < 3 && aLaVista !== i)) {
      const im = await foto(i, '16x10', hex);
      if (mio !== turno) return;
      pantalla.tapar(im); pantalla.abrir(conVideo() ? 'abre' : 'fija'); aLaVista = i;
      if (!v) { segundo = PASOS[clave()].dura; return; }
      await new Promise((si) => { setTimeout(si, 520); });
      if (mio !== turno) return;
    }
    pantalla.tapar(v);
    const va = await rollos.rodar(i);
    if (mio !== turno) return;
    if (va) { pantalla.abrir(); aLaVista = i; segundo = 0; }
    if (va !== null) alTrabarse(!va);
    rollos.pedir(i + 1); rollos.soltarMenos([i - 1, i, i + 1]);
  };

  const huesped: Huesped = {
    caja: () => { if (segundo >= 0) segundo = Math.max(segundo, rollos.segundo(activo)); pantalla.tapar(lona); return lona; },
    entra(c) {
      const nuevo = segundo < 0;
      vivo = c; turno++; rollos.frenar(); clearTimeout(apuro); alTrabarse(false);
      c.claves = CLAVES_RECORRIDO; c.ventana = undefined; c.orbita = [8, 5]; c.prendida = 1; c.titileo = 1; c.grano = 1; c.alCuadro = sonido.seguir; c.pintar(pintura.color());
      pantalla.revelar = () => c.dibujar(0); sonido.conectar(c);
      c.irYa(puntoEn(clave(), Math.max(0, segundo))); c.dibujar(0); pantalla.abrir(nuevo ? 'abre' : 'fija'); aLaVista = activo;
      if (segundo < PASOS[clave()].dura) seguirVivo();
    },
    sale() { cancelAnimationFrame(marcha); pantalla.descansar(); pantalla.revelar = undefined; vivo = null; sonido.conectar(null); },
    rota() { cancelAnimationFrame(marcha); pantalla.revelar = undefined; pantalla.descansar(); vivo = null; if (!adentro) return; sonarVideo(); if (segundo < PASOS[clave()].dura) empezar(); },
  };

  const mirar = new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.4 && !adentro) {
      adentro = true;
      if (hayEscena()) escena.pedir(huesped);
      if (vivo) return;
      sonarVideo();
      if (segundo >= 0) rollos.retomar(activo);
      // La escena en vivo suele estar por llegar: se la espera un momento antes de poner el video.
      else if (hayEscena()) apuro = window.setTimeout(() => { if (!vivo && segundo < 0) void correrVideo(); }, 1400);
      else void correrVideo();
    } else if (e.intersectionRatio < 0.12 && adentro) {
      adentro = false; clearTimeout(apuro); escena.devolver(huesped); rollos.frenar(); sonido.conectar(null);
    }
  }, { threshold: [0, 0.12, 0.4] });
  const cerca = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cerca.disconnect(); if (hayEscena()) escena.preparar(); else if (conVideo()) rollos.pedir(0); } }, { rootMargin: '10% 0px' });
  mirar.observe(lugar); cerca.observe(lugar);

  const mover = (e: PointerEvent) => { if (!vivo || e.pointerType !== 'mouse') return; const r = lugar.getBoundingClientRect(); vivo.mirar(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); vivo.despertar(); };
  const irse = () => { vivo?.mirar(0, 0); vivo?.despertar(); };
  lugar.addEventListener('pointermove', mover, { passive: true }); lugar.addEventListener('pointerleave', irse);

  return {
    ir(i) { sonido.retomar(); activo = i; alCambiar(i); empezar(); },
    pintar(hex) {
      if (vivo) { vivo.pintar(hex); vivo.despertar(); return; }
      const mio = ++turno;
      void foto(PINTURA, '16x10', hex).then((im) => { if (mio !== turno || activo !== PINTURA) return; rollos.frenar(); pantalla.tapar(im); pantalla.abrir('cambia'); aLaVista = PINTURA; segundo = PASOS.pintura.dura; });
    },
    soltar() {
      turno++; cancelAnimationFrame(marcha); clearTimeout(apuro); mirar.disconnect(); cerca.disconnect(); lugar.removeEventListener('pointermove', mover); lugar.removeEventListener('pointerleave', irse);
      sonido.conectar(null); escena.irse(huesped); rollos.soltar(); pantalla.soltar();
    },
  };
}
