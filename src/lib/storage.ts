import type { CartItem, CheckoutDraft } from '@/types/restaurant';

export const STORAGE_KEYS = {
  config: 'bo_config_v1',
  menu: 'bo_menu_v1',
  menuDmMigrated: 'bo_menu_dm_v1',
  combos: 'bo_combos_v1',
  pedidos: 'bo_pedidos_v1',
  mesas: 'bo_mesas_v1',
  clientes: 'bo_clientes_v1',
  llamados: 'bo_llamados_v1',
  cart: 'bo_cart_v1',
  cartPendingRemoval: 'bo_cart_pending_removal_v1',
  checkoutDraft: 'bo_checkout_draft_v1',
  filters: 'bo_filters_v1',
  themePref: 'bo_theme_pref_v1',
  waiterCooldown: 'bo_waiter_cooldown_v1',
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar cuotas llenas o modo privado restrictivo
  }
}

export function removeFromStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignorar restricciones de almacenamiento
  }
}

/**
 * Carga el carrito y reconcilia ítems en cantidad 0 / pendientes de baja.
 */
export function loadCartState(): CartItem[] {
  const savedCart = loadFromStorage<CartItem[]>(STORAGE_KEYS.cart, []);
  const pendingIds = new Set(
    loadFromStorage<string[]>(STORAGE_KEYS.cartPendingRemoval, [])
  );
  if (!Array.isArray(savedCart)) return [];

  return savedCart
    .filter((item) => item && typeof item.itemId === 'string')
    .map((item) => {
      const safeQty =
        Number.isFinite(item.cantidad) && item.cantidad >= 0
          ? Math.floor(item.cantidad)
          : 0;
      const isPending = Boolean(item.pendingRemoval) || safeQty === 0 || pendingIds.has(item.itemId);
      if (isPending && safeQty === 0) {
        return { ...item, cantidad: 0, pendingRemoval: true };
      }
      if (pendingIds.has(item.itemId)) {
        return { ...item, cantidad: 0, pendingRemoval: true };
      }
      return { ...item, cantidad: safeQty, pendingRemoval: false };
    });
}

/**
 * Persiste el carrito y la lista explícita de ítems pendientes de baja.
 */
export function saveCartState(cart: CartItem[]): void {
  saveToStorage(STORAGE_KEYS.cart, cart);
  const pendingIds = cart
    .filter((item) => item.pendingRemoval || item.cantidad <= 0)
    .map((item) => item.itemId);
  saveToStorage(STORAGE_KEYS.cartPendingRemoval, pendingIds);
}

export function loadCheckoutDraft(fallback: CheckoutDraft): CheckoutDraft {
  const saved = loadFromStorage<Partial<CheckoutDraft>>(
    STORAGE_KEYS.checkoutDraft,
    {}
  );
  return {
    orderMode:
      saved.orderMode === 'delivery' || saved.orderMode === 'pickup'
        ? saved.orderMode
        : fallback.orderMode,
    clienteNombre:
      typeof saved.clienteNombre === 'string'
        ? saved.clienteNombre
        : fallback.clienteNombre,
    clienteTelefono:
      typeof saved.clienteTelefono === 'string'
        ? saved.clienteTelefono
        : fallback.clienteTelefono,
    direccionEnvio:
      typeof saved.direccionEnvio === 'string'
        ? saved.direccionEnvio
        : fallback.direccionEnvio,
    direccionReferencia:
      typeof saved.direccionReferencia === 'string'
        ? saved.direccionReferencia
        : fallback.direccionReferencia,
    direccionLat:
      typeof saved.direccionLat === 'number' &&
      Number.isFinite(saved.direccionLat)
        ? saved.direccionLat
        : undefined,
    direccionLng:
      typeof saved.direccionLng === 'number' &&
      Number.isFinite(saved.direccionLng)
        ? saved.direccionLng
        : undefined,
    direccionMapsUrl:
      typeof saved.direccionMapsUrl === 'string'
        ? saved.direccionMapsUrl
        : undefined,
    notas: typeof saved.notas === 'string' ? saved.notas : fallback.notas,
    scheduledDate:
      typeof saved.scheduledDate === 'string'
        ? saved.scheduledDate
        : fallback.scheduledDate,
    scheduledSlot:
      typeof saved.scheduledSlot === 'string'
        ? saved.scheduledSlot
        : fallback.scheduledSlot,
    metodoPago: 'transferencia',
    transferenciaConfirmada: Boolean(saved.transferenciaConfirmada),
  };
}

export function saveCheckoutDraft(draft: CheckoutDraft): void {
  saveToStorage(STORAGE_KEYS.checkoutDraft, {
    ...draft,
    metodoPago: 'transferencia',
  });
}

export function clearCheckoutDraft(): void {
  removeFromStorage(STORAGE_KEYS.checkoutDraft);
}
