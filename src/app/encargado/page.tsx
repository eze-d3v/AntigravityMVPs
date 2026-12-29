'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bike,
  Check,
  CheckCircle2,
  LogIn,
  LogOut,
  Settings,
  ShieldAlert,
  Users,
  Utensils,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { PedidosTab } from '@/components/encargado/PedidosTab';
import { MenuExpressTab } from '@/components/encargado/MenuExpressTab';
import { ClientesCrmTab } from '@/components/encargado/ClientesCrmTab';
import { AuthFallbackNotice } from '@/components/ui/AuthFallbackNotice';
import { useRestaurant } from '@/context/RestaurantContext';
import { ADMIN_EMAIL, type SignInResult } from '@/lib/firebase';
import { formatPrice } from '@/lib/format';
import {
  playOrderNotificationSound,
  unlockNotificationAudio,
} from '@/lib/notificationSound';
import { loadFromStorage, saveToStorage } from '@/lib/storage';
import type { Pedido } from '@/types/restaurant';

type TabId = 'salon' | 'delivery' | 'stock' | 'clientes';

const SOUND_STORAGE_KEY = 'bo_encargado_sound_v1';

function getOrderTab(pedido: Pedido): 'salon' | 'delivery' {
  return pedido.tipoEntrega === 'mesa' || pedido.tipoEntrega === 'barra'
    ? 'salon'
    : 'delivery';
}

function getOrderDestinationLabel(pedido: Pedido): string {
  if (pedido.tipoEntrega === 'mesa') {
    return `Mesa ${pedido.mesaId || '?'}`;
  }
  if (pedido.tipoEntrega === 'barra') {
    return 'Barra';
  }
  if (pedido.tipoEntrega === 'delivery') {
    return 'Delivery';
  }
  if (pedido.tipoEntrega === 'retiro') {
    return 'Retiro en local';
  }
  return 'Encargo en local';
}

