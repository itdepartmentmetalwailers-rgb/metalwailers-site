import type { ClaveToma } from '@/cine/medidas';

export type Pregunta = { p: string; r: string };
export type Servicio = {
  slug: string; nombre: string; familia: Familia; linea: string;
  que: string[]; ideal: string[]; combina: string[]; preguntas: Pregunta[];
  toma?: ClaveToma; tomaTexto?: string;
};

export const FAMILIAS = ['Corte', 'Perforado', 'Conformado', 'Unión', 'Terminación'] as const;
export type Familia = (typeof FAMILIAS)[number];

export const SERVICIOS: Servicio[] = [
  {
    slug: 'corte-laser', nombre: 'Corte láser', familia: 'Corte', toma: 'corte', tomaTexto: 'El láser sigue el contorno y la pieza se suelta de la chapa.',
    linea: 'Cortes finos y bordes limpios sobre chapa.',
    que: [
      'Un láser guiado por computadora sigue tu dibujo sobre la chapa. Contornos, agujeros y calados salen en la misma pasada, con el borde limpio y casi sin rebaba.',
      'La máquina repite siempre el mismo recorrido: la última pieza de la serie queda igual a la primera.',
    ],
    ideal: ['Diseños con detalles finos', 'Calados y agujeros de cualquier forma', 'Series que tienen que salir iguales'],
    combina: ['plegado', 'soldadura', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Qué diferencia hay entre láser y plasma?', r: 'El láser hace cortes más finos y deja mejor borde. El plasma conviene cuando la chapa es gruesa. Si no sabés cuál va, contanos la pieza y te decimos.' },
      { p: '¿Necesito tener el dibujo en la computadora?', r: 'No. Con un plano, una foto o un dibujo con las medidas alcanza para empezar.' },
      { p: '¿Se puede plegar y pintar después?', r: 'Sí. La pieza pasa del corte al plegado, a la soldadura y a la pintura sin salir del taller.' },
    ],
  },
  {
    slug: 'corte-plasma', nombre: 'Corte plasma', familia: 'Corte',
    linea: 'Para chapas gruesas y estructuras.',
    que: [
      'Un gas a muy alta temperatura atraviesa la chapa y la corta a buen ritmo, también cuando es gruesa. El borde queda bien definido.',
      'Es el corte que usamos para bases, refuerzos y piezas que van en estructuras.',
    ],
    ideal: ['Chapas gruesas', 'Bases, refuerzos y placas', 'Estructuras robustas'],
    combina: ['soldadura', 'rolado', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Cuándo conviene plasma y no láser?', r: 'Cuando la chapa es gruesa o la pieza va en una estructura. Para detalles finos, el láser deja un borde mejor.' },
      { p: '¿Qué metales corta el plasma?', r: 'Los que conducen electricidad, como el hierro y el acero inoxidable.' },
      { p: '¿Pueden soldar las piezas después de cortarlas?', r: 'Sí, armamos el conjunto acá mismo. Contanos cómo va y te lo presupuestamos completo.' },
    ],
  },
  {
    slug: 'guillotinado', nombre: 'Guillotinado', familia: 'Corte',
    linea: 'Cortes rectos, de lado a lado.',
    que: [
      'Una cuchilla recta baja con mucha fuerza y corta la chapa de lado a lado, de un solo golpe.',
      'Cuando hacen falta muchos cortes rectos es el camino más corto: las piezas salen iguales y sobra menos material.',
    ],
    ideal: ['Tiras y rectángulos', 'Muchos cortes iguales', 'Chapas que después se pliegan'],
    combina: ['plegado', 'punzonado', 'soldadura'],
    preguntas: [
      { p: '¿La guillotina puede cortar curvas?', r: 'No, sólo corta en línea recta. Para curvas o calados usamos láser o plasma.' },
      { p: '¿Por qué conviene para cantidades grandes?', r: 'Porque cada corte es un solo golpe y la chapa se aprovecha mejor.' },
      { p: '¿Me la entregan cortada y plegada?', r: 'Sí. La chapa pasa de la guillotina a la plegadora en el mismo taller.' },
    ],
  },
  {
    slug: 'punzonado', nombre: 'Punzonado', familia: 'Perforado', toma: 'punzonado', tomaTexto: 'Cada golpe saca una fila de agujeros, siempre a la misma distancia.',
    linea: 'Agujeros y ranuras en serie.',
    que: [
      'Un punzón guiado por computadora golpea la chapa y saca el agujero de una vez. Repite el mismo patrón las veces que haga falta, siempre a la misma distancia.',
      'Lo usamos para piezas ventiladas, ranuradas o troqueladas.',
    ],
    ideal: ['Rejillas y piezas ventiladas', 'Ranuras y agujeros en serie', 'Patrones que se repiten'],
    combina: ['plegado', 'corte-laser', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Qué forma pueden tener los agujeros?', r: 'La del punzón que se use en cada caso. Si la forma es muy particular, la cortamos con láser.' },
      { p: '¿Qué diferencia hay con el balancinado?', r: 'El punzonado va golpe a golpe sobre la chapa, guiado por computadora. El balancín usa una matriz y resuelve la pieza en un solo golpe.' },
      { p: '¿Sirve para pocas piezas?', r: 'Sí. Hacemos desde una pieza hasta series completas.' },
    ],
  },
  {
    slug: 'balancinado', nombre: 'Balancinado', familia: 'Perforado',
    linea: 'Piezas chicas repetidas, golpe a golpe.',
    que: [
      'El balancín baja una matriz sobre la chapa y corta o conforma la pieza de un golpe. El golpe siguiente hace otra igual.',
      'Es el proceso para piezas chicas que se repiten mucho.',
    ],
    ideal: ['Piezas chicas en cantidad', 'Troquelado', 'Pedidos que se repiten'],
    combina: ['punzonado', 'soldadura', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Cuándo conviene el balancín?', r: 'Cuando la misma pieza se repite muchas veces. Para pocas unidades suele convenir el láser o el punzonado.' },
      { p: '¿Hace falta una matriz?', r: 'Sí, cada forma usa la suya. Contanos la pieza y vemos juntos qué conviene.' },
      { p: '¿Las piezas pueden salir pintadas?', r: 'Sí, las pintamos acá mismo con pintura en polvo curada en horno.' },
    ],
  },
  {
    slug: 'plegado', nombre: 'Plegado', familia: 'Conformado', toma: 'plegado', tomaTexto: 'El punzón baja, la matriz sostiene y la chapa toma el ángulo.',
    linea: 'Dobleces exactos, pliegue por pliegue.',
    que: [
      'La plegadora apoya la chapa sobre una matriz y la dobla con un punzón en el ángulo que pide el plano. Cada pliegue queda programado, así que todas las piezas cierran igual.',
      'Con unos pocos pliegues, una chapa plana pasa a ser un gabinete, una bandeja o un soporte.',
    ],
    ideal: ['Gabinetes, bandejas y tapas', 'Soportes y perfiles a medida', 'Series chicas o grandes'],
    combina: ['corte-laser', 'punzonado', 'soldadura'],
    preguntas: [
      { p: '¿Pueden cortar y plegar la misma pieza?', r: 'Sí. La cortamos, la perforamos y la plegamos en el mismo taller.' },
      { p: '¿Qué datos necesitan para presupuestar?', r: 'Las medidas, el material y el ángulo de cada pliegue. Si tenés una muestra o una foto, también sirve.' },
      { p: '¿Hacen un solo soporte?', r: 'Sí, trabajamos desde una pieza.' },
    ],
  },
  {
    slug: 'curvado', nombre: 'Curvado', familia: 'Conformado',
    linea: 'Tubos y perfiles con curvas suaves.',
    que: [
      'Tubos y perfiles toman la curva contra una matriz que ya tiene el radio justo. El material no se aplasta ni se marca, y conserva su resistencia.',
      'Una sola pieza curvada reemplaza varios cortes y uniones.',
    ],
    ideal: ['Tubos y caños', 'Perfiles', 'Marcos y estructuras con curvas'],
    combina: ['soldadura', 'corte-laser', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Qué diferencia hay entre curvado, cilindrado y rolado?', r: 'El curvado es para tubos y perfiles. El cilindrado cierra una chapa hasta hacer un cilindro. El rolado le da a la chapa una curva amplia, de a poco.' },
      { p: '¿El tubo queda marcado?', r: 'No. Usamos matrices que acompañan la curva para no marcar ni dañar el material.' },
      { p: '¿Lo pueden soldar a otras piezas?', r: 'Sí, armamos el conjunto completo acá.' },
    ],
  },
  {
    slug: 'cilindrado', nombre: 'Cilindrado', familia: 'Conformado', toma: 'cilindrado', tomaTexto: 'La chapa plana entra entre los rodillos y sale cerrada en un aro.',
    linea: 'Chapa plana que sale hecha cilindro.',
    que: [
      'La chapa entra plana entre los rodillos y sale con forma de cilindro. El radio se ajusta al que pide tu pieza.',
      'Así se hacen tubos, conductos y piezas circulares. La unión se cierra con soldadura.',
    ],
    ideal: ['Tubos y conductos', 'Aros', 'Piezas circulares'],
    combina: ['soldadura', 'corte-laser', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Pueden hacer el diámetro que necesito?', r: 'Adaptamos el radio a cada pieza. Pasanos el diámetro, el largo y el material, y te confirmamos.' },
      { p: '¿Sueldan la unión?', r: 'Sí, la cerramos en el mismo taller.' },
      { p: '¿Qué espesor de chapa admite?', r: 'Depende del diámetro y del material. Contanos las medidas y te decimos.' },
    ],
  },
  {
    slug: 'rolado', nombre: 'Rolado', familia: 'Conformado',
    linea: 'Curvas amplias, logradas de a poco.',
    que: [
      'La chapa pasa varias veces por los rodillos y toma la curva de a poco. Así se logran radios amplios o cerrados sin perder espesor.',
      'Cada pasada acerca la curva a la medida, sin forzar el material.',
    ],
    ideal: ['Curvas amplias', 'Cubiertas y envolventes', 'Chapas que tienen que conservar su espesor'],
    combina: ['corte-plasma', 'soldadura', 'pintura-a-horno'],
    preguntas: [
      { p: '¿En qué se diferencia del cilindrado?', r: 'El cilindrado cierra la chapa en un cilindro. El rolado le da una curva abierta, con el radio que pide la pieza.' },
      { p: '¿Por qué se hace en varias pasadas?', r: 'Para que la curva quede pareja y la chapa conserve su espesor.' },
      { p: '¿Qué medidas necesitan?', r: 'El radio, el ancho, el largo y el material. Con una foto o un dibujo también empezamos.' },
    ],
  },
  {
    slug: 'soldadura', nombre: 'Soldadura', familia: 'Unión', toma: 'soldadura', tomaTexto: 'La pieza gira y el cordón cierra la vuelta completa.',
    linea: 'MIG, TIG y por punto.',
    que: [
      'Elegimos la soldadura según la pieza. MIG cuando hay que avanzar rápido, TIG cuando pide precisión o el cordón queda a la vista, y por punto para chapas finas y estructuras livianas.',
      'La unión queda limpia, resistente y prolija.',
    ],
    ideal: ['Armado de conjuntos', 'Cordones a la vista', 'Estructuras livianas'],
    combina: ['plegado', 'cilindrado', 'pintura-a-horno'],
    preguntas: [
      { p: '¿Qué soldadura lleva mi pieza?', r: 'Depende del material, del espesor y de si el cordón queda a la vista. Te asesoramos antes de empezar.' },
      { p: '¿Sueldan acero inoxidable?', r: 'Sí. Trabajamos hierro, acero inoxidable y otros metales.' },
      { p: '¿Pueden soldar piezas que ya tengo?', r: 'Contanos qué tenés y lo vemos. Una foto por WhatsApp ayuda.' },
    ],
  },
  {
    slug: 'pintura-a-horno', nombre: 'Pintura a horno', familia: 'Terminación', toma: 'pintura', tomaTexto: 'El polvo cubre la pieza y el horno lo convierte en una capa pareja.',
    linea: 'Color parejo y resistente, hecho acá mismo.',
    que: [
      'Primero desengrasamos la pieza. Después le aplicamos pintura en polvo con carga electrostática, que se pega pareja, y la curamos en el horno.',
      'La capa queda uniforme, bien adherida y resistente.',
    ],
    ideal: ['Piezas que quedan a la vista', 'Equipos y estructuras de uso diario', 'Series con el mismo color'],
    combina: ['plegado', 'soldadura', 'corte-laser'],
    preguntas: [
      { p: '¿Qué colores puedo pedir?', r: 'Contanos el color que buscás, o su código si lo tenés, y te confirmamos.' },
      { p: '¿En qué se diferencia de una pintura común?', r: 'Va en polvo y se cura en el horno. Por eso queda más pareja y resiste mejor que una pintura líquida secada al aire.' },
      { p: '¿Pintan piezas que no hicieron ustedes?', r: 'Contanos qué es y qué tamaño tiene, y te decimos.' },
    ],
  },
];

export const servicioDe = (slug: string) => SERVICIOS.find((s) => s.slug === slug);
export const porFamilia = FAMILIAS.map((f) => ({ familia: f, servicios: SERVICIOS.filter((s) => s.familia === f) }));
