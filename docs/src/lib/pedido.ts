import { SERVICIOS } from '@/contenido/servicios';

export const MATERIALES = ['Hierro', 'Acero inoxidable', 'Otro', 'No sé'];
export const CANTIDADES = ['Una pieza', 'Varias', 'Serie'];
export const ELEGIBLES = [...SERVICIOS.map(({ slug, nombre }) => ({ slug, nombre })), { slug: 'asesoramiento', nombre: 'Asesoramiento' }];

export type Pedido = { nombre: string; empresa: string; telefono: string; servicios: string[]; material: string; cantidad: string; detalle: string };
export const VACIO: Pedido = { nombre: '', empresa: '', telefono: '', servicios: [], material: '', cantidad: '', detalle: '' };
export type Errores = Partial<Record<'nombre' | 'telefono' | 'detalle', string>>;

// Mismo criterio que el CRM (`pedidos-mw/src/lib/consulta.ts`): diez dígitos sin el 0, el 15 ni el prefijo del país.
export function digitosDe(telefono: string) {
  let d = telefono.replace(/\D/g, '').replace(/^00/, '');
  if (d.length > 10 && d.startsWith('54')) d = d.slice(2);
  if (d.length > 10 && d.startsWith('9')) d = d.slice(1);
  d = d.replace(/^0/, '');
  if (d.length === 12) d = d.replace(/^(\d{2,4})15(?=\d{6,8}$)/, (_, area: string) => area);
  return d;
}

export function erroresDe(p: Pedido): Errores {
  const e: Errores = {}, d = digitosDe(p.telefono);
  if (!p.nombre.trim()) e.nombre = 'Falta tu nombre';
  if (!d) e.telefono = 'Falta tu WhatsApp';
  else if (d.length < 10) e.telefono = 'Revisá el número, faltan dígitos';
  else if (d.length > 10) e.telefono = 'Revisá el número, sobran dígitos';
  else if (!/^(11|2|3)/.test(d)) e.telefono = 'Revisá el código de área';
  if (!p.detalle.trim()) e.detalle = 'Contanos qué necesitás';
  return e;
}

// El teléfono viaja ya limpio: el CRM rechaza el 15 y el 0 cuando vienen con el +54 adelante, y ese pedido se perdería.
export const cuerpoDe = (id: string, p: Pedido, pagina: string, web2: string) => ({ id, ...p, telefono: `+549${digitosDe(p.telefono)}`, pagina, web2 });

// El CRM reconoce esta línea cuando llega el mensaje: así sabe que el número es de quien llenó el formulario.
export const codigoDe = (id: string) => `Pedido web ${id.slice(0, 8).toUpperCase()}`;

const enMinuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
export const nombresDe = (slugs: string[]) => ELEGIBLES.filter((x) => slugs.includes(x.slug)).map((x) => enMinuscula(x.nombre));

export function mensajeDe(p: Pedido, id?: string) {
  const nombre = p.nombre.trim(), empresa = p.empresa.trim(), servicios = nombresDe(p.servicios);
  const datos = [servicios.length && `Servicios: ${servicios.join(', ')}.`, p.material && `Material: ${enMinuscula(p.material)}.`, p.cantidad && `Cantidad: ${enMinuscula(p.cantidad)}.`].filter(Boolean).join('\n');
  return [`Hola${nombre ? `, soy ${nombre}` : ''}${empresa ? `, de ${empresa}` : ''}. Quiero pedir un presupuesto.`, p.detalle.trim(), datos, id && codigoDe(id)].filter(Boolean).join('\n\n');
}
