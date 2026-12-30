// ============================================================================
// CONTRATO DE DATOS UNIFICADO — Ver SPEC_RESTAURANTE.md
// ============================================================================

export type MediaKey =
  | 'hero'
  | 'historia'
  | 'ambienteBarra'
  | 'provoleta'
  | 'empanadas'
  | 'burrata'
  | 'ojoDeBife'
  | 'pescaDelDia'
  | 'sorrentinos'
  | 'coliflorAsada'
  | 'milanesa'
  | 'papasRotas'
  | 'ensaladaVerde'
  | 'tablaQuesos'
  | 'hummusPita'
  | 'aceitunasAlmendras'
  | 'negroni'
  | 'malbec'
  | 'limonadaRomero'
  | 'ginTonica'
  | 'flanCasero'
  | 'volcanChocolate'
  | 'heladoOliva'
  | 'comboCenaPareja'
  | 'comboMesaAmigos'
  | 'comboBarraTragos'
  | 'comboSunsetBarra'
  | 'comboMediodia'
  | 'comboWeekend';

export type MenuCategory =
  | 'entradas'
  | 'principales'
  | 'guarniciones'
  | 'picadas'
  | 'bebidas'
  | 'postres';

export type DietaryTag =
  | 'Vegano'
  | 'Sin TACC'
  | 'Sin alcohol'
  | 'Para compartir';

export type MenuZona = 'salon' | 'barra' | 'delivery';

export type PerfilSabor = 'fresco' | 'intenso' | 'dulce' | 'clasico';

export interface MenuItem {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: MenuCategory;
  /** Zonas/vistas donde aparece este producto (una sola base de menú) */
  zonas: MenuZona[];
  etiquetas: DietaryTag[];
  imagenKey: MediaKey;
  disponible: boolean;
  tiempoPrepMin?: number;
  destacado?: boolean;
  /** IDs de platos/bebidas sugeridos al abrir el detalle (maridajes / picadas) */
  maridajeIds?: string[];
  perfilSabor?: PerfilSabor;
}

export type ZonaTipo = 'general' | 'mesa' | 'barra';

export type ReservaZona = 'Patio/Vereda' | 'Salón' | 'Barra';

export interface ComboOffer {
  id: string;
  titulo: string;
  subtitulo: string;
  precio: number;
  precioOriginal: number;
  contexto: ZonaTipo;
  imagenKey: MediaKey;
  itemIds: string[];
  etiquetas: DietaryTag[];
  badge: string;
  disponible: boolean;
}

export interface Mesa {
  id: string;
  etiqueta: string;
  capacidad: number;
  zona: ReservaZona;
}

export interface QrContext {
  tipo: ZonaTipo;
  mesaId?: string;
  label: string;
}

export interface LlamadoMozo {
  id: string;
  mesaId: string;
  motivo: string;
  createdAt: string;
  resuelto: boolean;
}

export interface EncargadoStaff {
  email: string;
  nombre: string;
  addedByUid: string;
  createdAt: string;
}

export interface CartItem {
  itemId: string;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  imagenKey: MediaKey;
  esCombo?: boolean;
  notas?: string;
}

export type TipoEntrega =
  | 'mesa'
  | 'barra'
  | 'delivery'
  | 'retiro'
  | 'comer_en_local';

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia';

export type EstadoPedido =
  | 'nuevo'
  | 'en_preparacion'
  | 'listo'
  | 'entregado'
  | 'cerrado';

export interface PedidoItem {
  itemId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  notas?: string;
}

export interface Pedido {
  id: string;
  codigo: string;
  tipoEntrega: TipoEntrega;
  mesaId?: string;
  horaExacta?: string;
  clienteNombre?: string;
  clienteTelefono?: string;
  direccionEnvio?: string;
  notas?: string;
  items: PedidoItem[];
  subtotal: number;
  costoEnvio: number;
  total: number;
  metodoPago: MetodoPago;
  requiereFactura?: boolean;
  transferenciaConfirmada?: boolean;
  estado: EstadoPedido;
  createdAt: string;
}

export interface ClienteCRM {
  id: string;
  nombre: string;
  contacto: string;
  visitas: number;
  ultimaVisita: string;
  notaPreferencia?: string;
  frecuente: boolean;
}

export interface HorarioFranja {
  apertura: string; // HH:mm
  cierre: string;   // HH:mm (puede ser menor que apertura si cruza medianoche)
}

export interface HorarioConfig {
  diasAbiertos: number[]; // 0=Dom, 1=Lun ... 6=Sab
  mediodia: HorarioFranja;
  noche: HorarioFranja;
  textoResumen: string;
}

export interface TemaConfig {
  horaInicioClaro: number;  // ej: 7 (07:00)
  horaInicioOscuro: number; // ej: 20 (20:00)
}

export interface DatosTransferencia {
  alias: string;
  cbu: string;
  titular: string;
  banco: string;
}

export interface DeliveryConfig {
  costoEnvio: number;
  envioGratisDesde: number;
  tiempoEstimadoMin: number;
}

export interface ZonaQrConfig {
  titulo: string;
  subtitulo: string;
  ctaPrincipal: string;
}

export interface FaqItem {
  id: string;
  pregunta: string;
  respuesta: string;
  palabraClave: string;
}

export interface RestaurantConfig {
  nombre: string;
  tagline: string;
  descripcionCorta: string;
  historia: string;
  direccion: string;
  /** Número internacional sin + ni espacios. Ej: 5491155550199 */
  whatsappNumero: string;
  /** Enlace directo para dejar reseñas en Google */
  googleReviewUrl: string;
  demoraEstimadaMin: number;
  forzarEstado: 'auto' | 'abierto' | 'cerrado';
  horarios: HorarioConfig;
  tema: TemaConfig;
  delivery: DeliveryConfig;
  transferencia: DatosTransferencia;
  zonasQr: {
    mesa: ZonaQrConfig;
    barra: ZonaQrConfig;
  };
  faqs: FaqItem[];
}

export type ThemePreference = 'auto' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface MenuFilters {
  categoria: MenuCategory | 'todas';
  etiquetas: DietaryTag[];
  ocultarAgotados: boolean;
}
