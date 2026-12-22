export const TIENDA = 'https://www.fogonerosmw.com.ar';
export const TALLER = 'https://www.metalwailers.com';

const CATALOGO = `${TIENDA}/catalogo/`;
const FULL = `${TIENDA}/producto/combo-fogonero-full-100-cm-fogonero-parrilla-semicircular-estaca-cruz-asador-brasero-plancha/`;
const CAMPERO = `${TIENDA}/producto/combo-campero-100-cm-x-65-cm-fogonero-con-ruedas-chicas-de-50-cm-diametro-parrilla-semicircular-estaca-cruz-asador-plancha-brasero/`;
const SERVICIOS = `${TALLER}/servicios`;

// Las tres primeras palabras negativas con marca (tromen, ñuke, sol real) juntan más de 2.000
// búsquedas por mes de gente que quiere otro producto; "chulengo" suma 14.800 y no se fabrica.
const NEG_FOGONEROS = `tromen, ñuke, nuke, sol real, parri mol, kamado, 5 oceanos, chulengo, chulengos, tambor, a gas, garrafa,
electrico, anafe, restaurant, restaurante, resto, menu, casero, casera, como hacer, planos, plano, medidas para hacer, pdf, gratis,
usado, usada, usados, segunda mano, alquiler, mercado libre, mercadolibre, easy, sodimac, coto, carrefour, ladrillo, cemento,
hormigon, significado, definicion, que es, kafka, libro, cancion, letra, tren, locomotora, barco, empleo, trabajo, sueldo, curso,
repuestos, juguete, dibujo, fundido, receta, recetas`;

const NEG_TALLER = `curso, cursos, capacitacion, empleo, trabajo, sueldo, cv, vacantes, escuela, tecnico, maquina, maquinas,
plegadora usada, cortadora, router, soldadora, repuestos, alquiler, usada, usado, segunda mano, mdf, madera, acrilico, papel,
carton, tela, cuero, vinilo, depilacion, estetica, tatuaje, cirugia, ojos, vista, pelo, cabello, joyas, gratis, pdf, que es,
como hacer, casero, tutorial, simbologia, norma, tabla, galpon, galpones, tinglado, tinglados, techo, fogonero, fogoneros,
parrilla, parrillas, asador, chulengo, mercado libre, easy, sodimac, sindicato, uom, paritarias, escala salarial, convenio,
cordoba, rosario, mendoza, tucuman, mar del plata, uruguay, chile, mexico, españa`;

const lista = (t) => t.split(',').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);

export const conversiones = [
  { clave: 'waTienda', nombre: 'WhatsApp Fogoneros', categoria: 'CONTACT', cuenta: 'ONE_PER_CLICK', principal: true },
  { clave: 'compra', nombre: 'Compra en la tienda', categoria: 'PURCHASE', cuenta: 'MANY_PER_CLICK', principal: true },
  { clave: 'waTaller', nombre: 'WhatsApp Metal Wailers', categoria: 'CONTACT', cuenta: 'ONE_PER_CLICK', principal: true },
];

const comunesTienda = {
  t: ['Fogoneros MW', 'Hecho en Nuestro Taller', '3 Años de Garantía', 'Hasta 12 Cuotas Fijas', 'Showroom en Benavídez', 'Envíos a Todo el País', 'Consultanos por WhatsApp', 'De 60 a 120 cm', 'Directo de Fábrica'],
  d: ['Los fabricamos nosotros en chapa de 3,2 milímetros. 3 años de garantía de fábrica.', 'Velo en el showroom de Benavídez o pedilo por la web. Pagás en hasta 12 cuotas fijas.'],
};
const comunesTaller = {
  t: ['Metal Wailers', 'Pedí tu Presupuesto', 'Consultanos por WhatsApp', 'Todo en un Solo Taller', 'Te Asesoramos en el Diseño', 'Taller en El Talar, Tigre', 'Una Pieza o una Serie'],
  d: ['Te asesoramos desde el diseño hasta la pieza terminada. Trabajamos hierro e inoxidable.', 'Mandanos una foto, un plano o la medida y te decimos cómo conviene hacerlo.'],
};

