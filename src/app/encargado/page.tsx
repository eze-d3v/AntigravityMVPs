'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Bike,
  Check,
  CheckCircle2,
  Copy,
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
import { copyToClipboard, formatPrice } from '@/lib/format';
import {
  playOrderNotificationSound,
  unlockNotificationAudio,
} from '@/lib/notificationSound';
import { loadFromStorage, saveToStorage } from '@/lib/storage';
import type { LlamadoMozo, Pedido } from '@/types/restaurant';

type TabId = 'salon' | 'delivery' | 'stock' | 'clientes';

type LiveToast =
  | { kind: 'pedido'; pedido: Pedido }
  | { kind: 'llamado'; llamado: LlamadoMozo };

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
    roleReady,
    realtimeReady,
    currentUser,
    isAdmin,
    pedidos,
    llamados,
    signInWithGoogle,
    signOutUser,
  } = useRestaurant();

  const [tab, setTab] = useState<TabId>('salon');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState<LiveToast | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(
    null
  );
  const [signingIn, setSigningIn] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  const seenOrderIdsRef = useRef<Set<string> | null>(null);
  const seenCallIdsRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<number | null>(null);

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

  // Contadores de pedidos en estado "nuevo" y llamados pendientes por pestaña
  const newSalonOrdersCount = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          p.estado === 'nuevo' &&
          (p.tipoEntrega === 'mesa' || p.tipoEntrega === 'barra')
      ).length,
    [pedidos]
  );

  const activeCallsCount = useMemo(
    () => llamados.filter((l) => !l.resuelto).length,
    [llamados]
  );

  const salonBadgeCount = newSalonOrdersCount + activeCallsCount;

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

  const totalPendingNotifications = salonBadgeCount + newDeliveryCount;

  useEffect(() => {
    if (!isAdmin) {
      seenOrderIdsRef.current = null;
      seenCallIdsRef.current = null;
      setActiveToast(null);
    }
  }, [isAdmin]);

  const scheduleToastAutoClose = () => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast(null);
    }, 10_000);
  };

  // Detectar llegada en tiempo real de pedidos nuevos
  useEffect(() => {
    if (!isAdmin || !realtimeReady) return;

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
      setActiveToast({ kind: 'pedido', pedido: latest });
      setHighlightedOrderId(latest.id);
      if (soundEnabled) {
        playOrderNotificationSound();
      }
      scheduleToastAutoClose();
    }
  }, [isAdmin, realtimeReady, pedidos, soundEnabled]);

  // Detectar llegada en tiempo real de llamados de mozo nuevos
  useEffect(() => {
    if (!isAdmin || !realtimeReady) return;

    if (seenCallIdsRef.current === null) {
      seenCallIdsRef.current = new Set(llamados.map((c) => c.id));
      return;
    }

    const newlyArrived: LlamadoMozo[] = [];
    for (const c of llamados) {
      if (!seenCallIdsRef.current.has(c.id)) {
        seenCallIdsRef.current.add(c.id);
        if (!c.resuelto) {
          newlyArrived.push(c);
        }
      }
    }

    if (newlyArrived.length > 0) {
      const latest = newlyArrived[0];
      setActiveToast({ kind: 'llamado', llamado: latest });
      if (soundEnabled) {
        playOrderNotificationSound();
      }
      scheduleToastAutoClose();
    }
  }, [isAdmin, realtimeReady, llamados, soundEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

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
      isAdmin && totalPendingNotifications > 0
        ? `✓ (${totalPendingNotifications}) ${
            totalPendingNotifications === 1 ? 'Novedad' : 'Novedades'
          } · Encargados`
        : baseTitle;

    let link = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = buildFaviconDataUrl(isAdmin && totalPendingNotifications > 0);

    return () => {
      document.title = 'Brasa & Oliva — Carta Interactiva y Reservas';
    };
  }, [isAdmin, totalPendingNotifications]);

  const handleOpenToastTarget = (toast: LiveToast) => {
    if (toast.kind === 'pedido') {
      const targetTab = getOrderTab(toast.pedido);
      setTab(targetTab);
      setHighlightedOrderId(toast.pedido.id);
      setActiveToast(null);

      window.setTimeout(() => {
        const el = document.getElementById(`pedido-${toast.pedido.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else {
      setTab('salon');
      setActiveToast(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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

  const handleCopyCurrentEmail = async () => {
    if (!currentUser?.email) return;
    await copyToClipboard(currentUser.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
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
      newCount: salonBadgeCount,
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

  const checkingAccess = !authReady || !roleReady;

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
                    ? 'Sonido de alertas activado (tocar para silenciar)'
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

      {/* Toast flotante con tick cuando entra un pedido o llamado nuevo */}
      {isAdmin && activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 top-20 z-50 mx-auto max-w-md animate-fade-up sm:inset-x-auto sm:right-5 sm:w-96"
        >
          <div className="rounded-3xl border-2 border-accent bg-surface p-4 shadow-elevated ring-4 ring-accent/15">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-olive text-white shadow-sm">
                {activeToast.kind === 'pedido' ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <BellRing className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-olive">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    {activeToast.kind === 'pedido'
                      ? 'Nuevo pedido recibido'
                      : 'Llamado en salón'}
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

                {activeToast.kind === 'pedido' ? (
                  <>
                    <p className="mt-0.5 truncate text-sm font-bold text-ink">
                      {activeToast.pedido.codigo} ·{' '}
                      {getOrderDestinationLabel(activeToast.pedido)}
                      {activeToast.pedido.clienteNombre
                        ? ` · ${activeToast.pedido.clienteNombre}`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {activeToast.pedido.items.reduce(
                        (acc, i) => acc + i.cantidad,
                        0
                      )}{' '}
                      ítems ·{' '}
                      <strong className="text-ink">
                        {formatPrice(activeToast.pedido.total)}
                      </strong>
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-0.5 truncate text-sm font-bold text-ink">
                      {activeToast.llamado.mesaId === 'BARRA'
                        ? 'Barra'
                        : `Mesa ${activeToast.llamado.mesaId}`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {activeToast.llamado.motivo}
                    </p>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenToastTarget(activeToast)}
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-white transition hover:bg-accent-hover"
                >
                  Ir a{' '}
                  {activeToast.kind === 'pedido' &&
                  getOrderTab(activeToast.pedido) === 'delivery'
                    ? 'Delivery / Retiros'
                    : 'Salón / Mesas'}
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
                En vivo · {currentUser?.email}
              </span>
            )}
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent">
              Interno
            </span>
          </div>
        </div>

        {checkingAccess ? (
          <div className="rounded-3xl border border-border bg-surface p-10 text-center text-sm text-muted">
            Verificando acceso al tablero en tiempo real...
          </div>
        ) : !isAdmin ? (
          <div className="rounded-3xl border border-accent/40 bg-surface p-6 shadow-soft">
            {!currentUser ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Activar recepción de pedidos en tiempo real
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Iniciá sesión con una cuenta de encargado autorizada para
                    ver y atender pedidos y llamados al instante.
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
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-500" />
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-ink">
                      Este correo todavía no está autorizado como Encargado
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Iniciaste sesión como{' '}
                      <strong className="text-ink">{currentUser.email}</strong>.
                      Para atender llamados y pedidos con esta cuenta, agregala
                      desde <strong className="text-ink">Admin → Equipo</strong>{' '}
                      (con la cuenta principal{' '}
                      <strong className="text-ink">{ADMIN_EMAIL}</strong>) y
                      este tablero se habilitará solo al instante.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyCurrentEmail}
                    className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-border bg-elevated px-4 text-xs font-semibold text-ink hover:bg-bg"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-4 w-4 text-olive" /> Correo copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" /> Copiar {currentUser.email}
                      </>
                    )}
                  </button>

                  <Link
                    href="/admin#equipo"
                    className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-olive px-4 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <Users className="h-4 w-4" />
                    Ir a Admin → Autorizar encargados
                  </Link>

                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                      await handleAdminSignIn();
                    }}
                    className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-elevated"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cambiar de cuenta
                  </button>
                </div>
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
        ) : (
          <>
            {/* Pestañas con tick de notificación para pedidos "Nuevo" y llamados pendientes */}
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
                            ? 'pendiente nuevo'
                            : 'pendientes nuevos'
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
          </>
        )}
      </main>
    </div>
  );
}
