'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_CONFIG } from '@/data/config';
import { INITIAL_COMBOS, INITIAL_MENU } from '@/data/menu';
import { INITIAL_CLIENTES } from '@/data/seed';
import {
  ADMIN_EMAIL,
  auth,
  db,
  ensureGoogleSignedIn,
  handleFirestoreError,
  isOwnerAdminUser,
  isValidLowercaseEmail,
  normalizeEmail,
  OperationType,
  signOutFirebase,
  type SignInResult,
} from '@/lib/firebase';
import { getTodayIsoDate } from '@/lib/format';
import { resolveThemeForTime } from '@/lib/status';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '@/lib/storage';
import type {
  CartItem,
  ClienteCRM,
  ComboOffer,
  EncargadoStaff,
  EstadoPedido,
  LlamadoMozo,
  MenuFilters,
  MenuItem,
  MetodoPago,
  Pedido,
  PedidoItem,
  ResolvedTheme,
  RestaurantConfig,
  ThemePreference,
  TipoEntrega,
} from '@/types/restaurant';

export interface SubmitPedidoInput {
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

export interface SubmitPedidoResult {
  ok: boolean;
  pedido?: Pedido;
  authFallback?: SignInResult;
}

export interface WaiterActionResult {
  ok: boolean;
  remainingSec: number;
  authFallback?: SignInResult;
}

interface RestaurantContextValue {
  hydrated: boolean;
  authReady: boolean;
  roleReady: boolean;
  realtimeReady: boolean;
  currentUser: User | null;
  /** true si es el dueño principal o un correo autorizado en /encargados */
  isAdmin: boolean;
  /** true únicamente para santiagoezequiel2904@gmail.com (puede agregar/quitar encargados) */
  isOwnerAdmin: boolean;
  encargados: EncargadoStaff[];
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

  // Autenticación Firebase & Equipo
  signInWithGoogle: () => Promise<SignInResult>;
  signOutUser: () => Promise<void>;
  addEncargado: (
    email: string,
    nombre: string
  ) => Promise<{ ok: boolean; error?: string }>;
  removeEncargado: (email: string) => Promise<void>;

  // Tema
  setThemePreference: (pref: ThemePreference) => void;
  cycleThemePreference: () => void;

  // Filtros
  setMenuFilters: (
    updater: MenuFilters | ((prev: MenuFilters) => MenuFilters)
  ) => void;

  // Carrito
  addToCart: (item: CartItem) => void;
  addManyToCart: (items: CartItem[]) => void;
  updateCartQty: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Pedidos & Mesa (Firestore en tiempo real)
  submitPedido: (input: SubmitPedidoInput) => Promise<SubmitPedidoResult>;
  updatePedidoEstado: (pedidoId: string, estado: EstadoPedido) => Promise<void>;
  callWaiter: (mesaId: string, motivo: string) => Promise<WaiterActionResult>;
  resolveLlamado: (llamadoId: string) => Promise<void>;
  closeMesaAccount: (
    mesaId: string,
    metodoPago: MetodoPago,
    requiereFactura: boolean
  ) => Promise<{ ok: boolean; authFallback?: SignInResult }>;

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

const MAX_DISTINCT_CART_ITEMS = 15;

function deserializePedido(data: DocumentData): Pedido {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: PedidoItem[] = rawItems.map((it: DocumentData) => ({
    itemId: String(it.itemId ?? ''),
    nombre: String(it.nombre ?? ''),
    cantidad: Number(it.cantidad ?? 1),
    precioUnitario: Number(it.precioUnitario ?? 0),
    notas: it.notas ? String(it.notas) : undefined,
  }));

  return {
    id: String(data.id ?? ''),
    codigo: String(data.codigo ?? ''),
    tipoEntrega: (data.tipoEntrega ?? 'mesa') as TipoEntrega,
    mesaId: data.mesaId ? String(data.mesaId) : undefined,
    horaExacta: data.horaExacta ? String(data.horaExacta) : undefined,
    clienteNombre: data.clienteNombre ? String(data.clienteNombre) : undefined,
    clienteTelefono: data.clienteTelefono
      ? String(data.clienteTelefono)
      : undefined,
    direccionEnvio: data.direccionEnvio
      ? String(data.direccionEnvio)
      : undefined,
    notas: data.notas ? String(data.notas) : undefined,
    items,
    subtotal: Number(data.subtotal ?? 0),
    costoEnvio: Number(data.costoEnvio ?? 0),
    total: Number(data.total ?? 0),
    metodoPago: (data.metodoPago ?? 'efectivo') as MetodoPago,
    requiereFactura: Boolean(data.requiereFactura),
    transferenciaConfirmada: Boolean(data.transferenciaConfirmada),
    estado: (data.estado ?? 'nuevo') as EstadoPedido,
    createdAt: String(data.createdAt ?? new Date().toISOString()),
  };
}

function deserializeLlamado(data: DocumentData): LlamadoMozo {
  return {
    id: String(data.id ?? ''),
    mesaId: String(data.mesaId ?? 'BARRA'),
    motivo: String(data.motivo ?? 'Asistencia en mesa'),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    resuelto: Boolean(data.resuelto),
  };
}

function deserializeEncargado(data: DocumentData): EncargadoStaff {
  return {
    email: String(data.email ?? ''),
    nombre: String(data.nombre ?? 'Encargado'),
    addedByUid: String(data.addedByUid ?? ''),
    createdAt: String(data.createdAt ?? new Date().toISOString()),
  };
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [roleReady, setRoleReady] = useState(false);
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isStaffAuthorized, setIsStaffAuthorized] = useState(false);
  const [encargados, setEncargados] = useState<EncargadoStaff[]>([]);

