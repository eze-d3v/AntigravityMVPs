'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Minus, Plus, Sparkles, X } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { getCrossSellRecommendations } from '@/lib/recommendations';
import { ModalShell } from '@/components/ui/ModalShell';
import { SafeImage } from '@/components/ui/SafeImage';
import type { MenuItem } from '@/types/restaurant';

interface ItemDetailModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onSelectItem: (item: MenuItem) => void;
  onAddedFeedback?: (label: string) => void;
}

export function ItemDetailModal({
  item,
  onClose,
  onSelectItem,
  onAddedFeedback,
}: ItemDetailModalProps) {
  const { menu, addToCart, getItemStockCap } = useRestaurant();
  const [qty, setQty] = useState(1);
  const [notas, setNotas] = useState('');

  const stockCap = item ? getItemStockCap(item.id) : 0;

  useEffect(() => {
    setQty(1);
    setNotas('');
  }, [item?.id]);

  const recommendations = useMemo(() => {
    if (!item) return [];
    return getCrossSellRecommendations(item, menu);
  }, [item, menu]);

  if (!item) return null;

  const recHeading =
    item.categoria === 'principales'
      ? 'Completá tu plato (entrada, guarnición o maridaje)'
      : item.categoria === 'bebidas'
      ? 'Ideal para picar con esta bebida'
      : 'También va muy bien con';

  const handleAdd = () => {
    if (!item.disponible) return;
    addToCart({
      itemId: item.id,
      nombre: item.nombre,
      precioUnitario: item.precio,
      cantidad: qty,
      imagenKey: item.imagenKey,
      notas: notas.trim() || undefined,
    });
    onAddedFeedback?.(`${qty}x ${item.nombre}`);
    onClose();
  };

  return (
    <ModalShell open={Boolean(item)} onClose={onClose} hideHeader maxWidthClass="max-w-lg">
      <div className="relative">
        <div className="relative h-64 w-full sm:h-72">
          <SafeImage mediaKey={item.imagenKey} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-ink shadow-md backdrop-blur transition hover:bg-surface"
          >
            <X className="h-5 w-5" />
          </button>
          {!item.disponible && (
            <span className="absolute bottom-4 left-4 rounded-full bg-surface/95 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-ink">
              Agotado por hoy
            </span>
          )}
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold leading-tight text-ink">
              {item.nombre}
            </h2>
            <span className="shrink-0 text-xl font-bold text-accent">
              {formatPrice(item.precio)}
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            {item.descripcion}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {item.subcategoria && (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
                {item.subcategoria}
              </span>
            )}
            {item.tiempoPrepMin && (
              <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-muted">
                <Clock className="h-3.5 w-3.5 text-accent" />~{item.tiempoPrepMin} min
              </span>
            )}
            {item.etiquetas.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-border bg-elevated px-2.5 py-1 text-xs font-semibold text-ink"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Nota opcional */}
          {item.disponible && (
            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                Aclaración para cocina (opcional)
              </label>
              <input
                type="text"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Ej: punto jugoso, sin sal, hielo aparte..."
                className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          )}

          {/* Cross-sell: maridaje / guarnición / picadas */}
          {recommendations.length > 0 && (
            <div className="mt-6 rounded-2xl border border-border bg-elevated/60 p-4">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                {recHeading}
              </p>
              <div className="space-y-2.5">
                {recommendations.map(({ item: rec, etiquetaRelacion }) => (
                  <div
                    key={rec.id}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectItem(rec)}
                      className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"
                    >
                      <SafeImage mediaKey={rec.imagenKey} className="h-full w-full" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectItem(rec)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-olive">
                        {etiquetaRelacion}
                      </span>
                      <span className="block truncate text-sm font-semibold text-ink">
                        {rec.nombre}
                      </span>
                      <span className="text-xs text-muted">
                        {formatPrice(rec.precio)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addToCart({
                          itemId: rec.id,
                          nombre: rec.nombre,
                          precioUnitario: rec.precio,
                          cantidad: 1,
                          imagenKey: rec.imagenKey,
                        });
                        onAddedFeedback?.(rec.nombre);
                      }}
                      className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-accent-soft px-3 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Sumar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Barra de acción */}
          <div className="mt-6 flex items-center gap-3">
            {item.disponible && (
              <div className="flex h-14 items-center gap-1 rounded-2xl border border-border bg-elevated p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Restar"
                  className="flex h-12 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-surface"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-7 text-center text-base font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(stockCap > 0 ? stockCap : q + 1, q + 1))
                  }
                  disabled={stockCap > 0 && qty >= stockCap}
                  aria-label="Sumar"
                  className="flex h-12 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!item.disponible}
              onClick={handleAdd}
              className={`flex h-14 flex-1 items-center justify-center rounded-2xl text-base font-semibold transition ${
                item.disponible
                  ? 'bg-accent text-white shadow-sm hover:bg-accent-hover active:scale-[0.98]'
                  : 'cursor-not-allowed bg-elevated text-muted'
              }`}
            >
              {item.disponible
                ? `Agregar · ${formatPrice(item.precio * qty)}`
                : 'No disponible hoy'}
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
