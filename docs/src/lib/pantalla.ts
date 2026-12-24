type Dibujable = HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;

// La pantalla de un proceso: abajo queda lo que se estaba viendo y arriba entra lo nuevo detrás de un filo en diagonal, el corte de la casa.
// El filo es una ventana inclinada que se corre mientras su contenido se corre al revés: sólo `transform`, así no repinta nada.
// Los estilos están en `recorrido.module.css`.
export class Pantalla {
  private foto = document.createElement('canvas'); private velo = document.createElement('div'); private contra = document.createElement('div');
  private vista: HTMLElement | null = null;
  // La placa borra el lienzo 3D después de mostrarlo: para sacarle una foto hay que volver a dibujarlo en ese mismo momento.
  revelar?: () => void;

  constructor(private caja: HTMLElement) {
    this.foto.dataset.foto = ''; this.velo.dataset.velo = ''; this.contra.dataset.contra = '';
    this.velo.addEventListener('transitionend', (e) => { if (e.target === this.velo && this.velo.dataset.velo !== '') this.velo.dataset.velo = 'fija'; });
    this.velo.append(this.contra); caja.append(this.foto, this.velo);
  }

  private congelar() {
    const v = (this.vista instanceof HTMLDivElement ? this.vista.querySelector('canvas') : this.vista) as Dibujable | null, { clientWidth: w, clientHeight: h } = this.caja;
    if (!v || !w || !this.velo.dataset.velo) return;
    if (v instanceof HTMLCanvasElement) this.revelar?.();
    const [vw, vh] = v instanceof HTMLVideoElement ? [v.videoWidth, v.videoHeight] : v instanceof HTMLImageElement ? [v.naturalWidth, v.naturalHeight] : [v.width, v.height], dpr = Math.min(devicePixelRatio || 1, 2);
    if (!vw) return;
    const W = (this.foto.width = Math.round(w * dpr)), H = (this.foto.height = Math.round(h * dpr)), k = Math.max(W / vw, H / vh);
    this.foto.getContext('2d')?.drawImage(v, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k);
    this.foto.dataset.foto = 'va';
  }

  // Lo nuevo espera tapado, con lo anterior a la vista, hasta que `abrir` corre el filo.
  tapar(vista: HTMLElement) {
    this.congelar();
    this.velo.dataset.velo = '';
    if (this.vista !== vista || vista.parentElement !== this.contra) this.contra.replaceChildren(vista);
    this.vista = vista;
  }
  abrir(como: 'abre' | 'cambia' | 'fija' = 'abre') { void this.velo.offsetWidth; this.velo.dataset.velo = como; }
  // Deja una foto y suelta lo que tenía: seis videos abiertos a la vez son demasiado para un teléfono.
  descansar() { this.congelar(); this.velo.dataset.velo = ''; this.contra.replaceChildren(); this.vista = null; }
  soltar() { this.foto.remove(); this.velo.remove(); }
}
