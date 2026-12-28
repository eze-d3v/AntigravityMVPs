'use client';

import React, { useState } from 'react';
import {
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Sparkles,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { getRestaurantLiveStatus } from '@/lib/status';
import { SafeImage } from '@/components/ui/SafeImage';
import type { QrContext } from '@/types/restaurant';

interface HeroSectionProps {
  qrContext: QrContext;
  onVerMenu: () => void;
  onDecideForMe: () => void;
  onReservar: () => void;
}

export function HeroSection({
  qrContext,
  onVerMenu,
  onDecideForMe,
  onReservar,
}: HeroSectionProps) {
  const { config } = useRestaurant();
  const [showStory, setShowStory] = useState(false);
  const status = getRestaurantLiveStatus(config);

  const isBarra = qrContext.tipo === 'barra';
  const isMesa = qrContext.tipo === 'mesa';

  const heroTitle = isBarra
    ? config.zonasQr.barra.titulo
    : isMesa
    ? `${config.zonasQr.mesa.titulo} · ${qrContext.label}`
    : config.tagline;

  const heroCopy = isBarra
    ? config.zonasQr.barra.subtitulo
    : isMesa
    ? config.zonasQr.mesa.subtitulo
    : config.descripcionCorta;

  const menuCtaLabel = isBarra
    ? config.zonasQr.barra.ctaPrincipal
    : isMesa
    ? config.zonasQr.mesa.ctaPrincipal
    : 'Ver menú';

  return (
    <section className="mx-auto max-w-5xl px-4 pt-4 pb-8 sm:pt-6">
      <div className="relative overflow-hidden rounded-[2rem] border border-border bg-surface shadow-soft">
        {/* Imagen protagonista */}
        <div className="relative h-72 w-full sm:h-96">
          <SafeImage
            mediaKey={isBarra ? 'ambienteBarra' : 'hero'}
            priority
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

          {/* Estado en vivo + contexto */}
          <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center gap-2 sm:left-6 sm:top-6">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-md ${
                status.isOpen
                  ? 'bg-emerald-950/75 text-emerald-200 ring-1 ring-emerald-400/30'
                  : 'bg-stone-900/75 text-stone-200 ring-1 ring-white/20'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  status.isOpen ? 'animate-pulse bg-emerald-400' : 'bg-stone-400'
                }`}
              />
              {status.label}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md ring-1 ring-white/15">
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              {status.detail}
            </span>

            {isBarra && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/90 px-3 py-1.5 text-xs font-bold text-stone-950">
                <Wine className="h-3.5 w-3.5" />
                Modo Barra
              </span>
            )}
          </div>

          {/* Título editorial */}
          <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">
              {config.nombre}
            </p>
            <h1 className="mt-1.5 max-w-2xl font-serif text-3xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl">
              {heroTitle}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              {heroCopy}
            </p>
          </div>
        </div>

        {/* Botones principales grandes */}
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:p-6">
          <button
            type="button"
            onClick={onVerMenu}
            className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98]"
          >
            {isBarra ? (
              <Wine className="h-5 w-5" />
            ) : (
              <UtensilsCrossed className="h-5 w-5" />
            )}
            {menuCtaLabel}
          </button>

          <button
            type="button"
            onClick={onDecideForMe}
            className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border border-border bg-elevated px-5 py-3.5 text-base font-semibold text-ink transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
          >
            <Sparkles className="h-5 w-5 text-accent" />
            Decidí por mí
          </button>

          <button
            type="button"
            onClick={onReservar}
            className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface px-5 py-3.5 text-base font-semibold text-ink transition hover:border-olive hover:bg-olive-soft active:scale-[0.98]"
          >
            <CalendarCheck className="h-5 w-5 text-olive" />
            Reservar
          </button>
        </div>

        {/* Historia desplegable minimalista */}
        <div className="border-t border-border/70 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              {config.direccion}
            </span>

            <button
              type="button"
              onClick={() => setShowStory((s) => !s)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent transition hover:underline"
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
            <div className="animate-fade-up mt-3 grid gap-4 rounded-2xl bg-elevated p-4 sm:grid-cols-[140px_1fr] sm:items-center">
              <div className="h-28 overflow-hidden rounded-xl sm:h-24">
                <SafeImage mediaKey="historia" className="h-full w-full" />
              </div>
              <p className="text-sm leading-relaxed text-ink/90">
                {config.historia}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
