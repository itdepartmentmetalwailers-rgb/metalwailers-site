// La luz del logo prende una vez por visita. `data-luz` en <html>: "no" (falta prender), "prende" (prendiendo), "si" (plena).
// Van como scripts en línea para no esperar a React: en un teléfono lento la portada quedaría apagada varios segundos.
export const DECIDIR_LUZ = `try{h.dataset.luz=quieto||sessionStorage.getItem('mw-luz')?'si':'no'}catch(e){h.dataset.luz='si'}
if(h.dataset.luz==='no'&&location.pathname==='/'){var l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/avif';l.href='/cine/apagada-'+(matchMedia('(min-width: 900px)').matches?'apaisada':'vertical')+'.avif';document.head.appendChild(l)}`;
export const PRENDER = `(function(){var h=document.documentElement,i=document.querySelector('[data-plena] img');function ya(){if(h.dataset.luz==='no')h.dataset.luz='prende'}if(i&&i.decode)i.decode().then(ya,ya);else ya()})()`;
