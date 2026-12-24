# Metalwailers: página web

La página de www.metalwailers.com está en `docs/` (Next.js). Vercel publica esa carpeta sola con cada push a `main`.

## Trabajar en local

```bash
cd docs
npm install
npm run dev      # http://localhost:3310
npm run lint && npm run tipos && npm run test
npm run build
```

No lleva variables de entorno.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Textos de los servicios y preguntas | `docs/src/contenido/` |
| Teléfono, dirección, mail, colores, rubros | `docs/src/lib/datos.ts` |
| Escenas y piezas 3D (Three.js) | `docs/src/cine/` |
| Portada y recorrido de los procesos | `docs/src/componentes/portada.tsx`, `docs/src/componentes/recorrido.tsx`: en compu, la escena 3D en vivo; en el celular, videos e imágenes de esa misma escena |
| Formulario: validación, mensaje de WhatsApp y envío al panel | `docs/src/lib/pedido.ts`, `docs/src/lib/envio.ts` |
| Etiquetas y conversiones de Google | `docs/src/lib/medicion.ts` |
| Imágenes de los procesos | `renders/` las genera con Blender, `docs/scripts/variantes.mjs` las pasa a los tamaños de la web |
| Videos e imágenes de la portada, el recorrido y el cierre | `docs/scripts/filmar.mjs` los filma con el motor 3D y `docs/scripts/entregar.mjs` los pasa a los formatos de la web. Si cambia la escena o la cámara, hay que correr los dos |
| Imagen al compartir el inicio | `docs/scripts/og.mjs`, con `npm run dev` andando |
| Íconos | `docs/scripts/iconos.mjs` |

## Lo que no hay que romper

- `docs/public/flutter_service_worker.js` no es de esta página: desinstala el que dejó la versión vieja en los navegadores de quienes ya la habían visitado. Si se borra, esas personas siguen viendo la página anterior.
- `docs/public/google51384cbe44727ab8.html` y `docs/public/BingSiteAuth.xml` son la verificación del dominio en Google y en Bing.
- Las rutas `/`, `/servicios`, `/contacto` y `/sobre-nosotros` son las que tienen los anuncios y Google.
- El formulario abre WhatsApp con el mensaje armado y además anota la consulta en el panel (`crm.metalwailers.com/api/consultas`). El código `Pedido web XXXXXXXX` del mensaje es lo que une las dos cosas: si cambia de formato acá, cambia en el panel.
- A Analytics llega sólo lo que escucha el contenedor de Google (`GTM-MJP9DZHK`), con esos nombres de campo. Los que usa esta página: `nav_click` (`element`, `element_text`, `to_route`), `social_click` (`network`, `placement`, `url`) y `generate_lead` (`form_id`, `service`), todos con `route`. `social_click` está marcado como conversión: se manda sólo cuando alguien termina el formulario. Los cambios de página los cuenta Analytics solo.
- El pedido se guarda en el equipo de la persona hasta que el panel lo recibe (`docs/src/lib/envio.ts`): si no hay conexión, sale solo al volver. Si se cambia ahí cuánto queda guardado, cambia también lo que dice `docs/src/app/privacidad`.
- Nada de fotos ni datos inventados del taller: espesores, máquinas, clientes y certificaciones se suman cuando los pasa el taller.

## El resto de la raíz

`lib/`, `android/`, `web/` y `pubspec.yaml` son la versión anterior, hecha en Flutter. Quedan de archivo: la página ya no sale de ahí, y copiar un `flutter build web` a `docs/` pisa la nueva.
