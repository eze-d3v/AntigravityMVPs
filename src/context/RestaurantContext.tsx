'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_CONFIG } from '@/data/config';
import { INITIAL_COMBOS, INITIAL_MENU } from '@/data/menu';
import { INITIAL_CLIENTES, INITIAL_MESAS, INITIAL_PEDIDOS } from '@/data/seed';
import {
  generateAvailableSlots,
  isRemoteOrAdvanceOrder,
  normalizePaymentMethodForContext,
  type ScheduleSlotsResult,
} from '@/lib/checkout';
import {
  buildGoogleMapsAddressUrl,
  buildGoogleMapsPinUrl,
} from '@/lib/maps';
import { getTodayIsoDate } from '@/lib/format';
import { resolveThemeForTime } from '@/lib/status';
import {
  clearCheckoutDraft,
  loadCartState,
  loadCheckoutDraft,
  loadFromStorage,
  saveCartState,
  saveCheckoutDraft,
  saveToStorage,
  STORAGE_KEYS,
} from '@/lib/storage';
import type {
  CartItem,
  CheckoutDraft,
  ClienteCRM,
  ComboOffer,
  EstadoPedido,
  LlamadoMozo,
  MenuFilters,
  MenuItem,
  Mesa,
  MetodoPago,
  OrderMode,
  PaymentStatus,
  Pedido,
  ReservaZona,
  ResolvedTheme,
  RestaurantConfig,
  ThemePreference,
  TipoEntrega,
} from '@/types/restaurant';

interface SubmitPedidoInput {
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
  metodoPago: MetodoPago;
  paymentStatus?: PaymentStatus;
  requiereFactura?: boolean;
  transferenciaConfirmada?: boolean;
  costoEnvio?: number;
  recargoEnvio?: number;
}

interface RestaurantContextValue {
  hydrated: boolean;
  config: RestaurantConfig;
  menu: MenuItem[];
  combos: ComboOffer[];
  pedidos: Pedido[];
  mesas: Mesa[];
  clientes: ClienteCRM[];
  llamados: LlamadoMozo[];
  cart: CartItem[];
  activeCartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  pendingRemovalCount: number;
  isSubmitting: boolean;
  checkoutDraft: CheckoutDraft;
  menuFilters: MenuFilters;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  waiterCooldownUntil: number;

  // Tema
  setThemePreference: (pref: ThemePreference) => void;
  cycleThemePreference: () => void;

  // Filtros
  setMenuFilters: (updater: MenuFilters | ((prev: MenuFilters) => MenuFilters)) => void;

  // Carrito y stock
  getItemStockCap: (itemId: string) => number;
  addToCart: (item: CartItem) => void;
  addManyToCart: (items: CartItem[]) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  confirmRemoveCartItem: (itemId: string) => void;
  restoreCartItem: (itemId: string) => void;
  discardPendingRemovalItems: () => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Borrador de checkout y franjas horarias
  updateCheckoutDraft: (patch: Partial<CheckoutDraft>) => void;
  resetCheckoutDraft: () => void;
  getAvailableSlotsForDate: (
    dateIso: string,
    mode: 'delivery' | 'pickup'
  ) => ScheduleSlotsResult;

  // Pedidos & Mesa
  submitPedido: (input: SubmitPedidoInput) => Pedido | null;
  updatePedidoEstado: (pedidoId: string, estado: EstadoPedido) => void;
  callWaiter: (mesaId: string, motivo: string) => { ok: boolean; remainingSec: number };
  resolveLlamado: (llamadoId: string) => void;
  closeMesaAccount: (
    mesaId: string,
    metodoPago: MetodoPago,
    requiereFactura: boolean
  ) => void;

  // Encargado — Menú y demora
  addMenuItem: (item: Omit<MenuItem, 'id'>) => MenuItem;
  updateMenuItem: (itemId: string, patch: Partial<Omit<MenuItem, 'id'>>) => void;
  toggleMenuItemDisponible: (itemId: string) => void;
  updateMenuItemPrice: (itemId: string, precio: number) => void;
  deleteMenuItem: (itemId: string) => void;
  updateDemoraEstimada: (minutos: number) => void;

