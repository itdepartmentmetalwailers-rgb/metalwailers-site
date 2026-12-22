# Sección Envíos (22/12/2026)

`/envios` estima cuánto cobrar un envío según la medida y la localidad. La cuenta vive en `src/lib/envios/calculo.ts`
y corre en el navegador; `fg_envios` guarda lo que se cobró de verdad (sin datos del cliente) y corrige la cuenta.

- **Hasta 50 km en línea recta** lo lleva Gustavo: recta base + km, corregida por los envíos anotados de distancia parecida.
- **Más lejos, Andreani**: tarifa pública del servicio Bigger a domicilio (volumen × 350 kg/m³, mínimo 50 kg), con escalones
  por distancia. El precio estimado nunca pasa el de mostrador.
- Si ya se anotó un envío a esa localidad con esa medida, manda ese precio.
- **Cuando Andreani cambie la tarifa** (se nota porque «Mostrador Andreani» no coincide con andreani.com/cuenta/cotizador):
  cotizar de nuevo desde el 1621 a La Plata, Córdoba, Mendoza y Salta con 80×80×40 cm y 50 kg, y actualizar `FLETE` y `ESCALONES`.
- `public/localidades.json` sale del listado oficial (georef): `node scripts/localidades.mjs`.
- El bot no usa esto: nunca pasa un costo de envío.
