import type {
  ClienteCRM,
  FaqItem,
  MetodoPago,
  PedidoItem,
  ReservaZona,
  RestaurantConfig,
  TipoEntrega,
} from '@/types/restaurant';
import { formatPrice } from './format';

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
  horaExacta?: string;
  clienteNombre?: string;
  direccionEnvio?: string;
  notas?: string;
  items: PedidoItem[];
  subtotal: number;
  costoEnvio: number;
  total: number;
  metodoPago: MetodoPago;
  transferenciaConfirmada?: boolean;
}

const ENTREGA_LABEL: Record<TipoEntrega, string> = {
  mesa: 'Consumo en Mesa',
  barra: 'Consumo en Barra',
  delivery: 'Delivery',
  retiro: 'Retiro (Take Away)',
  comer_en_local: 'Comer en el local (encargo previo)',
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
  const lines = [
    `*Nuevo Pedido — ${config.nombre}*`,
    `━━━━━━━━━━━━━━━━`,
    `• Modalidad: ${ENTREGA_LABEL[order.tipoEntrega]}`,
  ];

  if (order.horaExacta) {
    lines.push(`• Horario exacto: ${order.horaExacta} hs`);
  }
  if (order.clienteNombre?.trim()) {
    lines.push(`• Nombre: ${order.clienteNombre.trim()}`);
  }
  if (order.tipoEntrega === 'delivery' && order.direccionEnvio?.trim()) {
    lines.push(`• Dirección: ${order.direccionEnvio.trim()}`);
  }

  lines.push('', '*Detalle:*');
  for (const item of order.items) {
    const lineTotal = formatPrice(item.precioUnitario * item.cantidad);
    lines.push(`  ${item.cantidad}x ${item.nombre} — ${lineTotal}`);
  }

  lines.push('', `• Subtotal: ${formatPrice(order.subtotal)}`);
  if (order.tipoEntrega === 'delivery') {
    lines.push(
      `• Envío: ${
        order.costoEnvio === 0 ? 'GRATIS' : formatPrice(order.costoEnvio)
      }`
    );
  }
  lines.push(`*• Total estimado: ${formatPrice(order.total)}*`);
  lines.push(`• Medio de pago: ${PAGO_LABEL[order.metodoPago]}`);

  if (order.metodoPago === 'transferencia') {
    lines.push(
      '',
      `*Pago por transferencia previa:*`,
      `Alias: ${config.transferencia.alias}`,
      `Titular: ${config.transferencia.titular}`,
      order.transferenciaConfirmada
        ? 'Confirmo que realizaré/adjuntaré el comprobante antes de comenzar la preparación.'
        : 'Por favor confirmame disponibilidad para transferir y enviar el comprobante.'
    );
  }

  if (order.notas?.trim()) {
    lines.push('', `• Notas: ${order.notas.trim()}`);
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
