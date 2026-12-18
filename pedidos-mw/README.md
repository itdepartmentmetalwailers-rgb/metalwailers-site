# Pedidos de Metal Wailers

Panel de pedidos del taller (crm.metalwailers.com). Aparte de `fogoneros/`: no comparte pantallas ni tablas.
La definición completa está en `docs/DEFINICION.md`; esto es lo que ya existe.

| Cosa | Dónde |
|---|---|
| Producción | Vercel `pedidos-mw` (team de manu-180), Root Directory `pedidos-mw`, dominio crm.metalwailers.com |
| Base | Supabase `ktmbtpuhqqofdkisqseq` (la compartida de Fogoneros), tabla `mw_pedidos` |
| Secretos | envkit `pedidos-mw`: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MW_PEDIDOS_CLAVE`, `MW_PEDIDOS_SECRETO`, `MW_WA_URL`, `MW_WA_KEY`, `MW_WA_INSTANCIA` |
| Lógica | `src/lib/pedidos.ts` (estados, etapas, plata, grupos del Inicio), con tests |
| WhatsApp | `src/lib/whatsapp.ts` + `src/components/whatsapp.tsx`: instancia `metalwailers-santi` del wa-gateway |

## Lo que hay que saber antes de tocar

- **Acceso**: una sola clave que Manuel pasa a Santi (`MW_PEDIDOS_CLAVE`, la define Manuel; el valor no va en el repo) que deja una cookie firmada. El link que se comparte es
  `https://crm.metalwailers.com/entrar#<clave>`: va después del `#` para que no llegue al servidor ni a los logs.
  Los usuarios por persona de la definición todavía no están.
- **La tabla no tiene policies**: sólo entra el servidor con la service role. El proyecto de Supabase lo comparten
  otras apps con signups abiertos, así que nunca un `using (true)` ni un grant a `anon` o `authenticated`.
- **Datos de prueba**: filas con `es_demo = true`. `envkit run -- node scripts/demo.mjs` las vuelve a sembrar y
  `--borrar` las saca; nunca toca lo cargado de verdad. Sus fechas se corren solas al día de hoy al abrir el panel
  (`demoAlDia` en `src/lib/base.ts`).
- **Etapas, pagos e historial viven en el pedido** (jsonb) y el navegador manda el pedido entero: gana el último
  que guardó. Alcanza para una o dos personas; con WhatsApp y más gente cargando hay que pasar a cambios por campo.
- **Tildar etapas mueve el estado**: la primera lo pasa a En proceso y la última a Terminado. Frenado nunca se
  destraba solo.
- **Inicio agrupa por fecha de entrega** (`armarInicio`): Atrasados, Para hoy, Para mañana, Más adelante, Sin fecha, y
  aparte Frenados, Listos para entregar y Entregados sin cobrar. Un pedido cae en un solo grupo y el título vale para
  todos los de adentro (antes "Para hoy" mezclaba lo de mañana y Manuel lo marcó). En pantalla `pendiente` se llama
  "Sin empezar" y `terminado` "Listo": los ids de la base no cambiaron.
- **La foto de la tarjeta es la del proceso que sigue** (`fotoDe`), de `public/procesos/<id>.webp`: son las fotos de
  la web (`assets/images/` de la raíz) pasadas a 320 px. Un trabajo nuevo en `TRABAJOS` necesita su foto ahí.
- **WhatsApp sólo escucha**: `whatsapp.ts` no tiene función de envío y no se le agrega. La clave `MW_WA_KEY` sólo
  tiene alcance sobre `metalwailers-santi`. Se vincula por QR o, desde el mismo celular, con el código de 8 letras.
  Todavía nadie lee los mensajes: falta el webhook y la detección de pedidos (`docs/DEFINICION.md` § Cómo entra un pedido).
- **Una tarjeta que cambia de grupo viaja** (`medir` + el `useLayoutEffect` de `panel.tsx`): toda lista de pedidos
  cambia por `poner`/`quitar`, que miden antes; un `setPedidos` suelto se queda sin animación.
- **Sin Realtime todavía**: el panel vuelve a pedir los pedidos al volver a la pestaña.

## Comandos

`npx vitest run` · `npx tsc --noEmit` · `npx eslint src` · `envkit run -- npx next build`

En local: `envkit run --only NEXT_PUBLIC_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY -- node scripts/dev-local.mjs`
y se entra con la clave `local` (así no hace falta leer la real).
