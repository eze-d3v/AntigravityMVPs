'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Bike,
  CalendarCheck,
  CheckCircle2,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { Navbar } from '@/components/layout/Navbar';
import { LiveMenuSection } from '@/components/client/LiveMenuSection';
import { ItemDetailModal } from '@/components/client/ItemDetailModal';
import {
  GuidedCheckoutModal,
  type ExternalOrderMode,
} from '@/components/client/GuidedCheckoutModal';
import { ReservationModal } from '@/components/client/ReservationModal';
import { WhatsappFaqSection } from '@/components/client/WhatsappFaqSection';
import type { MenuItem } from '@/types/restaurant';

/**
 * Módulo 3 — Apartado de Encargos y Delivery (`/pedir`)
 * Separado del modo salón: Retiro/Delivery, menú filtrado por `delivery`,
 * carrito persistente, cierre guiado en 3 pasos, Reservas y FAQ.
 */
export default function PedirPage() {
  const {
    config,
    cart,
    cartCount,
    cartSubtotal,
    pendingRemovalCount,
    checkoutDraft,
    updateCheckoutDraft,
  } = useRestaurant();
  const mode: ExternalOrderMode =
    checkoutDraft.orderMode === 'delivery' ? 'delivery' : 'pickup';
  const setMode = (next: ExternalOrderMode) =>
    updateCheckoutDraft({ orderMode: next });
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (label: string) => {
    setToast(`Sumado: ${label}`);
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className={`min-h-screen bg-bg ${cart.length > 0 ? 'pb-28' : 'pb-10'}`}>
      <Navbar
        backHref="/"
        pageLabel="Carta y encargos"
        onOpenCart={() => setCheckoutOpen(true)}
      />

      <main>
        {/* Selector inicial simple: Retiro vs Delivery */}
        <section className="mx-auto max-w-5xl px-4 pb-6 pt-5">
          <div className="rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-5">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">
              ¿Cómo querés pedir?
            </h1>
            <p className="mt-0.5 text-xs text-muted sm:text-sm">
              Armá tu pedido en 3 pasos y cerralo directo por WhatsApp.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('pickup')}
                className={`flex min-h-[68px] flex-col items-start justify-center rounded-2xl border p-3.5 text-left transition ${
                  mode === 'pickup'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-ink hover:bg-surface'
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <Store className="h-4 w-4" />
                  Retiro en local
                </span>
                <span className="mt-0.5 text-[11px] opacity-80">
                  Sin envío · horario exacto
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMode('delivery')}
                className={`flex min-h-[68px] flex-col items-start justify-center rounded-2xl border p-3.5 text-left transition ${
                  mode === 'delivery'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-ink hover:bg-surface'
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <Bike className="h-4 w-4" />
                  Delivery
                </span>
                <span className="mt-0.5 text-[11px] opacity-80">
                  ~{config.delivery.tiempoEstimadoMin} min ·{' '}
                  {formatPrice(config.delivery.costoEnvio)}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Menú unificado filtrado para Delivery / Take Away */}
        <LiveMenuSection
          zoneFilter="delivery"
          heading="Elegí tus platos"
          onSelectItem={setSelectedItem}
        />

        {/* Complemento limpio: Reservar mesa en el local */}
        <section className="mx-auto max-w-5xl px-4 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-surface p-5 shadow-soft">
            <div>
              <p className="font-serif text-lg font-semibold text-ink">
                ¿Preferís venir a comer al local?
              </p>
              <p className="text-xs text-muted">
                Reservá tu mesa en Patio, Salón o Barra en menos de un minuto.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReserveOpen(true)}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-border bg-elevated px-5 text-sm font-semibold text-ink transition hover:border-olive hover:bg-olive-soft"
            >
              <CalendarCheck className="h-4 w-4 text-olive" />
              Reservar mesa
            </button>
          </div>
        </section>

        {/* Complemento: FAQ / Bot de WhatsApp */}
        <div id="faq" className="scroll-mt-20">
          <WhatsappFaqSection />
        </div>
      </main>

      {/* Footer limpio — SIN links a /encargado ni /admin */}
      <footer className="px-4 py-6 text-center text-xs text-muted">
        {config.nombre} · {config.horarios.textoResumen}
      </footer>

      {/* Única acción principal fija cuando hay ítems o pendientes en 0 */}
      {cart.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 p-3 pb-4">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="pointer-events-auto mx-auto flex h-14 w-full max-w-lg items-center justify-between rounded-2xl bg-accent px-5 text-white shadow-elevated transition hover:bg-accent-hover active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0
                ? `${cartCount} ${cartCount === 1 ? 'ítem' : 'ítems'} · ${formatPrice(
                    cartSubtotal
                  )}`
                : `${pendingRemovalCount} pendiente${
                    pendingRemovalCount === 1 ? '' : 's'
                  } de baja`}
            </span>
            <span className="flex items-center gap-1 text-sm font-bold">
              {cartCount > 0 ? 'Continuar' : 'Revisar'}
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Toast discreto */}
      {toast && (
        <div
          className={`animate-fade-up fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-bg shadow-elevated ${
            cart.length > 0 ? 'bottom-24' : 'bottom-6'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span className="max-w-[240px] truncate">{toast}</span>
        </div>
      )}

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onSelectItem={setSelectedItem}
        onAddedFeedback={showToast}
      />

      <GuidedCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        mode={mode}
        onModeChange={setMode}
      />

      <ReservationModal
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
      />
    </div>
  );
}
