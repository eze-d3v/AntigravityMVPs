'use client';

import React from 'react';
import { Clock, Gamepad2, Sparkles, Utensils, Wine } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { getRestaurantLiveStatus } from '@/lib/status';
import { Navbar } from '@/components/layout/Navbar';
import { ContextCombosStrip } from './ContextCombosStrip';
import { LiveMenuSection } from './LiveMenuSection';
import { TableFloatingBar } from './TableFloatingBar';
import type { MenuItem, QrContext } from '@/types/restaurant';

interface InVenueExperienceProps {
  qrContext: QrContext;
  onSelectItem: (item: MenuItem) => void;
  onOpenCart: () => void;
  onOpenHelpChoose: () => void;
  onOpenGame: () => void;
  onCallWaiter: () => void;
  onCloseAccount: () => void;
  onAddedFeedback: (label: string) => void;
}

/**
 * Módulo 2 — Experiencia en el local (`/?mesa=12` y `/?zona=barra`)
 * Enfocada en la zona del QR, tarjetas limpias y barra inferior translúcida (Mozo + Cuenta).
 */
export function InVenueExperience({
  qrContext,
  onSelectItem,
  onOpenCart,
  onOpenHelpChoose,
  onOpenGame,
  onCallWaiter,
  onCloseAccount,
  onAddedFeedback,
}: InVenueExperienceProps) {
  const { config } = useRestaurant();
  const status = getRestaurantLiveStatus(config);
  const isBarra = qrContext.tipo === 'barra';

  return (
    <div className="min-h-screen bg-bg pb-28">
      <Navbar qrContext={qrContext} onOpenCart={onOpenCart} />

      <main>
        {/* Cabecera compacta contextual (sin saturar) */}
        <section className="mx-auto max-w-5xl px-4 pb-5 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-surface p-4 shadow-soft sm:p-5">
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-olive-soft px-2.5 py-0.5 text-[11px] font-bold text-olive">
                  {isBarra ? (
                    <Wine className="h-3.5 w-3.5" />
                  ) : (
                    <Utensils className="h-3.5 w-3.5" />
                  )}
                  {qrContext.label}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  {status.detail}
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold tracking-tight text-ink">
                {isBarra
                  ? config.zonasQr.barra.titulo
                  : config.zonasQr.mesa.titulo}
              </h1>
              <p className="mt-0.5 text-xs text-muted sm:text-sm">
                {isBarra
                  ? config.zonasQr.barra.subtitulo
                  : config.zonasQr.mesa.subtitulo}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenHelpChoose}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-border bg-elevated px-4 text-sm font-semibold text-ink transition hover:border-accent hover:bg-accent-soft"
            >
              <Sparkles className="h-4 w-4 text-accent" />
              Ayudame a elegir
            </button>
          </div>
        </section>

        {/* Combos prioritarios según contexto */}
        <ContextCombosStrip
          qrContext={qrContext}
          onAddedFeedback={onAddedFeedback}
        />

        {/* Carta unificada filtrada por zona */}
        <LiveMenuSection
          zoneFilter={isBarra ? 'barra' : 'salon'}
          prioritizeBarra={isBarra}
          heading={isBarra ? 'Tragos, promos y picadas' : 'Carta de salón'}
          onSelectItem={onSelectItem}
        />

        {/* Acceso discreto al juego de espera */}
        <section className="mx-auto max-w-5xl px-4 pb-8">
          <button
            type="button"
            onClick={onOpenGame}
            className="flex w-full items-center justify-between gap-3 rounded-3xl border border-border bg-surface p-4 text-left shadow-soft transition hover:border-accent/50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Gamepad2 className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-base font-semibold text-ink">
                  Mientras sale tu pedido
                </p>
                <p className="text-xs text-muted">
                  Trivia gastronómica express o cartas de charla para la mesa.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-elevated px-3 py-1.5 text-xs font-semibold text-ink">
              Jugar
            </span>
          </button>
        </section>
      </main>

      {/* Footer minimalista — SIN links a /encargado ni /admin */}
      <footer className="px-4 py-4 text-center text-xs text-muted">
        {config.nombre} · {config.direccion}
      </footer>

      {/* Única barra inferior flotante translúcida: Mozo + Cuenta */}
      <TableFloatingBar
        qrContext={qrContext}
        onCallWaiter={onCallWaiter}
        onCloseAccount={onCloseAccount}
      />
    </div>
  );
}
