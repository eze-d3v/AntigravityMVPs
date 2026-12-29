'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  MessageCircle,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { getRestaurantLiveStatus } from '@/lib/status';
import { Navbar } from '@/components/layout/Navbar';
import { SafeImage } from '@/components/ui/SafeImage';

interface HubLandingProps {
  onReservar: () => void;
  onHelpChoose: () => void;
}

/**
 * Módulo 1 — Hub de entrada limpio (`/`)
 * Sin carrito, sin links internos, sin saturar: hero + estado + SOLO 3 botones grandes.
 */
export function HubLanding({ onReservar, onHelpChoose }: HubLandingProps) {
  const { config } = useRestaurant();
  const [showStory, setShowStory] = useState(false);
  const status = getRestaurantLiveStatus(config);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <Navbar />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6 sm:py-10">
        <div className="overflow-hidden rounded-[2rem] border border-border bg-surface shadow-soft">
          {/* Hero visual */}
          <div className="relative h-64 w-full sm:h-80">
            <SafeImage mediaKey="hero" priority className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

            <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-md ${
                  status.isOpen
                    ? 'bg-emerald-950/75 text-emerald-200 ring-1 ring-emerald-400/30'
                    : 'bg-stone-900/75 text-stone-200 ring-1 ring-white/20'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    status.isOpen
                      ? 'animate-pulse bg-emerald-400'
                      : 'bg-stone-400'
                  }`}
                />
                {status.label}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md ring-1 ring-white/15">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
                {status.detail}
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-7 sm:right-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">
                {config.nombre}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-semibold leading-[1.1] tracking-tight text-white sm:text-4xl">
                {config.tagline}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                {config.descripcionCorta}
              </p>
            </div>
          </div>

          {/* SOLO 3 botones grandes principales */}
          <div className="space-y-3 p-5 sm:p-6">
            <Link
              href="/pedir"
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-accent px-5 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98]"
            >
              <UtensilsCrossed className="h-5 w-5" />
              Ver la carta / Pedir para llevar
            </Link>

            <button
              type="button"
              onClick={onReservar}
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border border-border bg-elevated px-5 py-4 text-base font-semibold text-ink transition hover:border-olive hover:bg-olive-soft active:scale-[0.98]"
            >
              <CalendarCheck className="h-5 w-5 text-olive" />
              Reservar mesa
            </button>

            <button
              type="button"
              onClick={onHelpChoose}
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface px-5 py-4 text-base font-semibold text-ink transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
            >
              <Sparkles className="h-5 w-5 text-accent" />
              Ayudame a elegir
            </button>
          </div>

          {/* Historia breve desplegable */}
          <div className="border-t border-border/70 px-5 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <MapPin className="h-3.5 w-3.5 text-accent" />
                {config.direccion}
              </span>

              <button
                type="button"
                onClick={() => setShowStory((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Nuestra historia
                {showStory ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {showStory && (
              <div className="animate-fade-up mt-3 grid gap-3 rounded-2xl bg-elevated p-4 sm:grid-cols-[120px_1fr] sm:items-center">
                <div className="h-24 overflow-hidden rounded-xl">
                  <SafeImage mediaKey="historia" className="h-full w-full" />
                </div>
                <p className="text-sm leading-relaxed text-ink/90">
                  {config.historia}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer limpio — SIN links a /encargado ni /admin */}
      <footer className="border-t border-border/70 px-4 py-6 text-center text-xs text-muted">
        <p className="font-serif text-sm font-semibold text-ink">
          {config.nombre}
        </p>
        <p className="mt-1">{config.horarios.textoResumen}</p>
        <Link
          href="/pedir#faq"
          className="mt-2.5 inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Preguntas frecuentes y WhatsApp
        </Link>
      </footer>
    </div>
  );
}