export const busqueda = [
  {
    nombre: 'Búsqueda · Fogoneros',
    presupuesto: 5000,
    topeClic: 450,
    zona: { lat: -34.4087, lng: -58.6889, km: 50 },
    conversiones: ['waTienda', 'compra'],
    marca: { nombre: 'Fogoneros MW', logo: 'logo-fmw.png' },
    imagenes: ['hero-libro-horiz.jpg', 'asado-libro-horiz.jpg', 'hero-libro-cuad.jpg', 'asado-libro-cuad.jpg', 'p-4583-cuad.jpg', 'p-4607-cuad.jpg'],
    comunes: comunesTienda,
    negativas: lista(NEG_FOGONEROS),
    enlaces: [
      ['Catálogo y precios', 'De 60 a 120 cm', 'Precio y cuotas a la vista', CATALOGO],
      ['Combo Full 100 cm', 'Parrilla, brasero y plancha', 'Con estaca incluida', FULL],
      ['Fogonero con ruedas', 'Campero de 100 cm', 'Lo movés adonde quieras', CAMPERO],
      ['Showroom en Benavídez', 'Martes a viernes de 16 a 19', 'Sábados de 11 a 16', `${TIENDA}/contacto/`],
    ],
    destacados: ['3 años de garantía', 'Fabricación propia', 'Hasta 12 cuotas fijas', 'Chapa de 3,2 milímetros', 'Envíos a todo el país', 'Showroom en Benavídez'],
    fragmento: ['Tipos', ['Combo Clásico', 'Combo Full', 'Campero', 'Carretón', 'Fogón y Ranchada']],
    grupos: [
      {
        n: 'Marca', url: `${TIENDA}/`, ruta: ['fogoneros', 'mw'],
        kw: ['"fogoneros mw"', '"fogonero mw"', '"fogonerosmw"', '"fogoneros metal wailers"'],
        t: ['Fogoneros MW: Tienda Oficial', 'Todos los Modelos', 'Mirá el Catálogo', 'Fogoneros de Hierro'],
        d: ['Tienda oficial de Fogoneros MW. Mirá todos los modelos, con precio y cuotas.', 'Elegí la medida según cuántos son: de 60 cm para 6 personas a 120 cm para 25.'],
      },
      {
        n: 'Fogonero', url: CATALOGO, ruta: ['fogoneros', 'de-hierro'],
        kw: ['[fogonero]', '[fogoneros]', '"fogonero de hierro"', '"fogoneros de hierro"', '"comprar fogonero"', '"fogonero precio"', '"fogoneros precios"', '"fogonero para jardin"', '"fogonero exterior"', '"fogon de hierro"', '"fogon para jardin"', '"fogonero 60 cm"', '"fogonero 80 cm"', '"fogonero 100 cm"', '"fogonero 120 cm"'],
        t: ['Fogoneros de Hierro', 'Fogonero para tu Jardín', 'Mirá Modelos y Precios', 'Elegí tu Medida'],
        d: ['Fogoneros de hierro de 60 a 120 cm, con parrilla, plancha y brasero incluidos.', 'De 60 cm para 6 personas a 120 cm para 25. Mirá precios y cuotas en el catálogo.'],
      },
      {
        n: 'Fogonero para asado', url: FULL, ruta: ['fogonero', 'con-parrilla'],
        kw: ['"fogonero parrilla"', '"fogonero con parrilla"', '"fogonero asador"', '"asador fogonero"', '"fogonero para asado"', '"fogonero con plancha"', '"fogonero con estaca"', '"fogonero con brasero"'],
        t: ['Fogonero con Parrilla', 'Parrilla, Plancha y Brasero', 'Fogonero para Hacer Asado', 'Asado y Fuego en Uno'],
        d: ['Combo completo: fogonero, parrilla, plancha, brasero y estaca. Listo para el asado.', 'Hacés el asado y después te quedás alrededor del fuego. Mirá el combo de 100 cm.'],
      },
      {
        n: 'Con ruedas', url: CAMPERO, ruta: ['fogonero', 'con-ruedas'],
        kw: ['"fogonero con ruedas"', '"fogoneros con ruedas"', '"carreton fogonero"', '"asador con ruedas"', '[parrilla con ruedas]', '"parrilla con ruedas de hierro"'],
        t: ['Fogonero con Ruedas', 'Movelo Adonde Quieras', 'Campero y Carretón', 'Parrilla, Plancha y Brasero'],
        d: ['Fogonero con ruedas de hierro, parrilla, plancha, brasero y estaca incluidos.', 'Llevalo adonde esté la gente. Modelos Campero y Carretón, de 100 y 120 cm.'],
      },
      {
        n: 'Asador a la estaca', url: FULL, ruta: ['asador', 'con-estaca'],
        kw: ['"asador a la estaca"', '"asador con estaca"', '"asador criollo con estaca"', '[asador criollo]', '"estaca para asador"', '"estaca para asado"'],
        t: ['Asador con Estaca', 'Asado a la Estaca en Casa', 'Fogonero con Estaca', 'Parrilla y Estaca Juntas'],
        d: ['Fogonero con estaca incluida: el costillar parado y el resto a la parrilla.', 'Asado a la estaca en tu patio, con parrilla, plancha y brasero en el mismo combo.'],
      },
    ],
  },
  {
    nombre: 'Búsqueda · Taller Metal Wailers',
    presupuesto: 5000,
    topeClic: 1600,
    zona: { lat: -34.4733, lng: -58.6553, km: 40 },
    horario: { dias: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'], de: 8, a: 18 },
    conversiones: ['waTaller'],
    marca: { nombre: 'Metal Wailers', logo: 'logo-mw.png' },
    imagenes: ['mw-plasma-cuad.jpg', 'mw-plasma-horiz.jpg'],
    comunes: comunesTaller,
    negativas: lista(NEG_TALLER),
    enlaces: [
      ['Todos los servicios', 'Corte, plegado y soldadura', 'Curvado, rolado y pintura', SERVICIOS],
      ['Contacto', 'Taller en El Talar, Tigre', 'Consultas por WhatsApp', `${TALLER}/contacto`],
    ],
    destacados: ['Corte CNC', 'Soldadura MIG y TIG', 'Pintura a horno', 'Hierro e inoxidable', 'Una pieza o una serie'],
    fragmento: ['Servicios', ['Corte láser', 'Corte por plasma', 'Plegado', 'Curvado', 'Rolado', 'Soldadura']],
    grupos: [
      {
        n: 'Corte láser y plasma', url: SERVICIOS, ruta: ['corte', 'laser'],
        kw: ['"corte laser chapa"', '"corte laser metales"', '"corte laser metal"', '"corte laser zona norte"', '"corte por plasma"', '"corte cnc chapa"', '"corte de chapa a medida"', '"servicio de corte laser"', '[corte laser]', '[corte plasma cnc]'],
        t: ['Corte Láser de Chapa', 'Corte Láser y Plasma CNC', 'Corte de Chapa a Medida', 'Cortes Finos y Prolijos', 'Hierro y Acero Inoxidable'],
        d: ['Cortamos chapa con láser y plasma CNC. Mandanos el plano o la medida por WhatsApp.', 'Corte, plegado, soldadura y pintura en el mismo taller. Pedí tu presupuesto.'],
      },
      {
        n: 'Plegado, guillotina y punzonado', url: SERVICIOS, ruta: ['plegado', 'de-chapa'],
        kw: ['"plegado de chapa"', '"corte y plegado de chapa"', '"doblado de chapa"', '"guillotinado de chapa"', '"punzonado de chapa"', '[corte y plegado]'],
        t: ['Plegado de Chapa a Medida', 'Corte y Plegado de Chapa', 'Guillotinado y Punzonado', 'Plegado por Pieza o Serie', 'Hierro y Acero Inoxidable'],
        d: ['Plegamos, cortamos y punzonamos chapa según tu plano. Consultanos por WhatsApp.', 'Una pieza o una serie completa, con el trabajo resuelto en un solo taller.'],
      },
      {
        n: 'Curvado, cilindrado y rolado', url: SERVICIOS, ruta: ['curvado', 'y-rolado'],
        kw: ['"curvado de caños"', '"curvado de tubos"', '"cilindrado de chapa"', '"rolado de chapa"', '"rolado de perfiles"'],
        t: ['Curvado de Caños', 'Cilindrado de Chapa', 'Rolado de Chapa y Perfiles', 'Curvas a la Medida Exacta', 'Hierro y Acero Inoxidable'],
        d: ['Curvamos caños y cilindramos chapa según tu medida. Mandanos el plano por WhatsApp.', 'También cortamos, soldamos y pintamos. Te llevás la pieza terminada.'],
      },
      {
        n: 'Metalúrgica y piezas en serie', url: SERVICIOS, ruta: ['metalurgica', 'zona-norte'],
        kw: ['"metalurgica zona norte"', '"metalurgica buenos aires"', '"piezas metalicas a medida"', '"fabricacion de piezas metalicas"', '"estructuras metalicas a medida"', '"servicio de soldadura"', '"fabricacion en serie metal"'],
        t: ['Metalúrgica en Zona Norte', 'Piezas Metálicas a Medida', 'Fabricación en Serie', 'Soldadura MIG y TIG', 'Estructuras Metálicas'],
        d: ['Fabricamos piezas y estructuras metálicas a medida, de una unidad a series completas.', 'Corte CNC, plegado, soldadura MIG y TIG y pintura a horno. Consultá por WhatsApp.'],
      },
    ],
  },
];

// Arranca en pausa: sin conversiones previas optimiza a quien toca, no a quien compra.
// Se prende cuando la búsqueda de Fogoneros junte 30 conversiones en 30 días.
export const pmax = {
  nombre: 'Máximo rendimiento · Fogoneros con videos',
  presupuesto: 5000,
  zona: { lat: -34.4087, lng: -58.6889, km: 50 },
  conversiones: ['waTienda', 'compra'],
  marca: { nombre: 'Fogoneros MW', logo: 'logo-fmw.png' },
  url: CATALOGO,
  negativas: lista(NEG_FOGONEROS),
  enlaces: 0,
  titulos: ['Fogoneros de Hierro', 'Fogonero con Parrilla', 'Hecho en Nuestro Taller', '3 Años de Garantía', 'Hasta 12 Cuotas Fijas', 'Showroom en Benavídez', 'Parrilla, Plancha y Brasero', 'Envíos a Todo el País', 'Elegí tu Medida', 'Asado y Fuego en Uno', 'Directo de Fábrica'],
  largos: ['Un fogonero para hacer el asado y quedarse alrededor del fuego', 'Fogoneros de hierro hechos por nosotros, con parrilla, plancha y brasero incluidos', 'De 60 cm para 6 personas a 120 cm para 25: elegí tu fogonero y pagalo en cuotas fijas'],
  descripciones: ['Los fabricamos nosotros en chapa de 3,2 milímetros. 3 años de garantía de fábrica.', 'Parrilla, plancha y brasero incluidos. Velo en el showroom o pedilo por la web.', 'Pagás en hasta 12 cuotas fijas. Envíos a todo el país o retiro en Benavídez.', 'Mirá los modelos y sus precios.'],
  horizontales: ['hero-libro-horiz.jpg', 'asado-libro-horiz.jpg', 'showroom-libro-horiz.jpg'],
  cuadradas: ['hero-libro-cuad.jpg', 'asado-libro-cuad.jpg', 'noche-cuad.jpg', 'p-4583-cuad.jpg', 'p-4607-cuad.jpg'],
  verticales: ['hero-libro-vert.jpg', 'asado-libro-vert.jpg', 'noche-vert.jpg'],
  temas: ['fogonero', 'fogonero de hierro', 'fogonero con parrilla', 'fogonero para jardin', 'asador a la estaca', 'parrilla con ruedas', 'brasero de hierro', 'regalo para asador', 'parrilla para el patio', 'fogon para jardin'],
  // Copias sin la frase "Cuotas sin interés" del cierre: la tienda aclara que las cuotas llevan recargo.
  videos: [
    ['fabricamos.mp4', 'Fogoneros MW · Lo fabricamos nosotros', false],
    ['cinco.mp4', 'Fogoneros MW · 5 cosas antes de comprar un fogonero', false],
    ['chinos.mp4', 'Fogoneros MW · Dos amigos y un fogonero', true],
    ['argentino.mp4', 'Fogoneros MW · Bien argentino', true],
    ['patas.mp4', 'Fogoneros MW · Extensiones de pata', true],
  ],
};

export function revisar() {
  const mal = [];
  const ver = (donde, t, max) => { if (t.length > max) mal.push(`${donde}: ${t.length}/${max} "${t}"`); };
  const repes = (donde, a) => { const s = new Set(a.map((x) => x.toLowerCase())); if (s.size !== a.length) mal.push(`${donde}: textos repetidos`); };
  for (const c of busqueda) {
    c.enlaces.forEach(([t, a, b]) => { ver(c.nombre, t, 25); ver(c.nombre, a, 35); ver(c.nombre, b, 35); });
    [...c.destacados, ...c.fragmento[1]].forEach((x) => ver(c.nombre, x, 25));
    c.negativas.forEach((x) => { if (x.split(' ').length > 10) mal.push(x); });
    repes(`${c.nombre} negativas`, c.negativas);
    for (const g of c.grupos) {
      const t = [...g.t, ...c.comunes.t].slice(0, 15);
      const d = [...g.d, ...c.comunes.d];
      t.forEach((x) => ver(g.n, x, 30)); d.forEach((x) => ver(g.n, x, 90)); g.ruta.forEach((x) => ver(g.n, x, 15));
      repes(`${g.n} títulos`, t); repes(`${g.n} descripciones`, d);
      if (d.length !== 4) mal.push(`${g.n}: ${d.length} descripciones`);
      for (const k of g.kw) for (const n of c.negativas) {
        const p = ` ${k.replace(/["[\]]/g, '')} `;
        if (p.includes(` ${n} `)) mal.push(`${g.n}: "${n}" bloquea ${k}`);
      }
    }
  }
  pmax.titulos.forEach((x) => ver('pmax', x, 30)); pmax.largos.forEach((x) => ver('pmax', x, 90));
  pmax.descripciones.forEach((x) => ver('pmax', x, 90)); pmax.videos.forEach(([, t]) => ver('pmax', t, 100));
  if (!pmax.descripciones.some((x) => x.length <= 60)) mal.push('pmax: falta una descripción de hasta 60');
  return mal;
}