  const [config, setConfig] = useState<RestaurantConfig>(DEFAULT_CONFIG);
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU);
  const [combos, setCombos] = useState<ComboOffer[]>(INITIAL_COMBOS);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [clientes, setClientes] = useState<ClienteCRM[]>(INITIAL_CLIENTES);
  const [llamados, setLlamados] = useState<LlamadoMozo[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [menuFilters, setMenuFiltersState] =
    useState<MenuFilters>(DEFAULT_FILTERS);
  const [themePreference, setThemePreferenceState] =
    useState<ThemePreference>('auto');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('light');
  const [waiterCooldownUntil, setWaiterCooldownUntil] = useState<number>(0);

  const isOwnerAdmin = useMemo(
    () => isOwnerAdminUser(currentUser),
    [currentUser]
  );
  const isAdmin = isOwnerAdmin || isStaffAuthorized;

  // Hidratación inicial desde localStorage (config, menú, carrito, tema)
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
        barra: {
          ...DEFAULT_CONFIG.zonasQr.barra,
          ...savedConfig.zonasQr?.barra,
        },
      },
      faqs: savedConfig.faqs?.length ? savedConfig.faqs : DEFAULT_CONFIG.faqs,
    });
    const defaultZonasById = new Map(INITIAL_MENU.map((m) => [m.id, m.zonas]));
    const savedMenu = loadFromStorage<MenuItem[]>(
      STORAGE_KEYS.menu,
      INITIAL_MENU
    );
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
    setClientes(
      loadFromStorage<ClienteCRM[]>(STORAGE_KEYS.clientes, INITIAL_CLIENTES)
    );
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

  // Sincronización en tiempo real vía Firestore (gateado por rol de dueño / encargado / cliente)
  useEffect(() => {
    let unsubPedidos: Unsubscribe | null = null;
    let unsubLlamados: Unsubscribe | null = null;
    let unsubSelfStaff: Unsubscribe | null = null;
    let unsubAllStaff: Unsubscribe | null = null;

    const clearDataListeners = () => {
      unsubPedidos?.();
      unsubPedidos = null;
      unsubLlamados?.();
      unsubLlamados = null;
    };

    const attachManagerDataListeners = () => {
      clearDataListeners();
      setRealtimeReady(false);

      unsubPedidos = onSnapshot(
        collection(db, 'pedidos'),
        (snap) => {
          const next = snap.docs
            .map((d) => deserializePedido(d.data()))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setPedidos(next);
          setRealtimeReady(true);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pedidos')
      );

      unsubLlamados = onSnapshot(
        collection(db, 'llamados'),
        (snap) => {
          const next = snap.docs
            .map((d) => deserializeLlamado(d.data()))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setLlamados(next);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'llamados')
      );
    };

    const attachCustomerDataListeners = (uid: string) => {
      clearDataListeners();
      setLlamados([]);
      setRealtimeReady(false);

      unsubPedidos = onSnapshot(
        query(collection(db, 'pedidos'), where('customerUid', '==', uid)),
        (snap) => {
          const next = snap.docs
            .map((d) => deserializePedido(d.data()))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setPedidos(next);
          setRealtimeReady(true);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pedidos')
      );
    };

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      clearDataListeners();
      unsubSelfStaff?.();
      unsubSelfStaff = null;
      unsubAllStaff?.();
      unsubAllStaff = null;

      setCurrentUser(user);
      setAuthReady(true);
      setRealtimeReady(false);

      if (!user) {
        setIsStaffAuthorized(false);
        setRoleReady(true);
        setPedidos([]);
        setLlamados([]);
        setEncargados([]);
        return;
      }

      if (isOwnerAdminUser(user)) {
        setIsStaffAuthorized(true);
        setRoleReady(true);
        attachManagerDataListeners();

        unsubAllStaff = onSnapshot(
          collection(db, 'encargados'),
          (snap) => {
            const next = snap.docs
              .map((d) => deserializeEncargado(d.data()))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            setEncargados(next);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'encargados')
        );
        return;
      }

      setEncargados([]);
      const email = normalizeEmail(user.email);
      if (!user.emailVerified || !isValidLowercaseEmail(email)) {
        setIsStaffAuthorized(false);
        setRoleReady(true);
        attachCustomerDataListeners(user.uid);
        return;
      }

      setRoleReady(false);
      unsubSelfStaff = onSnapshot(
        doc(db, 'encargados', email),
        (staffSnap) => {
          const authorized = staffSnap.exists();
          setIsStaffAuthorized(authorized);
          setRoleReady(true);
          if (authorized) {
            attachManagerDataListeners();
          } else {
            attachCustomerDataListeners(user.uid);
          }
        },
        (err) =>
          handleFirestoreError(err, OperationType.GET, `encargados/${email}`)
      );
    });

    return () => {
      clearDataListeners();
      unsubSelfStaff?.();
      unsubAllStaff?.();
      unsubAuth();
    };
  }, []);

  // Sincronización entre pestañas del mismo navegador para menú y config
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.menu && e.newValue) {
        setMenu(loadFromStorage<MenuItem[]>(STORAGE_KEYS.menu, INITIAL_MENU));
      } else if (e.key === STORAGE_KEYS.config && e.newValue) {
        setConfig(
          loadFromStorage<RestaurantConfig>(STORAGE_KEYS.config, DEFAULT_CONFIG)
        );
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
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
    saveToStorage(STORAGE_KEYS.clientes, clientes);
  }, [hydrated, clientes]);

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

  const signInWithGoogle = useCallback(async () => {
    return ensureGoogleSignedIn();
  }, []);

  const signOutUser = useCallback(async () => {
    await signOutFirebase();
  }, []);

  const addEncargado = useCallback(
    async (
      rawEmail: string,
      rawNombre: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const email = normalizeEmail(rawEmail);
      if (!isValidLowercaseEmail(email)) {
        return {
          ok: false,
          error: 'Ingresá un correo válido (ej: nombre@gmail.com).',
        };
      }
      if (email === ADMIN_EMAIL.toLowerCase()) {
        return {
          ok: false,
          error: 'Ese correo ya es el administrador principal.',
        };
      }
      if (encargados.some((e) => e.email === email)) {
        return {
          ok: false,
          error: 'Ese correo ya está autorizado en el equipo.',
        };
      }
      const user = auth.currentUser;
      if (!user || !isOwnerAdminUser(user)) {
        return {
          ok: false,
          error: `Iniciá sesión como ${ADMIN_EMAIL} para autorizar encargados.`,
        };
      }

      const nombre = (rawNombre.trim() || email.split('@')[0]).slice(0, 80);
      const staffDoc: EncargadoStaff = {
        email,
        nombre,
        addedByUid: user.uid,
        createdAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'encargados', email), staffDoc);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `encargados/${email}`);
      }
      return { ok: true };
    },
    [encargados]
  );

  const removeEncargado = useCallback(async (rawEmail: string) => {
    const email = normalizeEmail(rawEmail);
    if (!email) return;
    try {
      await deleteDoc(doc(db, 'encargados', email));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `encargados/${email}`);
    }
  }, []);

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
            ? { ...c, cantidad: Math.min(99, c.cantidad + item.cantidad) }
            : c
        );
      }
      if (prev.length >= MAX_DISTINCT_CART_ITEMS) {
        return prev;
      }
      return [...prev, { ...item, cantidad: Math.min(99, item.cantidad) }];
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
            cantidad: Math.min(99, next[idx].cantidad + incoming.cantidad),
          };
        } else if (next.length < MAX_DISTINCT_CART_ITEMS) {
          next.push({ ...incoming, cantidad: Math.min(99, incoming.cantidad) });
        }
      }
      return next;
    });
  }, []);

  const updateCartQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.itemId === itemId
            ? { ...c, cantidad: Math.min(99, c.cantidad + delta) }
            : c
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
    () =>
      cart.reduce((acc, item) => acc + item.precioUnitario * item.cantidad, 0),
    [cart]
  );

  const submitPedido = useCallback(
    async (input: SubmitPedidoInput): Promise<SubmitPedidoResult> => {
      if (cart.length === 0) {
        return { ok: false };
      }

      const signInRes = await ensureGoogleSignedIn();
      if (!signInRes.user) {
        return { ok: false, authFallback: signInRes };
      }

      const clippedItems = cart.slice(0, MAX_DISTINCT_CART_ITEMS).map((c) => ({
        itemId: String(c.itemId).slice(0, 80),
        nombre: String(c.nombre).slice(0, 160),
        cantidad: Math.max(1, Math.min(99, Math.round(c.cantidad))),
        precioUnitario: Math.max(
          0,
          Math.min(10_000_000, Math.round(c.precioUnitario))
        ),
        notas: String(c.notas ?? '')
          .trim()
          .slice(0, 300),
      }));

      const subtotal = Math.min(
        50_000_000,
        clippedItems.reduce((acc, c) => acc + c.precioUnitario * c.cantidad, 0)
      );
      const costoEnvio = Math.max(
        0,
        Math.min(5_000_000, Math.round(input.costoEnvio ?? 0))
      );
      const total = subtotal + costoEnvio;

      const id = `ped-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const codigo = `BO-${Math.floor(100 + Math.random() * 900)}`;
      const createdAt = new Date().toISOString();

      const firestoreDoc = {
        id,
        codigo,
        customerUid: signInRes.user.uid,
        tipoEntrega: input.tipoEntrega,
        mesaId: String(input.mesaId ?? '')
          .trim()
          .slice(0, 32),
        horaExacta: String(input.horaExacta ?? '')
          .trim()
          .slice(0, 20),
        clienteNombre: String(input.clienteNombre ?? '')
          .trim()
          .slice(0, 120),
        clienteTelefono: String(input.clienteTelefono ?? '')
          .trim()
          .slice(0, 40),
        direccionEnvio: String(input.direccionEnvio ?? '')
          .trim()
          .slice(0, 240),
        notas: String(input.notas ?? '')
          .trim()
          .slice(0, 500),
        items: clippedItems,
        subtotal,
        costoEnvio,
        total,
        metodoPago: input.metodoPago,
        requiereFactura: Boolean(input.requiereFactura),
        transferenciaConfirmada: Boolean(input.transferenciaConfirmada),
        estado: 'nuevo' as EstadoPedido,
        createdAt,
      };

      try {
        await setDoc(doc(db, 'pedidos', id), firestoreDoc);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `pedidos/${id}`);
      }

      return { ok: true, pedido: deserializePedido(firestoreDoc) };
    },
    [cart]
  );

  const updatePedidoEstado = useCallback(
    async (pedidoId: string, estado: EstadoPedido) => {
      try {
        await updateDoc(doc(db, 'pedidos', pedidoId), { estado });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `pedidos/${pedidoId}`);
      }
    },
    []
  );

  const callWaiter = useCallback(
    async (mesaId: string, motivo: string): Promise<WaiterActionResult> => {
      const now = Date.now();
      if (waiterCooldownUntil > now) {
        return {
          ok: false,
          remainingSec: Math.ceil((waiterCooldownUntil - now) / 1000),
        };
      }

      const signInRes = await ensureGoogleSignedIn();
      if (!signInRes.user) {
        return { ok: false, remainingSec: 0, authFallback: signInRes };
      }

      const id = `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const firestoreCall = {
        id,
        customerUid: signInRes.user.uid,
        mesaId: (mesaId.trim() || 'BARRA').slice(0, 32),
        motivo: (motivo.trim() || 'Asistencia en mesa').slice(0, 240),
        resuelto: false,
        createdAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'llamados', id), firestoreCall);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `llamados/${id}`);
      }

      const nextCooldown = Date.now() + 60_000;
      setWaiterCooldownUntil(nextCooldown);
      return { ok: true, remainingSec: 60 };
    },
    [waiterCooldownUntil]
  );

  const resolveLlamado = useCallback(async (llamadoId: string) => {
    try {
      await updateDoc(doc(db, 'llamados', llamadoId), { resuelto: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `llamados/${llamadoId}`);
    }
  }, []);

  const closeMesaAccount = useCallback(
    async (
      mesaId: string,
      metodoPago: MetodoPago,
      requiereFactura: boolean
    ): Promise<{ ok: boolean; authFallback?: SignInResult }> => {
      const signInRes = await ensureGoogleSignedIn();
      if (!signInRes.user) {
        return { ok: false, authFallback: signInRes };
      }

      const id = `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const motivo = `Solicita la cuenta · Pago: ${metodoPago}${
        requiereFactura ? ' · Con factura A/B' : ''
      }`.slice(0, 240);

      const firestoreCall = {
        id,
        customerUid: signInRes.user.uid,
        mesaId: (mesaId.trim() || 'BARRA').slice(0, 32),
        motivo,
        resuelto: false,
        createdAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'llamados', id), firestoreCall);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `llamados/${id}`);
      }

      return { ok: true };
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
    setClientes(INITIAL_CLIENTES);
    setCart([]);
    setMenuFiltersState(DEFAULT_FILTERS);
    setThemePreferenceState('auto');
    setWaiterCooldownUntil(0);
  }, []);

  const value: RestaurantContextValue = {
    hydrated,
    authReady,
    roleReady,
    realtimeReady,
    currentUser,
    isAdmin,
    isOwnerAdmin,
    encargados,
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
    signInWithGoogle,
    signOutUser,
    addEncargado,
    removeEncargado,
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