  // Encargado — Mesas y QRs
  addMesa: (input: {
    numero: string;
    etiqueta?: string;
    capacidad: number;
    zona: ReservaZona;
  }) => { ok: boolean; error?: string; mesa?: Mesa };
  updateMesa: (
    mesaId: string,
    patch: Partial<Omit<Mesa, 'id'>>
  ) => { ok: boolean; error?: string };
  toggleMesaActiva: (mesaId: string) => void;
  deleteMesa: (mesaId: string) => void;

  // Encargado — Clientes CRM
  addCliente: (cliente: Omit<ClienteCRM, 'id' | 'frecuente'>) => void;
  incrementClienteVisita: (clienteId: string) => void;

  // Admin — Configuración
  updateConfig: (next: RestaurantConfig) => void;
  resetDemoData: () => void;
}

const DEFAULT_FILTERS: MenuFilters = {
  categoria: 'todas',
  etiquetas: [],
  ocultarAgotados: false,
};

function buildDefaultCheckoutDraft(): CheckoutDraft {
  return {
    orderMode: 'pickup',
    clienteNombre: '',
    clienteTelefono: '',
    direccionEnvio: '',
    direccionReferencia: '',
    notas: '',
    scheduledDate: getTodayIsoDate(),
    scheduledSlot: '',
    metodoPago: 'transferencia',
    transferenciaConfirmada: false,
  };
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [config, setConfig] = useState<RestaurantConfig>(DEFAULT_CONFIG);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [combos, setCombos] = useState<ComboOffer[]>(INITIAL_COMBOS);
  const [pedidos, setPedidos] = useState<Pedido[]>(INITIAL_PEDIDOS);
  const [mesas, setMesas] = useState<Mesa[]>(INITIAL_MESAS);
  const [clientes, setClientes] = useState<ClienteCRM[]>(INITIAL_CLIENTES);
  const [llamados, setLlamados] = useState<LlamadoMozo[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft>(
    buildDefaultCheckoutDraft
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submitUnlockTimerRef = useRef<number | null>(null);

  const [menuFilters, setMenuFiltersState] = useState<MenuFilters>(DEFAULT_FILTERS);
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>('auto');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('light');
  const [waiterCooldownUntil, setWaiterCooldownUntil] = useState<number>(0);

  // Hidratación inicial desde localStorage (solo cliente)
  useEffect(() => {
    const savedConfig = loadFromStorage<RestaurantConfig>(
      STORAGE_KEYS.config,
      DEFAULT_CONFIG
    );
    setConfig({
      ...DEFAULT_CONFIG,
      ...savedConfig,
      ubicacion: savedConfig.ubicacion ?? DEFAULT_CONFIG.ubicacion,
      horarios: {
        ...DEFAULT_CONFIG.horarios,
        ...savedConfig.horarios,
        slotIntervalMin:
          savedConfig.horarios?.slotIntervalMin === 30 ? 30 : 15,
        diasAnticipacionMax:
          savedConfig.horarios?.diasAnticipacionMax ??
          DEFAULT_CONFIG.horarios.diasAnticipacionMax,
      },
      tema: { ...DEFAULT_CONFIG.tema, ...savedConfig.tema },
      delivery: {
        ...DEFAULT_CONFIG.delivery,
        ...savedConfig.delivery,
        recargoEnvio: savedConfig.delivery?.recargoEnvio ?? 0,
        maxStockPorItemDefault:
          savedConfig.delivery?.maxStockPorItemDefault ??
          DEFAULT_CONFIG.delivery.maxStockPorItemDefault,
      },
      transferencia: {
        alias:
          savedConfig.transferencia?.alias?.trim() ||
          DEFAULT_CONFIG.transferencia.alias,
        cbu:
          savedConfig.transferencia?.cbu?.trim() ||
          DEFAULT_CONFIG.transferencia.cbu,
        titular:
          savedConfig.transferencia?.titular?.trim() ||
          DEFAULT_CONFIG.transferencia.titular,
        banco:
          savedConfig.transferencia?.banco?.trim() ||
          DEFAULT_CONFIG.transferencia.banco,
      },
      zonasQr: {
        mesa: { ...DEFAULT_CONFIG.zonasQr.mesa, ...savedConfig.zonasQr?.mesa },
        barra: { ...DEFAULT_CONFIG.zonasQr.barra, ...savedConfig.zonasQr?.barra },
      },
      faqs: savedConfig.faqs?.length ? savedConfig.faqs : DEFAULT_CONFIG.faqs,
    });
    const defaultZonasById = new Map(INITIAL_MENU.map((m) => [m.id, m.zonas]));
    const defaultSubcatById = new Map(
      INITIAL_MENU.map((m) => [m.id, m.subcategoria])
    );
    const savedMenu = loadFromStorage<MenuItem[]>(STORAGE_KEYS.menu, INITIAL_MENU);
    let nextMenu: MenuItem[] = savedMenu.map((item) => ({
      ...item,
      subcategoria:
        typeof item.subcategoria === 'string' && item.subcategoria.trim()
          ? item.subcategoria.trim()
          : defaultSubcatById.get(item.id),
      zonas:
        Array.isArray(item.zonas) && item.zonas.length > 0
          ? item.zonas
          : defaultZonasById.get(item.id) ?? ['salon', 'barra', 'delivery'],
    }));

    // Migración única: sumar ítems seed de desayunos/meriendas sin pisar cambios del usuario
    const dmMigrated = loadFromStorage<boolean>(
      STORAGE_KEYS.menuDmMigrated,
      false
    );
    if (!dmMigrated) {
      const existingIds = new Set(nextMenu.map((m) => m.id));
      const newSeeds = INITIAL_MENU.filter(
        (m) =>
          (m.categoria === 'desayunos' || m.categoria === 'meriendas') &&
          !existingIds.has(m.id)
      );
      if (newSeeds.length > 0) {
        nextMenu = [...nextMenu, ...newSeeds];
      }
      saveToStorage(STORAGE_KEYS.menuDmMigrated, true);
    }
    setMenu(nextMenu);
    setCombos(loadFromStorage<ComboOffer[]>(STORAGE_KEYS.combos, INITIAL_COMBOS));
    setPedidos(loadFromStorage<Pedido[]>(STORAGE_KEYS.pedidos, INITIAL_PEDIDOS));
    const savedMesas = loadFromStorage<Mesa[]>(STORAGE_KEYS.mesas, INITIAL_MESAS);
    setMesas(
      Array.isArray(savedMesas) && savedMesas.length > 0
        ? savedMesas.map((m, idx) => ({
            ...m,
            numero:
              typeof m.numero === 'string' && m.numero.trim()
                ? m.numero.trim()
                : String(idx + 1),
            etiqueta:
              typeof m.etiqueta === 'string' && m.etiqueta.trim()
                ? m.etiqueta.trim()
                : `Mesa ${m.numero ?? idx + 1}`,
            capacidad:
              typeof m.capacidad === 'number' && m.capacidad > 0
                ? Math.round(m.capacidad)
                : 4,
            activa: typeof m.activa === 'boolean' ? m.activa : true,
          }))
        : INITIAL_MESAS
    );
    setClientes(loadFromStorage<ClienteCRM[]>(STORAGE_KEYS.clientes, INITIAL_CLIENTES));
    setLlamados(loadFromStorage<LlamadoMozo[]>(STORAGE_KEYS.llamados, []));
    setCart(loadCartState());
    setCheckoutDraft(loadCheckoutDraft(buildDefaultCheckoutDraft()));
    setMenuFiltersState(
      loadFromStorage<MenuFilters>(STORAGE_KEYS.filters, DEFAULT_FILTERS)
    );
    const savedPref = loadFromStorage<ThemePreference>(
      STORAGE_KEYS.themePref,
      'auto'
    );
    setThemePreferenceState(savedPref);
    setWaiterCooldownUntil(
      loadFromStorage<number>(STORAGE_KEYS.waiterCooldown, 0)
    );
    setHydrated(true);

    return () => {
      if (submitUnlockTimerRef.current !== null) {
        window.clearTimeout(submitUnlockTimerRef.current);
      }
    };
  }, []);

  // Aplicación de tema automático/manual al <html>
  useEffect(() => {
    const apply = () => {
      const next = resolveThemeForTime(themePreference, config.tema);
      setResolvedTheme(next);
      const root = document.documentElement;
      if (next === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      root.dataset.theme = next;
    };
    apply();
    const timer = window.setInterval(apply, 60_000);
    return () => window.clearInterval(timer);
  }, [themePreference, config.tema]);

  // Persistencia reactiva en localStorage (después de hidratar)
  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.config, config);
  }, [hydrated, config]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.menu, menu);
  }, [hydrated, menu]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.combos, combos);
  }, [hydrated, combos]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.pedidos, pedidos);
  }, [hydrated, pedidos]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.mesas, mesas);
  }, [hydrated, mesas]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.clientes, clientes);
  }, [hydrated, clientes]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.llamados, llamados);
  }, [hydrated, llamados]);

  useEffect(() => {
    if (!hydrated) return;
    saveCartState(cart);
  }, [hydrated, cart]);

  useEffect(() => {
    if (!hydrated) return;
    saveCheckoutDraft(checkoutDraft);
  }, [hydrated, checkoutDraft]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.filters, menuFilters);
  }, [hydrated, menuFilters]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.themePref, themePreference);
  }, [hydrated, themePreference]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.waiterCooldown, waiterCooldownUntil);
  }, [hydrated, waiterCooldownUntil]);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setThemePreferenceState(pref);
  }, []);

  const cycleThemePreference = useCallback(() => {
    setThemePreferenceState((prev) =>
      prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto'
    );
  }, []);

  const setMenuFilters = useCallback(
    (updater: MenuFilters | ((prev: MenuFilters) => MenuFilters)) => {
      setMenuFiltersState((prev) =>
        typeof updater === 'function' ? updater(prev) : updater
      );
    },
    []
  );

  // Tope de stock por ítem (fallback seguro en config.delivery.maxStockPorItemDefault)
  const getItemStockCap = useCallback(
    (itemId: string): number => {
      const defaultCap = Math.max(
        1,
        config.delivery.maxStockPorItemDefault ?? 20
      );
      const found = menu.find((m) => m.id === itemId);
      if (!found) {
        const combo = combos.find((c) => c.id === itemId);
        if (combo && !combo.disponible) return 0;
        return defaultCap;
      }
      if (!found.disponible) return 0;
      if (typeof found.stockMax === 'number' && found.stockMax >= 0) {
        return Math.floor(found.stockMax);
      }
      return defaultCap;
    },
    [menu, combos, config.delivery.maxStockPorItemDefault]
  );

  const addToCart = useCallback(
    (item: CartItem) => {
      const cap = getItemStockCap(item.itemId);
      if (cap <= 0 || item.cantidad <= 0) return;

      setCart((prev) => {
        const existing = prev.find((c) => c.itemId === item.itemId);
        if (existing) {
          const baseQty = existing.pendingRemoval ? 0 : existing.cantidad;
          const nextQty = Math.min(cap, baseQty + item.cantidad);
          return prev.map((c) =>
            c.itemId === item.itemId
              ? {
                  ...c,
                  cantidad: nextQty,
                  pendingRemoval: false,
                  stockMax: cap,
                  notas: item.notas ?? c.notas,
                }
              : c
          );
        }
        return [
          ...prev,
          {
            ...item,
            cantidad: Math.min(cap, item.cantidad),
            pendingRemoval: false,
            stockMax: cap,
          },
        ];
      });
    },
    [getItemStockCap]
  );

  const addManyToCart = useCallback(
    (items: CartItem[]) => {
      setCart((prev) => {
        const next = [...prev];
        for (const incoming of items) {
          const cap = getItemStockCap(incoming.itemId);
          if (cap <= 0 || incoming.cantidad <= 0) continue;
          const idx = next.findIndex((c) => c.itemId === incoming.itemId);
          if (idx >= 0) {
            const baseQty = next[idx].pendingRemoval ? 0 : next[idx].cantidad;
            next[idx] = {
              ...next[idx],
              cantidad: Math.min(cap, baseQty + incoming.cantidad),
              pendingRemoval: false,
              stockMax: cap,
            };
          } else {
            next.push({
              ...incoming,
              cantidad: Math.min(cap, incoming.cantidad),
              pendingRemoval: false,
              stockMax: cap,
            });
          }
        }
        return next;
      });
    },
    [getItemStockCap]
  );

  /**
   * Al decrementar desde 1, fija `cantidad = 0` y `pendingRemoval = true`
   * (nunca negativo ni eliminado automáticamente).
   */
  const updateCartQty = useCallback(
    (itemId: string, delta: number) => {
      const cap = getItemStockCap(itemId);
      setCart((prev) =>
        prev.map((c) => {
          if (c.itemId !== itemId) return c;
          const nextRaw = c.cantidad + delta;
          if (nextRaw <= 0) {
            return { ...c, cantidad: 0, pendingRemoval: true };
          }
          const upper = cap > 0 ? cap : c.stockMax ?? nextRaw;
          return {
            ...c,
            cantidad: Math.min(upper, nextRaw),
            pendingRemoval: false,
            stockMax: upper,
          };
        })
      );
    },
    [getItemStockCap]
  );

  const confirmRemoveCartItem = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  }, []);

  const restoreCartItem = useCallback(
    (itemId: string) => {
      const cap = getItemStockCap(itemId);
      if (cap <= 0) return;
      setCart((prev) =>
        prev.map((c) =>
          c.itemId === itemId
            ? { ...c, cantidad: 1, pendingRemoval: false, stockMax: cap }
            : c
        )
      );
    },
    [getItemStockCap]
  );

  const discardPendingRemovalItems = useCallback(() => {
    setCart((prev) => prev.filter((c) => !c.pendingRemoval && c.cantidad > 0));
  }, []);

  const removeFromCart = confirmRemoveCartItem;

  const clearCart = useCallback(() => setCart([]), []);

  const activeCartItems = useMemo(
    () => cart.filter((item) => !item.pendingRemoval && item.cantidad > 0),
    [cart]
  );

  const pendingRemovalCount = useMemo(
    () => cart.filter((item) => item.pendingRemoval || item.cantidad <= 0).length,
    [cart]
  );

  const cartCount = useMemo(
    () => activeCartItems.reduce((acc, item) => acc + item.cantidad, 0),
    [activeCartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      activeCartItems.reduce(
        (acc, item) => acc + item.precioUnitario * item.cantidad,
        0
      ),
    [activeCartItems]
  );

  const updateCheckoutDraft = useCallback((patch: Partial<CheckoutDraft>) => {
    setCheckoutDraft((prev) => ({
      ...prev,
      ...patch,
      metodoPago: 'transferencia',
    }));
  }, []);

  const resetCheckoutDraft = useCallback(() => {
    clearCheckoutDraft();
    setCheckoutDraft(buildDefaultCheckoutDraft());
  }, []);

  const getAvailableSlotsForDate = useCallback(
    (dateIso: string, mode: 'delivery' | 'pickup'): ScheduleSlotsResult => {
      return generateAvailableSlots(config, dateIso, mode);
    },
    [config]
  );

  const submitPedido = useCallback(
    (input: SubmitPedidoInput): Pedido | null => {
      if (submittingRef.current) return null;

      const validItems = cart.filter(
        (c) => !c.pendingRemoval && c.cantidad > 0
      );
      if (validItems.length === 0) return null;

      const subtotal = validItems.reduce(
        (acc, c) => acc + c.precioUnitario * c.cantidad,
        0
      );
      if (subtotal <= 0) return null;

      const isRemote = isRemoteOrAdvanceOrder(input);
      const resolvedMethod = normalizePaymentMethodForContext(
        input.metodoPago,
        input
      );
      if (isRemote && !input.transferenciaConfirmada) {
        return null;
      }

      submittingRef.current = true;
      setIsSubmitting(true);

      const costoEnvio = Math.max(0, input.costoEnvio ?? 0);
      const recargoEnvio = Math.max(0, input.recargoEnvio ?? 0);
      const resolvedPaymentStatus: PaymentStatus = isRemote
        ? 'transfer_confirmed'
        : input.paymentStatus ??
          (resolvedMethod === 'transferencia'
            ? input.transferenciaConfirmada
              ? 'transfer_confirmed'
              : 'transfer_pending'
            : 'pending');

      const hasPin =
        typeof input.direccionLat === 'number' &&
        typeof input.direccionLng === 'number';
      const resolvedMapsUrl =
        input.direccionMapsUrl?.trim() ||
        (input.tipoEntrega === 'delivery'
          ? hasPin
            ? buildGoogleMapsPinUrl(input.direccionLat!, input.direccionLng!)
            : input.direccionEnvio?.trim()
            ? buildGoogleMapsAddressUrl(input.direccionEnvio)
            : undefined
          : undefined);

      const newOrder: Pedido = {
        id: `ped-${Date.now()}`,
        codigo: `BO-${Math.floor(100 + Math.random() * 900)}`,
        tipoEntrega: input.tipoEntrega,
        orderMode: input.orderMode,
        mesaId: input.mesaId,
        horaExacta: input.horaExacta ?? input.scheduledSlot,
        scheduledDate: input.scheduledDate,
        scheduledSlot: input.scheduledSlot,
        clienteNombre: input.clienteNombre?.trim(),
        clienteTelefono: input.clienteTelefono?.trim(),
        direccionEnvio: input.direccionEnvio?.trim(),
        direccionReferencia: input.direccionReferencia?.trim() || undefined,
        direccionLat: input.direccionLat,
        direccionLng: input.direccionLng,
        direccionMapsUrl: resolvedMapsUrl,
        notas: input.notas?.trim(),
        items: validItems.map((c) => ({
          itemId: c.itemId,
          nombre: c.nombre,
          cantidad: c.cantidad,
          precioUnitario: c.precioUnitario,
          notas: c.notas,
        })),
        subtotal,
        costoEnvio,
        recargoEnvio,
        total: subtotal + costoEnvio + recargoEnvio,
        metodoPago: resolvedMethod,
        paymentStatus: resolvedPaymentStatus,
        requiereFactura: input.requiereFactura,
        transferenciaConfirmada: isRemote
          ? true
          : input.transferenciaConfirmada,
        estado: 'nuevo',
        createdAt: new Date().toISOString(),
      };

      setPedidos((prev) => [newOrder, ...prev]);
      // Descartar pendientes en 0 al confirmar pedido
      setCart((prev) => prev.filter((c) => !c.pendingRemoval && c.cantidad > 0));

      if (submitUnlockTimerRef.current !== null) {
        window.clearTimeout(submitUnlockTimerRef.current);
      }
      submitUnlockTimerRef.current = window.setTimeout(() => {
        submittingRef.current = false;
        setIsSubmitting(false);
        submitUnlockTimerRef.current = null;
      }, 700);

      return newOrder;
    },
    [cart]
  );

  const updatePedidoEstado = useCallback(
    (pedidoId: string, estado: EstadoPedido) => {
      setPedidos((prev) =>
        prev.map((p) => (p.id === pedidoId ? { ...p, estado } : p))
      );
    },
    []
  );

  const callWaiter = useCallback(
    (mesaId: string, motivo: string) => {
      const now = Date.now();
      if (waiterCooldownUntil > now) {
        return {
          ok: false,
          remainingSec: Math.ceil((waiterCooldownUntil - now) / 1000),
        };
      }
      const nextCooldown = now + 60_000; // 60s anti-spam
      setWaiterCooldownUntil(nextCooldown);
      setLlamados((prev) => [
        {
          id: `call-${now}`,
          mesaId,
          motivo: motivo.trim() || 'Asistencia en mesa',
          createdAt: new Date(now).toISOString(),
          resuelto: false,
        },
        ...prev,
      ]);
      return { ok: true, remainingSec: 60 };
    },
    [waiterCooldownUntil]
  );

  const resolveLlamado = useCallback((llamadoId: string) => {
    setLlamados((prev) =>
      prev.map((l) => (l.id === llamadoId ? { ...l, resuelto: true } : l))
    );
  }, []);

  const closeMesaAccount = useCallback(
    (mesaId: string, metodoPago: MetodoPago, requiereFactura: boolean) => {
      setPedidos((prev) =>
        prev.map((p) =>
          p.mesaId === mesaId && p.estado !== 'cerrado'
            ? { ...p, metodoPago, requiereFactura, estado: 'cerrado' }
            : p
        )
      );
    },
    []
  );

  const addMenuItem = useCallback((item: Omit<MenuItem, 'id'>): MenuItem => {
    const newItem: MenuItem = {
      ...item,
      subcategoria: item.subcategoria?.trim() || undefined,
      id: `item-${Date.now()}`,
    };
    setMenu((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const updateMenuItem = useCallback(
    (itemId: string, patch: Partial<Omit<MenuItem, 'id'>>) => {
      setMenu((prev) =>
        prev.map((m) => {
          if (m.id !== itemId) return m;
          const nextPrecio =
            patch.precio !== undefined
              ? Math.max(0, Math.round(patch.precio))
              : m.precio;
          return {
            ...m,
            ...patch,
            nombre:
              patch.nombre !== undefined
                ? patch.nombre.trim() || m.nombre
                : m.nombre,
            descripcion:
              patch.descripcion !== undefined
                ? patch.descripcion.trim()
                : m.descripcion,
            precio: nextPrecio,
            subcategoria:
              patch.subcategoria !== undefined
                ? patch.subcategoria.trim() || undefined
                : m.subcategoria,
          };
        })
      );
    },
    []
  );

  const toggleMenuItemDisponible = useCallback((itemId: string) => {
    setMenu((prev) =>
      prev.map((m) =>
        m.id === itemId ? { ...m, disponible: !m.disponible } : m
      )
    );
  }, []);

  const updateMenuItemPrice = useCallback((itemId: string, precio: number) => {
    const safePrice = Math.max(0, Math.round(precio));
    setMenu((prev) =>
      prev.map((m) => (m.id === itemId ? { ...m, precio: safePrice } : m))
    );
  }, []);

  const deleteMenuItem = useCallback((itemId: string) => {
    setMenu((prev) => prev.filter((m) => m.id !== itemId));
  }, []);

  const updateDemoraEstimada = useCallback((minutos: number) => {
    const safeMin = Math.max(5, Math.min(180, Math.round(minutos)));
    setConfig((prev) => ({ ...prev, demoraEstimadaMin: safeMin }));
  }, []);

  const addMesa = useCallback(
    (input: {
      numero: string;
      etiqueta?: string;
      capacidad: number;
      zona: ReservaZona;
    }): { ok: boolean; error?: string; mesa?: Mesa } => {
      const cleanNum = input.numero
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '');
      if (!cleanNum) {
        return {
          ok: false,
          error: 'Ingresá un número o código válido (letras, números, - o _).',
        };
      }
      const duplicate = mesas.some(
        (m) => m.numero.toLowerCase() === cleanNum.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Ya existe una mesa con el código "${cleanNum}".`,
        };
      }
      const nextMesa: Mesa = {
        id: `mesa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        numero: cleanNum,
        etiqueta: input.etiqueta?.trim() || `Mesa ${cleanNum}`,
        capacidad: Math.max(1, Math.min(20, Math.round(input.capacidad || 4))),
        zona: input.zona,
        activa: true,
      };
      setMesas((prev) => [...prev, nextMesa]);
      return { ok: true, mesa: nextMesa };
    },
    [mesas]
  );

  const updateMesa = useCallback(
    (
      mesaId: string,
      patch: Partial<Omit<Mesa, 'id'>>
    ): { ok: boolean; error?: string } => {
      let nextNum: string | undefined;
      if (patch.numero !== undefined) {
        nextNum = patch.numero.trim().replace(/[^a-zA-Z0-9_-]/g, '');
        if (!nextNum) {
          return {
            ok: false,
            error: 'El código de QR no puede quedar vacío.',
          };
        }
        const duplicate = mesas.some(
          (m) =>
            m.id !== mesaId &&
            m.numero.toLowerCase() === nextNum!.toLowerCase()
        );
        if (duplicate) {
          return {
            ok: false,
            error: `Ya existe otra mesa con el código "${nextNum}".`,
          };
        }
      }
      setMesas((prev) =>
        prev.map((m) => {
          if (m.id !== mesaId) return m;
          const resolvedNum = nextNum ?? m.numero;
          return {
            ...m,
            ...patch,
            numero: resolvedNum,
            etiqueta:
              patch.etiqueta !== undefined
                ? patch.etiqueta.trim() || `Mesa ${resolvedNum}`
                : m.etiqueta,
            capacidad:
              patch.capacidad !== undefined
                ? Math.max(1, Math.min(20, Math.round(patch.capacidad || 1)))
                : m.capacidad,
          };
        })
      );
      return { ok: true };
    },
    [mesas]
  );

  const toggleMesaActiva = useCallback((mesaId: string) => {
    setMesas((prev) =>
      prev.map((m) => (m.id === mesaId ? { ...m, activa: !m.activa } : m))
    );
  }, []);

  const deleteMesa = useCallback((mesaId: string) => {
    setMesas((prev) => prev.filter((m) => m.id !== mesaId));
  }, []);

  const addCliente = useCallback(
    (cliente: Omit<ClienteCRM, 'id' | 'frecuente'>) => {
      const next: ClienteCRM = {
        ...cliente,
        id: `cli-${Date.now()}`,
        ultimaVisita: cliente.ultimaVisita || getTodayIsoDate(),
        frecuente: cliente.visitas >= 4,
      };
      setClientes((prev) => [next, ...prev]);
    },
    []
  );

  const incrementClienteVisita = useCallback((clienteId: string) => {
    const today = getTodayIsoDate();
    setClientes((prev) =>
      prev.map((c) => {
        if (c.id !== clienteId) return c;
        const visitas = c.visitas + 1;
        return {
          ...c,
          visitas,
          ultimaVisita: today,
          frecuente: visitas >= 4,
        };
      })
    );
  }, []);

  const updateConfig = useCallback((next: RestaurantConfig) => {
    setConfig(next);
  }, []);

  const resetDemoData = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setMenu(INITIAL_MENU);
    setCombos(INITIAL_COMBOS);
    setPedidos(INITIAL_PEDIDOS);
    setMesas(INITIAL_MESAS);
    setClientes(INITIAL_CLIENTES);
    setLlamados([]);
    setCart([]);
    clearCheckoutDraft();
    setCheckoutDraft(buildDefaultCheckoutDraft());
    setMenuFiltersState(DEFAULT_FILTERS);
    setThemePreferenceState('auto');
    setWaiterCooldownUntil(0);
  }, []);

  const value: RestaurantContextValue = {
    hydrated,
    config,
    menu,
    combos,
    pedidos,
    mesas,
    clientes,
    llamados,
    cart,
    activeCartItems,
    cartCount,
    cartSubtotal,
    pendingRemovalCount,
    isSubmitting,
    checkoutDraft,
    menuFilters,
    themePreference,
    resolvedTheme,
    waiterCooldownUntil,
    setThemePreference,
    cycleThemePreference,
    setMenuFilters,
    getItemStockCap,
    addToCart,
    addManyToCart,
    updateCartQty,
    confirmRemoveCartItem,
    restoreCartItem,
    discardPendingRemovalItems,
    removeFromCart,
    clearCart,
    updateCheckoutDraft,
    resetCheckoutDraft,
    getAvailableSlotsForDate,
    submitPedido,
    updatePedidoEstado,
    callWaiter,
    resolveLlamado,
    closeMesaAccount,
    addMenuItem,
    updateMenuItem,
    toggleMenuItemDisponible,
    updateMenuItemPrice,
    deleteMenuItem,
    updateDemoraEstimada,
    addMesa,
    updateMesa,
    toggleMesaActiva,
    deleteMesa,
    addCliente,
    incrementClienteVisita,
    updateConfig,
    resetDemoData,
  };

  return (
    <RestaurantContext.Provider value={value}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant debe usarse dentro de <RestaurantProvider>');
  }
  return ctx;
}