function buildFaviconDataUrl(hasUnread: boolean): string {
  const svg = hasUnread
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#B8532F"/><path d="M20 33l8 8 16-18" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#1C1917"/><circle cx="32" cy="32" r="14" fill="#D98A4E"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function EncargadoPage() {
  const {
    authReady,
    realtimeReady,
    currentUser,
    isAdmin,
    pedidos,
    signInWithGoogle,
    signOutUser,
  } = useRestaurant();

  const [tab, setTab] = useState<TabId>('salon');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState<Pedido | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(
    null
  );
  const [signingIn, setSigningIn] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  const seenOrderIdsRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Hidratar preferencia de sonido
  useEffect(() => {
    setSoundEnabled(loadFromStorage<boolean>(SOUND_STORAGE_KEY, true));
  }, []);

  const toggleSound = () => {
    unlockNotificationAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      saveToStorage(SOUND_STORAGE_KEY, next);
      if (next) {
        playOrderNotificationSound();
      }
      return next;
    });
  };

  // Contadores de pedidos en estado "nuevo" por pestaña
  const newSalonCount = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          p.estado === 'nuevo' &&
          (p.tipoEntrega === 'mesa' || p.tipoEntrega === 'barra')
      ).length,
    [pedidos]
  );

  const newDeliveryCount = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          p.estado === 'nuevo' &&
          p.tipoEntrega !== 'mesa' &&
          p.tipoEntrega !== 'barra'
      ).length,
    [pedidos]
  );

  const totalNewCount = newSalonCount + newDeliveryCount;

  // Reiniciar baseline de pedidos vistos si cambia el usuario autenticado
  useEffect(() => {
    if (!isAdmin) {
      seenOrderIdsRef.current = null;
      setActiveToast(null);
    }
  }, [isAdmin]);

  // Detectar llegada en tiempo real de pedidos nuevos
  useEffect(() => {
    if (!isAdmin || !realtimeReady) return;

    // Primera carga del snapshot: registrar existentes sin disparar sonido viejo
    if (seenOrderIdsRef.current === null) {
      seenOrderIdsRef.current = new Set(pedidos.map((p) => p.id));
      return;
    }

    const newlyArrived: Pedido[] = [];
    for (const p of pedidos) {
      if (!seenOrderIdsRef.current.has(p.id)) {
        seenOrderIdsRef.current.add(p.id);
        if (p.estado === 'nuevo') {
          newlyArrived.push(p);
        }
      }
    }

    if (newlyArrived.length > 0) {
      const latest = newlyArrived[0];
      setActiveToast(latest);
      setHighlightedOrderId(latest.id);

      if (soundEnabled) {
        playOrderNotificationSound();
      }

      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast((curr) => (curr?.id === latest.id ? null : curr));
      }, 10_000);
    }
  }, [isAdmin, realtimeReady, pedidos, soundEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Limpiar highlight visual después de unos segundos o cuando el pedido deja de ser nuevo
  useEffect(() => {
    if (!highlightedOrderId) return;
    const timer = window.setTimeout(() => {
      setHighlightedOrderId(null);
    }, 6_000);
    return () => window.clearTimeout(timer);
  }, [highlightedOrderId]);

  // Aviso en la pestaña del navegador (título + favicon con tilde)
  useEffect(() => {
    const baseTitle = 'Tablero Encargados — Brasa & Oliva';
    document.title =
      totalNewCount > 0
        ? `✓ (${totalNewCount}) ${
            totalNewCount === 1 ? 'Nuevo pedido' : 'Nuevos pedidos'
          } · Encargados`
        : baseTitle;

    let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = buildFaviconDataUrl(totalNewCount > 0);

    return () => {
      document.title = 'Brasa & Oliva — Carta Interactiva y Reservas';
    };
  }, [totalNewCount]);

  const handleOpenToastOrder = (pedido: Pedido) => {
    const targetTab = getOrderTab(pedido);
    setTab(targetTab);
    setHighlightedOrderId(pedido.id);
    setActiveToast(null);

    window.setTimeout(() => {
      const el = document.getElementById(`pedido-${pedido.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleAdminSignIn = async () => {
    if (signingIn) return;
    unlockNotificationAudio();
    setSigningIn(true);
    setAuthFallback(null);
    try {
      const res = await signInWithGoogle();
      if (!res.user) {
        setAuthFallback(res);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const tabs: {
    id: TabId;
    label: string;
    icon: React.ElementType;
    newCount?: number;
  }[] = [
    {
      id: 'salon',
      label: 'Salón / Mesas',
      icon: Utensils,
      newCount: newSalonCount,
    },
    {
      id: 'delivery',
      label: 'Delivery / Retiros',
      icon: Bike,
      newCount: newDeliveryCount,
    },
    { id: 'stock', label: 'Stock rápido', icon: UtensilsCrossed },
    { id: 'clientes', label: 'Clientes', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-bg pb-16">
      <Navbar
        backHref="/"
        pageLabel="Encargados"
        rightSlot={
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={toggleSound}
                title={
                  soundEnabled
                    ? 'Sonido de nuevos pedidos activado (tocar para silenciar)'
                    : 'Sonido silenciado (tocar para activar)'
                }
                aria-label={
                  soundEnabled ? 'Silenciar notificaciones' : 'Activar sonido'
                }
                className={`flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                  soundEnabled
                    ? 'border-olive/40 bg-olive-soft text-olive'
                    : 'border-border bg-surface text-muted hover:bg-elevated'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {soundEnabled ? 'Sonido' : 'Mudo'}
                </span>
              </button>
            )}
            <Link
              href="/admin"
              className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-elevated"
            >
              <Settings className="h-4 w-4 text-accent" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        }
      />

      {/* Toast flotante con tick cuando entra un pedido nuevo */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 top-20 z-50 mx-auto max-w-md animate-fade-up sm:inset-x-auto sm:right-5 sm:w-96"
        >
          <div className="rounded-3xl border-2 border-accent bg-surface p-4 shadow-elevated ring-4 ring-accent/15">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-olive text-white shadow-sm">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-olive">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    Nuevo pedido recibido
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveToast(null)}
                    aria-label="Cerrar notificación"
                    className="rounded-full p-1 text-muted hover:bg-elevated hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold text-ink">
                  {activeToast.codigo} · {getOrderDestinationLabel(activeToast)}
                  {activeToast.clienteNombre
                    ? ` · ${activeToast.clienteNombre}`
                    : ''}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {activeToast.items.reduce((acc, i) => acc + i.cantidad, 0)}{' '}
                  ítems ·{' '}
                  <strong className="text-ink">
                    {formatPrice(activeToast.total)}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenToastOrder(activeToast)}
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-white transition hover:bg-accent-hover"
                >
                  Ir a{' '}
                  {getOrderTab(activeToast) === 'salon'
                    ? 'Salón / Mesas'
                    : 'Delivery / Retiros'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Tablero del día
            </h1>
            <p className="text-sm text-muted">
              Salón, delivery, stock/precios/demora y clientes frecuentes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-olive/30 bg-olive-soft px-3 py-1 text-xs font-bold text-olive">
                <span className="h-2 w-2 animate-pulse rounded-full bg-olive" />
                En vivo
              </span>
            )}
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
              Interno
            </span>
          </div>
        </div>

        {/* Estado de autenticación del Encargado para recibir pedidos en tiempo real */}
        {authReady && !isAdmin && (
          <div className="mb-6 rounded-3xl border border-accent/40 bg-surface p-5 shadow-soft">
            {!currentUser ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Activar recepción de pedidos en tiempo real
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Iniciá sesión con la cuenta del local para recibir pedidos y
                    alertas al instante desde cualquier dispositivo.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleAdminSignIn}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  {signingIn ? 'Conectando...' : 'Conectar con Google'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                  <div>
                    <h2 className="text-sm font-bold text-ink">
                      Sesión iniciada como {currentUser.email}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      El tablero de encargados está habilitado para{' '}
                      <strong className="text-ink">{ADMIN_EMAIL}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    await handleAdminSignIn();
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-border bg-elevated px-4 text-xs font-semibold text-ink hover:bg-surface"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cambiar de cuenta
                </button>
              </div>
            )}

            {authFallback && (
              <div className="mt-4">
                <AuthFallbackNotice
                  fallback={authFallback}
                  onRetry={handleAdminSignIn}
                />
              </div>
            )}
          </div>
        )}

        {/* Pestañas con tick de notificación para pedidos en estado "Nuevo" */}
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            const hasNew = (t.newCount ?? 0) > 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  unlockNotificationAudio();
                  setTab(t.id);
                }}
                className={`relative inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition ${
                  active
                    ? 'border-ink bg-ink text-bg shadow-sm'
                    : hasNew
                    ? 'border-accent bg-accent-soft/60 text-ink ring-2 ring-accent/20 hover:bg-accent-soft'
                    : 'border-border bg-surface text-ink hover:bg-elevated'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>

                {hasNew && (
                  <span
                    title={`${t.newCount} ${
                      t.newCount === 1
                        ? 'pedido nuevo sin tomar'
                        : 'pedidos nuevos sin tomar'
                    }`}
                    className="inline-flex h-6 items-center gap-1 rounded-full bg-accent px-2 text-xs font-extrabold text-white shadow-sm animate-pulse"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    {t.newCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === 'salon' && (
          <PedidosTab
            scope="salon"
            highlightedOrderId={highlightedOrderId}
          />
        )}
        {tab === 'delivery' && (
          <PedidosTab
            scope="externos"
            highlightedOrderId={highlightedOrderId}
          />
        )}
        {tab === 'stock' && <MenuExpressTab />}
        {tab === 'clientes' && <ClientesCrmTab />}
      </main>
    </div>
  );
}
