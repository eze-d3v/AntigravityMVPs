export const STORAGE_KEYS = {
  config: 'bo_config_v1',
  menu: 'bo_menu_v1',
  combos: 'bo_combos_v1',
  pedidos: 'bo_pedidos_v1',
  clientes: 'bo_clientes_v1',
  llamados: 'bo_llamados_v1',
  cart: 'bo_cart_v1',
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
