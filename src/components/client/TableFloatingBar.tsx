'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, Receipt, Utensils, Wine } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import type { QrContext } from '@/types/restaurant';

interface TableFloatingBarProps {
  qrContext: QrContext;
  onCallWaiter: () => void;
  onCloseAccount: () => void;
}

export function TableFloatingBar({
  qrContext,
  onCallWaiter,
  onCloseAccount,
}: TableFloatingBarProps) {
  const { waiterCooldownUntil } = useRestaurant();
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const tick = () => {
      const diff = Math.ceil((waiterCooldownUntil - Date.now()) / 1000);
      setRemaining(diff > 0 ? diff : 0);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [waiterCooldownUntil]);

  if (qrContext.tipo === 'general') return null;

  const isBarra = qrContext.tipo === 'barra';

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-3 py-2.5 shadow-elevated backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center gap-2">
        <div className="hidden items-center gap-2 pr-2 sm:flex">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive-soft text-olive">
            {isBarra ? (
              <Wine className="h-4 w-4" />
            ) : (
              <Utensils className="h-4 w-4" />
            )}
          </span>
          <div className="leading-tight">
            <span className="block text-xs font-bold text-ink">
              {qrContext.label}
            </span>
            <span className="text-[11px] text-muted">
              {isBarra ? 'Atención rápida' : 'Servicio en mesa'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCallWaiter}
          className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition active:scale-[0.98] ${
            remaining > 0
              ? 'border border-olive/30 bg-olive-soft text-olive'
              : 'bg-accent text-white shadow-sm hover:bg-accent-hover'
          }`}
        >
          <BellRing className={`h-4 w-4 ${remaining > 0 ? '' : 'animate-pulse'}`} />
          {remaining > 0
            ? `En camino (${remaining}s)`
            : isBarra
            ? 'Llamar al bartender'
            : 'Llamar al mozo'}
        </button>

        <button
          type="button"
          onClick={onCloseAccount}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-elevated px-4 text-sm font-semibold text-ink transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
        >
          <Receipt className="h-4 w-4 text-accent" />
          <span>{isBarra ? 'Cuenta' : 'Cerrar cuenta'}</span>
        </button>
      </div>
    </div>
  );
}
