export interface TriviaQuestion {
  id: string;
  pregunta: string;
  opciones: string[];
  correctaIndex: number;
  datoCurioso: string;
}

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 't1',
    pregunta: '¿Qué ingrediente clásico hace cremoso a un verdadero hummus?',
    opciones: ['Crema de leche', 'Tahini (pasta de sésamo)', 'Manteca clarificada'],
    correctaIndex: 1,
    datoCurioso: 'El tahini aporta sabor a nuez tostada y grasas saludables.',
  },
  {
    id: 't2',
    pregunta: '¿Cuál es el origen tradicional de la uva Malbec antes de brillar en Argentina?',
    opciones: ['Cahors, Francia', 'Toscana, Italia', 'Rioja, España'],
    correctaIndex: 0,
    datoCurioso: 'En Mendoza encontró sol y altura para volverse nuestra insignia.',
  },
  {
    id: 't3',
    pregunta: '¿En qué partes iguales se prepara un Negroni clásico?',
    opciones: [
      'Gin, vermut rosso y bitter',
      'Vodka, limón y tónica',
      'Whisky, miel y soda',
    ],
    correctaIndex: 0,
    datoCurioso: 'Nació en Florencia en 1919 cuando el conde Negroni pidió cambiar la soda por gin.',
  },
  {
    id: 't4',
    pregunta: '¿Por qué se llama "burrata" a este queso italiano?',
    opciones: [
      'Porque se come siempre caliente',
      'Porque "burro" significa manteca por su corazón cremoso',
      'Por la región donde se prensa',
    ],
    correctaIndex: 1,
    datoCurioso: 'Es una bolsa de mozzarella rellena de stracciatella y crema fresca.',
  },
  {
    id: 't5',
    pregunta: '¿Qué temperatura interna indica un ojo de bife jugoso?',
    opciones: ['42 °C', '54–57 °C', '75 °C'],
    correctaIndex: 1,
    datoCurioso: 'Dejar reposar la carne 5 minutos antes de cortar mantiene todos los jugos.',
  },
];

export const TABLE_CARDS: string[] = [
  '¿Cuál fue la comida que más recordás de tu infancia y quién la preparaba?',
  'Si tuvieras que comer un solo plato por todo un mes, ¿cuál elegirías sin dudar?',
  '¿Qué ingrediente odiabas de chico y hoy te encanta?',
  'Un viaje gastronómico soñado: ¿a qué ciudad del mundo irían mañana solo a comer?',
  '¿Sos equipo entrada para compartir o cada uno cuida su plato?',
  'Contá el mejor descubrimiento gastronómico que hiciste este año.',
  'Si inventaran un postre en tu honor, ¿qué tres ingredientes tendría?',
  '¿Qué canción define mejor el mood de esta mesa ahora mismo?',
  '¿Cuál es tu combinación rara pero deliciosa favorita?',
  'Un brindis rápido: ¿qué cosa chica de esta semana vale la pena celebrar hoy?',
  '¿Te animarías a cocinar para 20 personas mañana? ¿Qué prepararías?',
  'En una tabla de picada perfecta, ¿qué no puede faltar jamás?',
];
