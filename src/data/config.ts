import type { RestaurantConfig } from '@/types/restaurant';

/**
 * ============================================================================
 * CONFIGURACIÓN CENTRAL DEL RESTAURANTE
 * ----------------------------------------------------------------------------
 * Editá aquí (o desde el panel /admin) el nombre, historia, horarios,
 * datos de transferencia bancaria, enlace de Google Reviews y WhatsApp.
 * ============================================================================
 */
export const DEFAULT_CONFIG: RestaurantConfig = {
  nombre: 'Brasa & Oliva',
  tagline: 'Fuego honesto, cocina de estación',
  descripcionCorta:
    'Cocina contemporánea a la leña, coctelería botánica y vinos de pequeños productores en el corazón de Palermo.',
  historia:
    'Nacimos alrededor de un horno de barro y una barra de piedra. Cada plato sale con producto fresco de feria, aceites de primera prensada y el ritmo tranquilo de una sobremesa larga.',
  direccion: 'Gorriti 4820, Palermo, CABA',
  ubicacion: { lat: -34.5875, lng: -58.4316 },

  // ⬇️ REEMPLAZAR POR EL WHATSAPP REAL DEL LOCAL (código país + área + número, sin + ni espacios)
  whatsappNumero: '5491155550199',

  // ⬇️ REEMPLAZAR POR EL ENLACE REAL DE RESEÑAS EN GOOGLE
  googleReviewUrl: 'https://g.page/r/brasa-y-oliva/review',

  demoraEstimadaMin: 20,
  forzarEstado: 'auto',

  horarios: {
    diasAbiertos: [0, 1, 2, 3, 4, 5, 6],
    mediodia: { apertura: '12:00', cierre: '16:00' },
    noche: { apertura: '19:00', cierre: '01:00' },
    textoResumen: 'Todos los días · 12:00–16:00 y 19:00–01:00',
    slotIntervalMin: 15,
    diasAnticipacionMax: 7,
  },

  tema: {
    horaInicioClaro: 7,
    horaInicioOscuro: 20,
  },

  delivery: {
    costoEnvio: 2500,
    envioGratisDesde: 35000,
    tiempoEstimadoMin: 35,
    recargoEnvio: 0,
    maxStockPorItemDefault: 20,
  },

  transferencia: {
    alias: 'brasa.oliva.resto',
    cbu: '0000003100048291048291',
    titular: 'Brasa & Oliva Gastronomía S.A.S.',
    banco: 'Mercado Pago / Banco Galicia',
  },

  zonasQr: {
    mesa: {
      titulo: 'Todo listo en tu mesa',
      subtitulo:
        'Sumá platos, pedí recomendaciones o llamá al mozo cuando necesites.',
      ctaPrincipal: 'Ver carta de mesa',
    },
    barra: {
      titulo: 'Bienvenido a la Barra',
      subtitulo:
        'Tragos de autor, copas seleccionadas y picadas rápidas para disfrutar al instante.',
      ctaPrincipal: 'Ver tragos y picadas',
    },
  },

  faqs: [
    {
      id: 'faq-horarios',
      pregunta: '¿Cuáles son los horarios?',
      respuesta:
        'Abrimos todos los días de 12:00 a 16:00 y de 19:00 a 01:00. La cocina cierra 30 minutos antes.',
      palabraClave: 'horarios',
    },
    {
      id: 'faq-ubicacion',
      pregunta: '¿Dónde están ubicados?',
      respuesta:
        'Estamos en Gorriti 4820, Palermo, CABA. Contamos con salón climatizado, barra y patio calefaccionado.',
      palabraClave: 'ubicación',
    },
    {
      id: 'faq-sintacc',
      pregunta: '¿Tienen opciones Sin TACC y Veganas?',
      respuesta:
        'Sí. Más de la mitad de la carta es libre de gluten y tenemos platos 100% plant-based. Usá los filtros del menú para verlos al instante.',
      palabraClave: 'sin tacc',
    },
    {
      id: 'faq-reservas',
      pregunta: '¿Cómo hago una reserva?',
      respuesta:
        'Podés reservar desde el botón "Reservar" en la portada. Elegís día, hora, zona y se envía directo por WhatsApp.',
      palabraClave: 'reservas',
    },
    {
      id: 'faq-demora',
      pregunta: '¿Qué demora tienen hoy?',
      respuesta:
        'La demora estimada en cocina es de 20 minutos.',
      palabraClave: 'demora',
    },
  ],
};
