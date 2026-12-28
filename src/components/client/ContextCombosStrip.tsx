'use client';

import React, { useMemo } from 'react';
import { Check, Plus, Sparkles, Wine } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type { ComboOffer, QrContext } from '@/types/restaurant';

interface ContextCombosStripProps {
  qrContext: QrContext;
  onAddedFeedback?: (label: string) => void;
}

export function ContextCombosStrip({
  qrContext,
  onAddedFeedback,
}: ContextCombosStripProps) {
  const { combos, addToCart } = useRestaurant();

  const orderedCombos = useMemo(() => {
    const active = combos.filter((c) => c.disponible);
    const weight = (combo: ComboOffer) => {
      if (qrContext.tipo === 'barra') {
        if (combo.contexto === 'barra') return 0;
        if (combo.contexto === 'general') return 1;
        return 2;
      }
      if (qrContext.tipo === 'mesa') {
        if (combo.contexto === 'mesa') return 0;
        if (combo.contexto === 'general') return 1;
        return 2;
      }
      if (combo.contexto === 'general') return 0;
      return 1;
    };
    return [...active].sort((a, b) => weight(a) - weight(b)).slice(0, 4);
  }, [combos, qrContext.tipo]);

  if (orderedCombos.length === 0) return null;

  const heading =
    qrContext.tipo === 'barra'
      ? 'Combos y promos de Barra'
      : qrContext.tipo === 'mesa'
      ? 'Combos destacados para tu mesa'
      : 'Sugerencias y combos de la casa';

  const handleAddCombo = (combo: ComboOffer) => {
    addToCart({
      itemId: combo.id,
      nombre: `Combo: ${combo.titulo}`,
      precioUnitario: combo.precio,
      cantidad: 1,
      imagenKey: combo.imagenKey,
      esCombo: true,
    });
    onAddedFeedback?.(combo.titulo);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 pb-8">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {qrContext.tipo === 'barra' ? (
            <Wine className="h-5 w-5 text-accent" />
          ) : (
            <Sparkles className="h-5 w-5 text-accent" />
          )}
          <h2 className="font-serif text-xl font-semibold tracking-tight sm:text-2xl">
            {heading}
          </h2>
        </div>
        <span className="hidden text-xs font-medium text-muted sm:inline">
          Deslizá para ver más
        </span>
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {orderedCombos.map((combo) => {
          const isPriority =
            (qrContext.tipo === 'barra' && combo.contexto === 'barra') ||
            (qrContext.tipo === 'mesa' && combo.contexto === 'mesa');
          return (
            <article
              key={combo.id}
              className={`group flex w-[82vw] max-w-[310px] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border bg-surface shadow-soft transition hover:-translate-y-0.5 sm:w-[290px] ${
                isPriority ? 'border-accent/60' : 'border-border'
              }`}
            >
              <div className="relative h-40 overflow-hidden">
                <SafeImage
                  mediaKey={combo.imagenKey}
                  className="h-full w-full transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                  {combo.badge}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-serif text-lg font-semibold leading-snug">
                  {combo.titulo}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                  {combo.subtitulo}
                </p>

                <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                  <div>
                    <p className="text-[11px] text-muted line-through">
                      {formatPrice(combo.precioOriginal)}
                    </p>
                    <p className="text-lg font-bold text-ink">
                      {formatPrice(combo.precio)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddCombo(combo)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-ink px-4 text-sm font-semibold text-bg transition hover:bg-accent hover:text-white active:scale-95"
                  >
                    <Plus className="h-4 w-4" />
                    Sumar
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Micro leyenda de disponibilidad */}
      <p className="mt-1 hidden items-center gap-1 text-[11px] text-muted sm:flex">
        <Check className="h-3 w-3 text-olive" />
        Precios especiales exclusivos para la carta digital.
      </p>
    </section>
  );
}
