import type {
  ClienteCRM,
  FaqItem,
  MetodoPago,
  OrderMode,
  PaymentStatus,
  PedidoItem,
  ReservaZona,
  RestaurantConfig,
  TipoEntrega,
} from '@/types/restaurant';
import {
  formatIsoDateDisplay,
  getSafeTransferDetails,
  isRemoteOrAdvanceOrder,
  normalizePaymentMethodForContext,
} from './checkout';
import { formatPrice } from './format';
import {
  buildGoogleMapsAddressUrl,
  buildGoogleMapsPinUrl,
} from './maps';

export function buildWhatsAppUrl(phone: string, text: string): string {
  const cleanPhone = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

export interface ReservaPayload {
  fecha: string;
  hora: string;
  personas: number;
  zona: ReservaZona;
  nombre: string;
  nota?: string;
}

export function formatReservaWhatsApp(
  data: ReservaPayload,
  config: RestaurantConfig
): string {
  const lines = [
    `*Nueva Reserva — ${config.nombre}*`,
    `━━━━━━━━━━━━━━━━`,
    `• Nombre: ${data.nombre || 'Sin especificar'}`,
    `• Fecha: ${data.fecha}`,
    `• Hora: ${data.hora}`,
    `• Personas: ${data.personas}`,
    `• Zona preferida: ${data.zona}`,
  ];
  if (data.nota?.trim()) {
    lines.push(`• Nota: ${data.nota.trim()}`);
  }
  lines.push('', '¿Me confirman disponibilidad? ¡Gracias!');
  return lines.join('\n');
}

export interface PedidoWhatsAppPayload {
  tipoEntrega: TipoEntrega;
  orderMode?: OrderMode;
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
  transferenciaConfirmada?: boolean;
}

const ENTREGA_LABEL: Record<TipoEntrega, string> = {
  mesa: 'Consumo en Mesa (QR)',
  barra: 'Consumo en Barra (QR)',
  delivery: 'Delivery',
  retiro: 'Retiro en local (Take Away)',
  comer_en_local: 'Comer en el local (encargo previo)',
};

const ORDER_MODE_LABEL: Record<OrderMode, string> = {
  table_qr: 'Consumo en Mesa (QR)',
  bar_qr: 'Consumo en Barra (QR)',
  delivery: 'Delivery',
  pickup: 'Retiro en local (Take Away)',
};

const PAGO_LABEL: Record<MetodoPago, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta / POS',
  transferencia: 'Transferencia bancaria',
};

