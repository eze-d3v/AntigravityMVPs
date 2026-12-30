import type { MediaKey } from '@/types/restaurant';

/**
 * ============================================================================
 * CATÁLOGO CENTRALIZADO DE IMÁGENES
 * ----------------------------------------------------------------------------
 * Para usar las fotos reales del local:
 * 1. Guardá las imágenes en /public/images/ (ej: /public/images/ojo-bife.jpg).
 * 2. Reemplazá solamente el valor de `url` en la clave correspondiente.
 *    Ejemplo: url: '/images/ojo-bife.jpg'
 * ============================================================================
 */
export const MEDIA: Record<MediaKey, { url: string; alt: string }> = {
  hero: {
    url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
    alt: 'Salón cálido de Brasa & Oliva al atardecer',
  },
  historia: {
    url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
    alt: 'Mesa servida con cocina a las brasas',
  },
  ambienteBarra: {
    url: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1200&q=80',
    alt: 'Barra iluminada con coctelería de autor',
  },

  // Entradas
  provoleta: {
    url: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=80',
    alt: 'Provoleta fundida a la leña con hierbas',
  },
  empanadas: {
    url: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80',
    alt: 'Empanadas artesanales doradas al horno de barro',
  },
  burrata: {
    url: 'https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=900&q=80',
    alt: 'Burrata fresca con tomates reliquia y albahaca',
  },

  // Principales
  ojoDeBife: {
    url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
    alt: 'Ojo de bife madurado a la brasa',
  },
  pescaDelDia: {
    url: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80',
    alt: 'Pesca del día grillada con limón y oliva',
  },
  sorrentinos: {
    url: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=80',
    alt: 'Pasta artesanal con salsa de tomates asados',
  },
  coliflorAsada: {
    url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80',
    alt: 'Coliflor entera asada sobre crema de tahini',
  },
  milanesa: {
    url: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=900&q=80',
    alt: 'Milanesa de bife angosto crocante',
  },

  // Guarniciones
  papasRotas: {
    url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=80',
    alt: 'Papas rotas crocantes con romero y alioli',
  },
  ensaladaVerde: {
    url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
    alt: 'Ensalada de hojas tiernas, palta y semillas',
  },

  // Picadas
  tablaQuesos: {
    url: 'https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=900&q=80',
    alt: 'Tabla artesanal de quesos y charcutería',
  },
  hummusPita: {
    url: 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=900&q=80',
    alt: 'Hummus cremoso con aceite de oliva y pan pita',
  },
  aceitunasAlmendras: {
    url: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&w=900&q=80',
    alt: 'Aceitunas marinadas y almendras ahumadas',
  },

  // Bebidas
  negroni: {
    url: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80',
    alt: 'Negroni de la casa con piel de naranja',
  },
  malbec: {
    url: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=80',
    alt: 'Copa de Malbec Reserva de altura',
  },
  limonadaRomero: {
    url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
    alt: 'Limonada fresca con romero y jengibre',
  },
  ginTonica: {
    url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=80',
    alt: 'Gin & Tónica botánico con pomelo rosado',
  },

  // Postres
  flanCasero: {
    url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
    alt: 'Flan casero de campo con dulce de leche',
  },
  volcanChocolate: {
    url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80',
    alt: 'Volcán tibio de chocolate amargo',
  },
  heladoOliva: {
    url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80',
    alt: 'Helado artesanal de crema con oliva y sal marina',
  },

  // Combos
  comboCenaPareja: {
    url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
    alt: 'Combo cena para dos con principales y vino',
  },
  comboMesaAmigos: {
    url: 'https://images.unsplash.com/photo-1529543544282-ea669407fca3?auto=format&fit=crop&w=900&q=80',
    alt: 'Mesa completa para compartir entre amigos',
  },
  comboBarraTragos: {
    url: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=80',
    alt: 'Tragos de autor y tabla para la barra',
  },
  comboSunsetBarra: {
    url: 'https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=900&q=80',
    alt: '2x1 de aperitivos y snacks de barra',
  },
  comboMediodia: {
    url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    alt: 'Menú completo con bebida sin alcohol',
  },
  comboWeekend: {
    url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80',
    alt: 'Experiencia de fin de semana en Brasa & Oliva',
  },

  // Desayunos y meriendas
  tostonPalta: {
    url: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80',
    alt: 'Tostón de masa madre con palta y huevo poché',
  },
  desayunoCampo: {
    url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
    alt: 'Desayuno completo con café de especialidad y tostadas',
  },
  meriendaCompartir: {
    url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
    alt: 'Merienda artesanal con panadería fresca para compartir',
  },
  croissantCafe: {
    url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80',
    alt: 'Croissant de manteca recién horneado con café',
  },
};
