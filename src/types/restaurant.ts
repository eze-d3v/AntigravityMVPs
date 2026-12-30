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
  | 'comboWeekend'
  | 'tostonPalta'
  | 'desayunoCampo'
  | 'meriendaCompartir'
  | 'croissantCafe';

export type MenuGroup =
  | 'platos'
  | 'bebidas'
  | 'postres'
  | 'desayunos'
  | 'meriendas';

export type MenuCategory =
  | 'entradas'
  | 'principales'
  | 'guarniciones'
  | 'picadas'
  | 'bebidas'
  | 'postres'
  | 'desayunos'
  | 'meriendas';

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
  /** Subcategoría interna/editorial (ej: "Tragos de autor", "Carnes y brasas") */
  subcategoria?: string;
  /** Zonas/vistas donde aparece este producto (una sola base de menú) */
  zonas: MenuZona[];
  etiquetas: DietaryTag[];
  imagenKey: MediaKey;
  disponible: boolean;
  /** Tope opcional de stock por pedido (si se omite usa config.delivery.maxStockPorItemDefault) */
  stockMax?: number;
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
  /** Código usado en la URL del QR: `/?mesa=<numero>` */
  numero: string;
  /** Nombre visible en la tarjeta y en la cabecera de la mesa (ej: "Mesa 1", "Patio 2") */
  etiqueta: string;
  capacidad: number;
  zona: ReservaZona;
  activa: boolean;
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

export type OrderMode = 'table_qr' | 'bar_qr' | 'delivery' | 'pickup';

export type PaymentStatus =
  | 'pending'
  | 'transfer_pending'
  | 'transfer_confirmed'
  | 'paid';

export interface CartItem {
  itemId: string;
  nombre: string;
  precioUnitario: number;
  /** Puede ser 0 cuando está pendiente de confirmación de baja (`pendingRemoval`) */
  cantidad: number;
  imagenKey: MediaKey;
  esCombo?: boolean;
  notas?: string;
  pendingRemoval?: boolean;
  stockMax?: number;
}

export type TipoEntrega =
  | 'mesa'
  | 'barra'
  | 'delivery'
  | 'retiro'
  | 'comer_en_local';

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia';

/** Pedidos remotos o por encargo aceptan exclusivamente transferencia bancaria previa */
export type RemoteMetodoPago = 'transferencia';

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
  orderMode?: OrderMode;
  mesaId?: string;
  horaExacta?: string;
  scheduledDate?: string;
  scheduledSlot?: string;
  clienteNombre?: string;
  clienteTelefono?: string;
  direccionEnvio?: string;
  direccionReferencia?: string;
  direccionLat?: number;
  direccionLng?: number;
  direccionMapsUrl?: string;
  notas?: string;
  items: PedidoItem[];
  subtotal: number;
  costoEnvio: number;
  recargoEnvio?: number;
  total: number;
  metodoPago: MetodoPago;
  paymentStatus?: PaymentStatus;
  requiereFactura?: boolean;
  transferenciaConfirmada?: boolean;
  estado: EstadoPedido;
  createdAt: string;
}

export interface CheckoutDraft {
  orderMode: 'delivery' | 'pickup';
  clienteNombre: string;
  clienteTelefono: string;
  direccionEnvio: string;
  direccionReferencia?: string;
  direccionLat?: number;
  direccionLng?: number;
  direccionMapsUrl?: string;
  notas: string;
  scheduledDate: string;
  scheduledSlot: string;
  metodoPago: RemoteMetodoPago;
  transferenciaConfirmada: boolean;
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
  /** Intervalo de franjas horarias programables en minutos (fallback: 15) */
  slotIntervalMin?: 15 | 30;
  /** Días máximos hacia adelante para programar pedidos (fallback: 7) */
  diasAnticipacionMax?: number;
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
  /** Recargo opcional para delivery/empaque (fallback: 0) */
  recargoEnvio?: number;
  /** Tope de stock por ítem si el producto no define `stockMax` (fallback: 20) */
  maxStockPorItemDefault?: number;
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
  /** Coordenadas centrales del local para Google Maps (fallback por defecto) */
  ubicacion?: { lat: number; lng: number };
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
  grupo?: MenuGroup | 'todos';
  categoria: MenuCategory | 'todas';
  etiquetas: DietaryTag[];
  ocultarAgotados: boolean;
}
