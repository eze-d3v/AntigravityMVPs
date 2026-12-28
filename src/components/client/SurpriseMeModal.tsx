'use client';

import React, { useState } from 'react';
import { Dice5, Plus, RotateCcw } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { pickSurpriseItem, type SurpriseAnswers } from '@/lib/recommendations';
import { ModalShell } from '@/components/ui/ModalShell';
import { SafeImage } from '@/components/ui/SafeImage';

interface SurpriseMeModalProps {
  open: boolean;
  onClose: () => void;
  onAddedFeedback?: (label: string) => void;
}

export function SurpriseMeModal({
  open,
  onClose,
  onAddedFeedback,
}: SurpriseMeModalProps) {
  const { menu, addToCart } = useRestaurant();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<SurpriseAnswers>>({});

  const reset = () => {
    setStep(0);
    setAnswers({});
  };

  const complete =
    answers.tipo && answers.mood && answers.preferencia
      ? pickSurpriseItem(answers as SurpriseAnswers, menu)
      : null;

  const choose = <K extends keyof SurpriseAnswers>(
    key: K,
    value: SurpriseAnswers[K]
  ) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setStep((s) => s + 1);
  };

  return (
    <ModalShell
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Sorpréndeme"
      subtitle="3 preguntas cortas y la casa elige por vos"
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6">
        {/* Progreso */}
        <div className="mb-5 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition ${
                i < step ? 'bg-accent' : i === step ? 'bg-accent/50' : 'bg-elevated'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="animate-fade-up space-y-3">
            <h3 className="font-serif text-2xl font-semibold">
              1. ¿Qué te tenta más ahora?
            </h3>
            <button
              type="button"
              onClick={() => choose('tipo', 'bebida')}
              className="flex min-h-[60px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-left text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Un trago o bebida fresca
              <span className="text-2xl">🍸</span>
            </button>
            <button
              type="button"
              onClick={() => choose('tipo', 'postre')}
              className="flex min-h-[60px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-left text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Un postre para cerrar feliz
              <span className="text-2xl">🍮</span>
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-up space-y-3">
            <h3 className="font-serif text-2xl font-semibold">
              2. ¿Cómo viene tu mood hoy?
            </h3>
            <button
              type="button"
              onClick={() => choose('mood', 'fresco')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Cítrico y bien fresco
              <span className="text-xl">🌿</span>
            </button>
            <button
              type="button"
              onClick={() => choose('mood', 'intenso')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Intenso y con presencia
              <span className="text-xl">🔥</span>
            </button>
            <button
              type="button"
              onClick={() => choose('mood', 'dulce')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Suave, tibio o goloso
              <span className="text-xl">✨</span>
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-up space-y-3">
            <h3 className="font-serif text-2xl font-semibold">
              3. Última: ¿qué preferís?
            </h3>
            <button
              type="button"
              onClick={() => choose('preferencia', 'sin_alcohol')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Sin alcohol / bien liviano
              <span className="text-xl">🍋</span>
            </button>
            <button
              type="button"
              onClick={() => choose('preferencia', 'con_caracter')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Jugármela por algo de autor
              <span className="text-xl">🎲</span>
            </button>
            <button
              type="button"
              onClick={() => choose('preferencia', 'clasico')}
              className="flex min-h-[58px] w-full items-center justify-between rounded-2xl border border-border bg-elevated px-5 text-base font-semibold transition hover:border-accent hover:bg-accent-soft"
            >
              Clásico infalible
              <span className="text-xl">⭐</span>
            </button>
          </div>
        )}

        {step >= 3 && complete && (
          <div className="animate-fade-up space-y-4 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-olive-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-olive">
              <Dice5 className="h-3.5 w-3.5" />
              La casa eligió para vos
            </div>

            <div className="overflow-hidden rounded-3xl border border-border bg-bg text-left">
              <div className="h-48 w-full">
                <SafeImage
                  mediaKey={complete.item.imagenKey}
                  className="h-full w-full"
                />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-serif text-xl font-semibold">
                    {complete.item.nombre}
                  </h4>
                  <span className="text-lg font-bold text-accent">
                    {formatPrice(complete.item.precio)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {complete.item.descripcion}
                </p>
                <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-xs font-medium text-accent">
                  “{complete.mensaje}”
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={reset}
                className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface text-sm font-semibold text-ink hover:bg-elevated"
              >
                <RotateCcw className="h-4 w-4" />
                Volver a jugar
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCart({
                    itemId: complete.item.id,
                    nombre: complete.item.nombre,
                    precioUnitario: complete.item.precio,
                    cantidad: 1,
                    imagenKey: complete.item.imagenKey,
                  });
                  onAddedFeedback?.(complete.item.nombre);
                  reset();
                  onClose();
                }}
                className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-accent text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                ¡Lo quiero!
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
