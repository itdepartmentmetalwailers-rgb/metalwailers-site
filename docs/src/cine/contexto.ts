import type { WebGLRenderer } from 'three';

// El navegador mantiene vivas unas pocas escenas 3D por pestaña y `dispose()` no devuelve el lugar: yendo de servicio en
// servicio se llega al tope y apaga la primera. Sólo si el lienzo salió de la página: un contexto soltado no vuelve.
export const soltarContexto = (r: WebGLRenderer) => { setTimeout(() => { if (!r.domElement.isConnected && !r.getContext().isContextLost()) r.forceContextLoss(); }); };
