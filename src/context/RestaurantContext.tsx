'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DEFAULT_CONFIG } from '@/data/config';
import { INITIAL_COMBOS, INITIAL_MENU } from '@/data/menu';
import { INITIAL_CLIENTES, INITIAL_PEDIDOS } from '@/data/seed';
import { getTodayIsoDate } from '@/lib/format';
import { resolveThemeForTime } from '@/lib/status';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';
import type {
  CartItem,
  ClienteCRM,
  ComboOffer,
  EstadoPedido,
  LlamadoMozo,
  MenuFilters,
  MenuItem,
  MetodoPago,
  Pedido,
  ResolvedTheme,
  RestaurantConfig,
  ThemePreference,
  TipoEntrega,
} from '@/types/restaurant';

interface SubmitPedidoInput {
  tipoEntrega: TipoEntrega;
  mesaId?: string;
  horaExacta?: string;
  clienteNombre?: string;
  clienteTelefono?: string;
  direccionEnvio?: string;
  notas?: string;
  metodoPago: MetodoPago;
  requiereFactura?: boolean;
  transferenciaConfirmada?: boolean;
  costoEnvio?: number;
}

interface RestaurantContextValue {
  hydrated: boolean;
  config: RestaurantConfig;
  menu: MenuItem[];
  combos: ComboOffer[];
  pedidos: Pedido[];
  clientes: ClienteCRM[];
  llamados: LlamadoMozo[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  menuFilters: MenuFilters;
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  waiterCooldownUntil: number;

  // Tema
  setThemePreference: (pref: ThemePreference) => void;
  cycleThemePreference: () => void;

  // Filtros
  setMenuFilters: (updater: MenuFilters | ((prev: MenuFilters) => MenuFilters)) => void;

  // Carrito
  addToCart: (item: CartItem) => void;
  addManyToCart: (items: CartItem[]) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Pedidos & Mesa
  submitPedido: (input: SubmitPedidoInput) => Pedido;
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
  toggleMenuItemDisponible: (itemId: string) => void;
  updateMenuItemPrice: (itemId: string, precio: number) => void;
  deleteMenuItem: (itemId: string) => void;
  updateDemoraEstimada: (minutos: number) => void;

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

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [config, setConfig] = useState<RestaurantConfig>(DEFAULT_CONFIG);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [combos, setCombos] = useState<ComboOffer[]>(INITIAL_COMBOS);
  const [pedidos, setPedidos] = useState<Pedido[]>(INITIAL_PEDIDOS);
  const [clientes, setClientes] = useState<ClienteCRM[]>(INITIAL_CLIENTES);
  const [llamados, setLlamados] = useState<LlamadoMozo[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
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
      horarios: { ...DEFAULT_CONFIG.horarios, ...savedConfig.horarios },
      tema: { ...DEFAULT_CONFIG.tema, ...savedConfig.tema },
      delivery: { ...DEFAULT_CONFIG.delivery, ...savedConfig.delivery },
      transferencia: {
        ...DEFAULT_CONFIG.transferencia,
        ...savedConfig.transferencia,
      },
      zonasQr: {
        mesa: { ...DEFAULT_CONFIG.zonasQr.mesa, ...savedConfig.zonasQr?.mesa },
        barra: { ...DEFAULT_CONFIG.zonasQr.barra, ...savedConfig.zonasQr?.barra },
      },
      faqs: savedConfig.faqs?.length ? savedConfig.faqs : DEFAULT_CONFIG.faqs,
    });
    const defaultZonasById = new Map(INITIAL_MENU.map((m) => [m.id, m.zonas]));
    const savedMenu = loadFromStorage<MenuItem[]>(STORAGE_KEYS.menu, INITIAL_MENU);
    setMenu(
      savedMenu.map((item) => ({
        ...item,
        zonas:
          Array.isArray(item.zonas) && item.zonas.length > 0
            ? item.zonas
            : defaultZonasById.get(item.id) ?? ['salon', 'barra', 'delivery'],
      }))
    );
    setCombos(loadFromStorage<ComboOffer[]>(STORAGE_KEYS.combos, INITIAL_COMBOS));
    setPedidos(loadFromStorage<Pedido[]>(STORAGE_KEYS.pedidos, INITIAL_PEDIDOS));
    setClientes(loadFromStorage<ClienteCRM[]>(STORAGE_KEYS.clientes, INITIAL_CLIENTES));
    setLlamados(loadFromStorage<LlamadoMozo[]>(STORAGE_KEYS.llamados, []));
    setCart(loadFromStorage<CartItem[]>(STORAGE_KEYS.cart, []));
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
    saveToStorage(STORAGE_KEYS.clientes, clientes);
  }, [hydrated, clientes]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.llamados, llamados);
  }, [hydrated, llamados]);

  useEffect(() => {
    if (!hydrated) return;
    saveToStorage(STORAGE_KEYS.cart, cart);
  }, [hydrated, cart]);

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

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.itemId);
      if (existing) {
        return prev.map((c) =>
          c.itemId === item.itemId
            ? { ...c, cantidad: c.cantidad + item.cantidad }
            : c
        );
      }
      return [...prev, item];
    });
  }, []);

  const addManyToCart = useCallback((items: CartItem[]) => {
    setCart((prev) => {
      const next = [...prev];
      for (const incoming of items) {
        const idx = next.findIndex((c) => c.itemId === incoming.itemId);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            cantidad: next[idx].cantidad + incoming.cantidad,
          };
        } else {
          next.push(incoming);
        }
      }
      return next;
    });
  }, []);

  const updateCartQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.itemId === itemId ? { ...c, cantidad: c.cantidad + delta } : c
        )
        .filter((c) => c.cantidad > 0)
    );
  }, []);

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.cantidad, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.precioUnitario * item.cantidad, 0),
    [cart]
  );

  const submitPedido = useCallback(
    (input: SubmitPedidoInput): Pedido => {
      const subtotal = cart.reduce(
        (acc, c) => acc + c.precioUnitario * c.cantidad,
        0
      );
      const costoEnvio = input.costoEnvio ?? 0;
      const newOrder: Pedido = {
        id: `ped-${Date.now()}`,
        codigo: `BO-${Math.floor(100 + Math.random() * 900)}`,
        tipoEntrega: input.tipoEntrega,
        mesaId: input.mesaId,
        horaExacta: input.horaExacta,
        clienteNombre: input.clienteNombre,
        clienteTelefono: input.clienteTelefono,
        direccionEnvio: input.direccionEnvio,
        notas: input.notas,
        items: cart.map((c) => ({
          itemId: c.itemId,
          nombre: c.nombre,
          cantidad: c.cantidad,
          precioUnitario: c.precioUnitario,
          notas: c.notas,
        })),
        subtotal,
        costoEnvio,
        total: subtotal + costoEnvio,
        metodoPago: input.metodoPago,
        requiereFactura: input.requiereFactura,
        transferenciaConfirmada: input.transferenciaConfirmada,
        estado: 'nuevo',
        createdAt: new Date().toISOString(),
      };
      setPedidos((prev) => [newOrder, ...prev]);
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
      id: `item-${Date.now()}`,
    };
    setMenu((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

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
    setClientes(INITIAL_CLIENTES);
    setLlamados([]);
    setCart([]);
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
    clientes,
    llamados,
    cart,
    cartCount,
    cartSubtotal,
    menuFilters,
    themePreference,
    resolvedTheme,
    waiterCooldownUntil,
    setThemePreference,
    cycleThemePreference,
    setMenuFilters,
    addToCart,
    addManyToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    submitPedido,
    updatePedidoEstado,
    callWaiter,
    resolveLlamado,
    closeMesaAccount,
    addMenuItem,
    toggleMenuItemDisponible,
    updateMenuItemPrice,
    deleteMenuItem,
    updateDemoraEstimada,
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
