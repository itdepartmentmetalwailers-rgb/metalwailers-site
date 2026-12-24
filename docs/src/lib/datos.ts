export const SITIO = 'https://www.metalwailers.com';
export const CRM = 'https://crm.metalwailers.com';
export const CONSULTAS = process.env.NEXT_PUBLIC_CONSULTAS_URL || `${CRM}/api/consultas`;

export const TALLER = {
  nombre: 'Metalwailers',
  whatsapp: '5491162913437',
  telefonoVisible: '11 6291-3437',
  mail: 'contacto@metalwailers.com',
  calle: 'Gorriti 1399',
  localidad: 'El Talar',
  partido: 'Tigre',
  mapa: 'https://www.google.com/maps/place/GORRITI+1399,+El+Talar',
  instagram: 'https://www.instagram.com/metalwailers',
};

export const SALUDO = 'Hola, quiero pedir un presupuesto.';
export const CHAT = `https://wa.me/${TALLER.whatsapp}`;
export const enlaceWhatsApp = (texto = SALUDO) => `${CHAT}?text=${encodeURIComponent(texto)}`;

export const SECTORES = ['Construcción', 'Automotriz', 'Minería', 'Energía', 'Gastronomía', 'Industria', 'Medicina', 'Agro'];

export const COLORES = [
  { nombre: 'Óxido', hex: '#b03d0c' },
  { nombre: 'Negro', hex: '#17181a' },
  { nombre: 'Blanco', hex: '#e9e7e1' },
  { nombre: 'Gris', hex: '#7d8287' },
  { nombre: 'Azul', hex: '#1f4e79' },
  { nombre: 'Amarillo', hex: '#e0a800' },
];