export function formatPedidoWhatsApp(
  order: PedidoWhatsAppPayload,
  config: RestaurantConfig
): string {
  const modeLabel = order.orderMode
    ? ORDER_MODE_LABEL[order.orderMode]
    : ENTREGA_LABEL[order.tipoEntrega];

  const isDelivery =
    order.orderMode === 'delivery' || order.tipoEntrega === 'delivery';
  const isQrInVenue =
    order.orderMode === 'table_qr' ||
    order.orderMode === 'bar_qr' ||
    order.tipoEntrega === 'mesa' ||
    order.tipoEntrega === 'barra';
  const isRemote = isRemoteOrAdvanceOrder(order);
  const resolvedMethod = normalizePaymentMethodForContext(
    order.metodoPago,
    order
  );

  const lines = [
    `*Nuevo Pedido — ${config.nombre}*`,
    `━━━━━━━━━━━━━━━━`,
    `• Modalidad: ${modeLabel}`,
  ];

  if (isRemote) {
    lines.push('• Condición: Encargo con pago exclusivo por transferencia previa');
  }

  if (!isQrInVenue) {
    if (order.scheduledDate && order.scheduledSlot) {
      lines.push(
        `• Programado para: ${formatIsoDateDisplay(order.scheduledDate)} · ${order.scheduledSlot} hs`
      );
    } else if (order.horaExacta) {
      lines.push(`• Horario exacto: ${order.horaExacta} hs`);
    }
    if (order.clienteNombre?.trim()) {
      lines.push(`• Nombre: ${order.clienteNombre.trim()}`);
    }
    if (order.clienteTelefono?.trim()) {
      lines.push(`• Teléfono/WhatsApp: ${order.clienteTelefono.trim()}`);
    }
    if (isDelivery && order.direccionEnvio?.trim()) {
      const refText = order.direccionReferencia?.trim()
        ? ` (${order.direccionReferencia.trim()})`
        : '';
      lines.push(`• Dirección: ${order.direccionEnvio.trim()}${refText}`);
      const hasPin =
        typeof order.direccionLat === 'number' &&
        typeof order.direccionLng === 'number';
      const mapsLink =
        order.direccionMapsUrl?.trim() ||
        (hasPin
          ? buildGoogleMapsPinUrl(order.direccionLat!, order.direccionLng!)
          : buildGoogleMapsAddressUrl(order.direccionEnvio));
      lines.push(`• Google Maps: ${mapsLink}`);
    }
  }

  lines.push('', '*Detalle:*');
  const activeItems = order.items.filter((item) => item.cantidad > 0);
  for (const item of activeItems) {
    const lineTotal = formatPrice(item.precioUnitario * item.cantidad);
    lines.push(`  ${item.cantidad}x ${item.nombre} — ${lineTotal}`);
    if (item.notas?.trim()) {
      lines.push(`     ↳ Aclaración: ${item.notas.trim()}`);
    }
  }

  lines.push('', `• Subtotal: ${formatPrice(order.subtotal)}`);
  if (isDelivery && order.costoEnvio > 0) {
    lines.push(`• Envío: ${formatPrice(order.costoEnvio)}`);
  }
  if (order.recargoEnvio && order.recargoEnvio > 0) {
    lines.push(`• Recargo: ${formatPrice(order.recargoEnvio)}`);
  }
  lines.push(`*• Total estimado: ${formatPrice(order.total)}*`);
  lines.push(
    `• Medio de pago: ${
      isRemote ? 'Transferencia bancaria previa' : PAGO_LABEL[resolvedMethod]
    }`
  );

  if (isRemote || resolvedMethod === 'transferencia') {
    const transfer = getSafeTransferDetails(config);
    const confirmed =
      order.transferenciaConfirmada ||
      order.paymentStatus === 'transfer_confirmed';
    lines.push(
      '',
      `*Pago por transferencia previa:*`,
      `Alias: ${transfer.alias}`,
      `CBU/CVU: ${transfer.cbu}`,
      `Titular: ${transfer.titular}`,
      `Banco: ${transfer.banco}`,
      `Estado: ${
        confirmed
          ? 'Confirmado — adjunto comprobante por WhatsApp antes de comenzar la preparación.'
          : 'Pendiente de confirmación de comprobante antes de preparar.'
      }`
    );
  }

  if (order.notas?.trim()) {
    lines.push('', `• Aclaraciones generales: ${order.notas.trim()}`);
  }

  return lines.join('\n');
}

export function formatFaqWhatsApp(faq: FaqItem, config: RestaurantConfig): string {
  return `Hola ${config.nombre}! Quería consultar por: ${faq.pregunta}`;
}

export function formatPromoClienteWhatsApp(
  cliente: ClienteCRM,
  config: RestaurantConfig
): string {
  const firstName = cliente.nombre.split(' ')[0];
  return [
    `Hola ${firstName}! Te escribimos desde *${config.nombre}*.`,
    cliente.frecuente
      ? `¡Gracias por ser cliente frecuente (${cliente.visitas} visitas)! Tenemos un beneficio especial en tu próxima visita.`
      : `Te esperamos pronto con nuestra carta renovada y promos de temporada.`,
    `¿Querés que te reservemos mesa?`,
  ].join(' ');
}
