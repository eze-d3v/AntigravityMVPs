import { DEFAULT_CONFIG } from '@/data/config';
import type {
  DatosTransferencia,
  MetodoPago,
  OrderMode,
  RestaurantConfig,
  TipoEntrega,
} from '@/types/restaurant';

// ============================================================================
// VALIDACIONES DE CHECKOUT (Puras, reutilizables en drawer y modal guiado)
// ============================================================================

const NAME_DISALLOWED_GLOBAL = /[^\p{L}\s'-]/gu;
const NAME_VALID_FULL = /^[\p{L}\s'-]+$/u;
const UNICODE_LETTER_GLOBAL = /\p{L}/gu;

export interface SanitizeResult {
  value: string;
  blockedInvalid: boolean;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Permite solo letras (incluye tildes y ñ), espacios, apóstrofes y guiones.
 */
export function sanitizeNameInput(raw: string): SanitizeResult {
  const cleaned = raw.replace(NAME_DISALLOWED_GLOBAL, '');
  return {
    value: cleaned,
    blockedInvalid: cleaned.length !== raw.length,
  };
}

export function validateCustomerName(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Ingresá tu nombre.' };
  }
  if (!NAME_VALID_FULL.test(trimmed)) {
    return {
      valid: false,
      error: 'Solo se permiten letras, tildes, ñ, espacios, apóstrofes o guiones.',
    };
  }
  const lettersCount = (trimmed.match(UNICODE_LETTER_GLOBAL) ?? []).length;
  if (trimmed.length < 2 || lettersCount < 2) {
    return { valid: false, error: 'El nombre debe tener al menos 2 letras.' };
  }
  return { valid: true };
}

/**
 * Permite únicamente dígitos (0-9).
 */
export function sanitizePhoneInput(raw: string): SanitizeResult {
  const cleaned = raw.replace(/\D/g, '');
  return {
    value: cleaned,
    blockedInvalid: cleaned.length !== raw.length,
  };
}

export function validateCustomerPhone(raw: string): ValidationResult {
  const digits = raw.replace(/\D/g, '');
  if (!digits) {
    return { valid: false, error: 'Ingresá tu teléfono o WhatsApp.' };
  }
  if (digits !== raw) {
    return { valid: false, error: 'Ingresá solo números (sin espacios ni símbolos).' };
  }
  if (digits.length < 8) {
    return { valid: false, error: 'Mínimo 8 dígitos.' };
  }
  if (digits.length > 15) {
    return { valid: false, error: 'Máximo 15 dígitos.' };
  }
  return { valid: true };
}

export function validateDeliveryAddress(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Ingresá la dirección de entrega.' };
  }
  if (trimmed.length < 5) {
    return { valid: false, error: 'La dirección es demasiado corta.' };
  }
  return { valid: true };
}

// ============================================================================
// GENERADOR DE FECHAS Y FRANJAS HORARIAS (15 / 30 min + cruce de medianoche)
// ============================================================================

export interface ScheduleDateOption {
  iso: string;
  label: string;
  isOpenDay: boolean;
}

export interface ScheduleSlotOption {
  value: string;
  label: string;
  isAfterMidnight: boolean;
}

export interface ScheduleSlotsResult {
  isOpenDay: boolean;
  prepMarginMin: number;
  intervalMin: 15 | 30;
  slots: ScheduleSlotOption[];
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const date = new Date(y, m, d, 0, 0, 0, 0);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutesHHMM(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const hh = String(Math.floor(norm / 60)).padStart(2, '0');
  const mm = String(norm % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function roundUpToInterval(minutes: number, interval: number): number {
  return Math.ceil(minutes / interval) * interval;
}

export function formatIsoDateDisplay(iso: string): string {
  const parsed = parseLocalIsoDate(iso);
  if (!parsed) return iso;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  return `${d}/${m}/${y}`;
}

export function getAvailableDates(
  config: RestaurantConfig,
  now: Date = new Date()
): ScheduleDateOption[] {
  const maxDays = Math.max(1, Math.min(30, config.horarios.diasAnticipacionMax ?? 7));
  const openDays = config.horarios.diasAbiertos ?? [0, 1, 2, 3, 4, 5, 6];
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const monthNames = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];

  const options: ScheduleDateOption[] = [];
  for (let i = 0; i < maxDays; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const iso = toLocalIsoDate(d);
    const isOpenDay = openDays.includes(d.getDay());
    const label =
      i === 0
        ? `Hoy (${d.getDate()} ${monthNames[d.getMonth()]})`
        : i === 1
        ? `Mañana (${d.getDate()} ${monthNames[d.getMonth()]})`
        : `${dayNames[d.getDay()]} ${d.getDate()} ${monthNames[d.getMonth()]}`;
    options.push({ iso, label, isOpenDay });
  }
  return options;
}

/**
 * Genera franjas de 15 o 30 min desde `config.horarios`:
 * - Respeta días abiertos/cerrados (`diasAbiertos`).
 * - Soporta cruce de medianoche (ej: 19:00 → 01:00).
 * - Si la fecha es hoy, filtra horarios pasados + margen de preparación.
 */
export function generateAvailableSlots(
  config: RestaurantConfig,
  dateIso: string,
  mode: 'delivery' | 'pickup',
  now: Date = new Date()
): ScheduleSlotsResult {
  const intervalMin: 15 | 30 =
    config.horarios.slotIntervalMin === 30 ? 30 : 15;
  const prepMarginMin =
    mode === 'delivery'
      ? Math.max(0, config.delivery.tiempoEstimadoMin || 35)
      : Math.max(0, config.demoraEstimadaMin || 20);

  const selectedDate = parseLocalIsoDate(dateIso);
  if (!selectedDate) {
    return { isOpenDay: false, prepMarginMin, intervalMin, slots: [] };
  }

  const todayIso = toLocalIsoDate(now);
  const isToday = dateIso === todayIso;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const minAllowedToday = roundUpToInterval(nowMin + prepMarginMin, intervalMin);

  const openDays = config.horarios.diasAbiertos ?? [0, 1, 2, 3, 4, 5, 6];
  const isOpenDay = openDays.includes(selectedDate.getDay());
  const prevDay = (selectedDate.getDay() + 6) % 7;
  const wasPrevDayOpen = openDays.includes(prevDay);

  const rawMinutes: { min: number; isAfterMidnight: boolean }[] = [];
  const seen = new Set<string>();

  const pushMinute = (min: number, isAfterMidnight: boolean) => {
    const value = formatMinutesHHMM(min);
    if (seen.has(value)) return;
    seen.add(value);
    rawMinutes.push({ min, isAfterMidnight });
  };

  // Franja de madrugada remanente de la noche anterior (solo si es hoy y ayer abrió)
  const nightOpen = toMinutes(config.horarios.noche.apertura);
  const nightClose = toMinutes(config.horarios.noche.cierre);
  const nightCrossesMidnight = nightClose < nightOpen;

  if (isToday && nightCrossesMidnight && wasPrevDayOpen && nowMin <= nightClose) {
    for (let m = minAllowedToday; m <= nightClose; m += intervalMin) {
      pushMinute(m, true);
    }
  }

  if (isOpenDay) {
    const franjas = [config.horarios.mediodia, config.horarios.noche];
    for (const franja of franjas) {
      if (!franja?.apertura || !franja?.cierre) continue;
      const open = toMinutes(franja.apertura);
      const close = toMinutes(franja.cierre);
      const end = close < open ? close + 1440 : close;

      const startAt = roundUpToInterval(open, intervalMin);
      for (let m = startAt; m <= end; m += intervalMin) {
        if (isToday && m < minAllowedToday) continue;
        pushMinute(m, m >= 1440);
      }
    }
  }

  const slots: ScheduleSlotOption[] = rawMinutes.map(({ min, isAfterMidnight }) => {
    const hhmm = formatMinutesHHMM(min);
    return {
      value: hhmm,
      label: isAfterMidnight ? `${hhmm} (+1)` : hhmm,
      isAfterMidnight,
    };
  });

  return { isOpenDay, prepMarginMin, intervalMin, slots };
}

// ============================================================================
// REGLA DE MEDIOS DE PAGO SEGÚN CONTEXTO
// Pedidos remotos o por encargo (delivery, pickup o programados) aceptan
// EXCLUSIVAMENTE transferencia bancaria previa.
// ============================================================================

export interface PaymentContextInput {
  orderMode?: OrderMode;
  tipoEntrega?: TipoEntrega;
  scheduledDate?: string;
  scheduledSlot?: string;
}

export function isRemoteOrAdvanceOrder(ctx: PaymentContextInput): boolean {
  if (ctx.orderMode === 'delivery' || ctx.orderMode === 'pickup') return true;
  if (
    ctx.tipoEntrega === 'delivery' ||
    ctx.tipoEntrega === 'retiro' ||
    ctx.tipoEntrega === 'comer_en_local'
  ) {
    return true;
  }
  if (Boolean(ctx.scheduledDate?.trim() || ctx.scheduledSlot?.trim())) {
    return true;
  }
  return false;
}

export function getAllowedPaymentMethods(ctx: PaymentContextInput): MetodoPago[] {
  if (isRemoteOrAdvanceOrder(ctx)) {
    return ['transferencia'];
  }
  return ['efectivo', 'tarjeta', 'transferencia'];
}

export function normalizePaymentMethodForContext(
  method: MetodoPago | undefined,
  ctx: PaymentContextInput
): MetodoPago {
  if (isRemoteOrAdvanceOrder(ctx)) {
    return 'transferencia';
  }
  if (
    method === 'efectivo' ||
    method === 'tarjeta' ||
    method === 'transferencia'
  ) {
    return method;
  }
  return 'efectivo';
}

export function getSafeTransferDetails(
  config: RestaurantConfig
): DatosTransferencia {
  const fb = DEFAULT_CONFIG.transferencia;
  const raw = config.transferencia;
  return {
    alias: raw?.alias?.trim() || fb.alias,
    cbu: raw?.cbu?.trim() || fb.cbu,
    titular: raw?.titular?.trim() || fb.titular,
    banco: raw?.banco?.trim() || fb.banco,
  };
}
