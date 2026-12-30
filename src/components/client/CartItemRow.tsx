'use client';

import React from 'react';
import { Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type { CartItem } from '@/types/restaurant';

interface CartItemRowProps {
  item: CartItem;
  stockCap: number;
  compact?: boolean;
  onUpdateQty: (itemId: string, delta: number) => void;
  onConfirmRemove: (itemId: string) => void;
  onRestore: (itemId: string) => void;
}

/**
 * Fila minimalista del carrito con soporte para:
 * - Ítem en cantidad 0 (`pendingRemoval`): atenuado (`opacity-50`), excluido del total
 *   y confirmación inline "¿Eliminar?" (Quitar / Volver a 1).
 * - Tope de stock por ítem (`stockCap`).
 */
export function CartItemRow({
  item,
  stockCap,
  compact = false,
  onUpdateQty,
  onConfirmRemove,
  onRestore,
}: CartItemRowProps) {
  const isPending = Boolean(item.pendingRemoval) || item.cantidad === 0;
  const atStockCap = !isPending && stockCap > 0 && item.cantidad >= stockCap;

  if (isPending) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-bg p-3 transition">
        <div className="flex items-center gap-3 opacity-50">
          <div
            className={`${
              compact ? 'h-11 w-11' : 'h-12 w-12'
            } shrink-0 overflow-hidden rounded-xl`}
          >
            <SafeImage mediaKey={item.imagenKey} className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink line-through">
              {item.nombre}
            </p>
            <p className="text-[11px] text-muted">
              Cantidad 0 · no suma al total
            </p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-muted">
            {formatPrice(0)}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <span className="text-xs font-semibold text-ink">¿Eliminar?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRestore(item.itemId)}
              disabled={stockCap <= 0}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-xs font-semibold text-ink transition hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Volver a 1
            </button>
            <button
              type="button"
              onClick={() => onConfirmRemove(item.itemId)}
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-red-500/15 px-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/25 dark:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Quitar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-bg p-3">
      <div
        className={`${
          compact ? 'h-12 w-12' : 'h-14 w-14'
        } shrink-0 overflow-hidden rounded-xl`}
      >
        <SafeImage mediaKey={item.imagenKey} className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{item.nombre}</p>
        <p className="text-xs font-bold text-accent">
          {formatPrice(item.precioUnitario * item.cantidad)}
        </p>
        {item.notas && (
          <p className="truncate text-[11px] text-muted">Nota: {item.notas}</p>
        )}
        {atStockCap && (
          <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
            Máx. stock ({stockCap})
          </p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onUpdateQty(item.itemId, -1)}
          aria-label={item.cantidad === 1 ? 'Poner en 0' : 'Restar'}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink transition hover:bg-elevated"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-xs font-bold">{item.cantidad}</span>
        <button
          type="button"
          onClick={() => onUpdateQty(item.itemId, 1)}
          disabled={atStockCap}
          aria-label="Sumar"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink transition hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
