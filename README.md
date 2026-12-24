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
| Películas y piezas 3D (Three.js) | `docs/src/cine/` |
| Formulario: validación, mensaje de WhatsApp y envío al panel | `docs/src/lib/pedido.ts`, `docs/src/lib/envio.ts` |
| Etiquetas y conversiones de Google | `docs/src/lib/medicion.ts` |
| Imágenes de los procesos | `renders/` las genera con Blender, `docs/scripts/variantes.mjs` las pasa a los tamaños de la web |
| Pósters de la película | `docs/scripts/capturas.mjs`, con `npm run dev` andando |
| Íconos | `docs/scripts/iconos.mjs` |

## Lo que no hay que romper

- `docs/public/flutter_service_worker.js` no es de esta página: desinstala el que dejó la versión vieja en los navegadores de quienes ya la habían visitado. Si se borra, esas personas siguen viendo la página anterior.
- `docs/public/google51384cbe44727ab8.html` y `docs/public/BingSiteAuth.xml` son la verificación del dominio en Google y en Bing.
- Las rutas `/`, `/servicios`, `/contacto` y `/sobre-nosotros` son las que tienen los anuncios y Google.
- El formulario abre WhatsApp con el mensaje armado y además anota la consulta en el panel (`crm.metalwailers.com/api/consultas`). El código `Pedido web XXXXXXXX` del mensaje es lo que une las dos cosas: si cambia de formato acá, cambia en el panel.
- Nada de fotos ni datos inventados del taller: espesores, máquinas, clientes y certificaciones se suman cuando los pasa el taller.

## El resto de la raíz

`lib/`, `android/`, `web/` y `pubspec.yaml` son la versión anterior, hecha en Flutter. Quedan de archivo: la página ya no sale de ahí, y copiar un `flutter build web` a `docs/` pisa la nueva.
