'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, Receipt } from 'lucide-react';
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 p-3 pb-4">
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-2 gap-2.5 rounded-3xl border border-border/70 bg-surface/80 p-2 shadow-elevated backdrop-blur-xl">
        <button
          type="button"
          onClick={onCallWaiter}
          className={`flex h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition active:scale-[0.98] ${
            remaining > 0
              ? 'bg-olive-soft text-olive'
              : 'bg-accent text-white shadow-sm hover:bg-accent-hover'
          }`}
        >
          <BellRing className={`h-4 w-4 ${remaining > 0 ? '' : 'animate-pulse'}`} />
          {remaining > 0
            ? `${remaining}s`
            : isBarra
            ? 'Bartender'
            : 'Mozo'}
        </button>

        <button
          type="button"
          onClick={onCloseAccount}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-bg/90 px-4 text-sm font-semibold text-ink transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
        >
          <Receipt className="h-4 w-4 text-accent" />
          Cuenta
        </button>
      </div>
    </div>
  );
}
