'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Flame,
  Moon,
  ShoppingBag,
  Sun,
  SunMoon,
  Wine,
  Utensils,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { getRestaurantLiveStatus } from '@/lib/status';
import type { QrContext } from '@/types/restaurant';

interface NavbarProps {
  qrContext?: QrContext;
  backHref?: string;
  pageLabel?: string;
  onOpenCart?: () => void;
  rightSlot?: React.ReactNode;
}

export function Navbar({
  qrContext,
  backHref,
  pageLabel,
  onOpenCart,
  rightSlot,
}: NavbarProps) {
  const { config, cartCount, themePreference, resolvedTheme, cycleThemePreference } =
    useRestaurant();
  const status = getRestaurantLiveStatus(config);

  const themeTitle =
    themePreference === 'auto'
      ? `Tema automático (${resolvedTheme === 'dark' ? 'Noche' : 'Día'})`
      : themePreference === 'light'
      ? 'Tema claro fijo'
      : 'Tema oscuro fijo';

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-bg/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {backHref ? (
            <Link
              href={backHref}
              aria-label="Volver"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:bg-elevated"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/"
              className="flex items-center gap-2 text-ink transition hover:opacity-85"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-accent text-white shadow-sm">
                <Flame className="h-5 w-5" />
              </span>
              <span className="truncate font-serif text-lg font-semibold tracking-tight">
                {config.nombre}
              </span>
            </Link>
          )}

          {backHref && (
            <span className="truncate font-serif text-lg font-semibold tracking-tight text-ink">
              {pageLabel ?? config.nombre}
            </span>
          )}

          {qrContext && qrContext.tipo !== 'general' && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-olive-soft px-2.5 py-1 text-xs font-semibold text-olive">
              {qrContext.tipo === 'barra' ? (
                <Wine className="h-3.5 w-3.5" />
              ) : (
                <Utensils className="h-3.5 w-3.5" />
              )}
              {qrContext.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              status.isOpen
                ? 'border-olive/30 bg-olive-soft text-olive'
                : 'border-border bg-elevated text-muted'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                status.isOpen ? 'bg-olive' : 'bg-muted'
              }`}
            />
            {status.isOpen ? `Abierto · ${status.demoraEstimadaMin}m` : 'Cerrado'}
          </span>

          <button
            type="button"
            onClick={cycleThemePreference}
            title={themeTitle}
            aria-label={themeTitle}
            className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-ink transition hover:bg-elevated"
          >
            {themePreference === 'auto' ? (
              <SunMoon className="h-4 w-4 text-accent" />
            ) : themePreference === 'light' ? (
              <Sun className="h-4 w-4 text-accent" />
            ) : (
              <Moon className="h-4 w-4 text-accent" />
            )}
            <span className="hidden text-[11px] uppercase tracking-wider text-muted md:inline">
              {themePreference === 'auto'
                ? 'Auto'
                : themePreference === 'light'
                ? 'Día'
                : 'Noche'}
            </span>
          </button>

          {rightSlot}

          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Abrir pedido (${cartCount})`}
              className="relative flex h-10 items-center gap-1.5 rounded-full bg-ink px-3.5 text-sm font-semibold text-bg transition hover:opacity-90"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Pedido</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
