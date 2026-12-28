'use client';

import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Sparkles, Users } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { buildDecideForMeProposal } from '@/lib/recommendations';
import { ModalShell } from '@/components/ui/ModalShell';
import { SafeImage } from '@/components/ui/SafeImage';
import type { DietaryTag } from '@/types/restaurant';

interface DecideForMeModalProps {
  open: boolean;
  onClose: () => void;
  onAddedFeedback?: (label: string) => void;
}

const RESTRICTIONS: DietaryTag[] = ['Vegano', 'Sin TACC', 'Sin alcohol'];

export function DecideForMeModal({
  open,
  onClose,
  onAddedFeedback,
}: DecideForMeModalProps) {
  const { menu, addManyToCart } = useRestaurant();
  const [personas, setPersonas] = useState(2);
  const [presupuesto, setPresupuesto] = useState(65000);
  const [restricciones, setRestricciones] = useState<DietaryTag[]>([]);
  const [incluirBebidas, setIncluirBebidas] = useState(true);
  const [incluirPostre, setIncluirPostre] = useState(true);
  const [showResult, setShowResult] = useState(false);

  const proposal = useMemo(
    () =>
      buildDecideForMeProposal(
        {
          personas,
          presupuestoTotal: presupuesto,
          restricciones,
          incluirBebidas,
          incluirPostre,
        },
        menu
      ),
    [menu, personas, presupuesto, restricciones, incluirBebidas, incluirPostre]
  );

  const toggleTag = (tag: DietaryTag) => {
    setRestricciones((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddProposal = () => {
    addManyToCart(
      proposal.lines.map((line) => ({
        itemId: line.item.id,
        nombre: line.item.nombre,
        precioUnitario: line.item.precio,
        cantidad: line.cantidad,
        imagenKey: line.item.imagenKey,
      }))
    );
    onAddedFeedback?.('Sugerencia completa agregada al pedido');
    setShowResult(false);
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Decidí por mí"
      subtitle="Armamos una mesa completa ajustada a tu presupuesto"
    >
      <div className="p-5 sm:p-6">
        {!showResult ? (
          <div className="space-y-5">
            {/* Personas */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                <Users className="h-3.5 w-3.5 text-accent" />
                ¿Cuántos son?
              </label>
              <div className="flex items-center justify-between rounded-2xl border border-border bg-elevated p-2">
                <button
                  type="button"
                  onClick={() => setPersonas((p) => Math.max(1, p - 1))}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-ink shadow-sm"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <span className="font-serif text-2xl font-semibold">
                  {personas} {personas === 1 ? 'persona' : 'personas'}
                </span>
                <button
                  type="button"
                  onClick={() => setPersonas((p) => Math.min(10, p + 1))}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-ink shadow-sm"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Presupuesto total */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-muted">
                  Presupuesto total estimado
                </label>
                <span className="text-lg font-bold text-accent">
                  {formatPrice(presupuesto)}
                </span>
              </div>
              <input
                type="range"
                min={20000}
                max={200000}
                step={5000}
                value={presupuesto}
                onChange={(e) => setPresupuesto(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[#b8532f]"
              />
              <p className="mt-1 text-xs text-muted">
                ~{formatPrice(presupuesto / personas)} por persona
              </p>
            </div>

            {/* Gustos y restricciones */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted">
                Preferencias / restricciones
              </label>
              <div className="flex flex-wrap gap-2">
                {RESTRICTIONS.map((tag) => {
                  const active = restricciones.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`h-11 rounded-2xl border px-4 text-sm font-semibold transition ${
                        active
                          ? 'border-olive bg-olive text-white'
                          : 'border-border bg-elevated text-ink hover:bg-surface'
                      }`}
                    >
                      {active ? `✓ ${tag}` : tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Extras */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIncluirBebidas((v) => !v)}
                className={`flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition ${
                  incluirBebidas
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-muted'
                }`}
              >
                {incluirBebidas && <Check className="h-4 w-4" />}
                Incluir bebidas
              </button>
              <button
                type="button"
                onClick={() => setIncluirPostre((v) => !v)}
                className={`flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition ${
                  incluirPostre
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-muted'
                }`}
              >
                {incluirPostre && <Check className="h-4 w-4" />}
                Incluir postre
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowResult(true)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-base font-semibold text-white shadow-sm transition hover:bg-accent-hover active:scale-[0.98]"
            >
              <Sparkles className="h-5 w-5" />
              Armar mi mesa
            </button>
          </div>
        ) : (
          <div className="animate-fade-up space-y-4">
            <div className="rounded-2xl bg-olive-soft p-3.5 text-sm text-olive">
              {proposal.nota}
            </div>

            <div className="space-y-2.5">
              {proposal.lines.map((line) => (
                <div
                  key={`${line.item.id}-${line.rol}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-bg p-3"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage
                      mediaKey={line.item.imagenKey}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                      {line.rol}
                    </span>
                    <p className="truncate text-sm font-semibold text-ink">
                      {line.cantidad}x {line.item.nombre}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-ink">
                    {formatPrice(line.item.precio * line.cantidad)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-elevated px-4 py-3">
              <div>
                <p className="text-xs text-muted">Total sugerido</p>
                <p className="text-xs font-medium text-olive">
                  {formatPrice(proposal.perPerson)} por persona
                </p>
              </div>
              <span className="font-serif text-2xl font-bold text-ink">
                {formatPrice(proposal.total)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setShowResult(false)}
                className="h-12 rounded-2xl border border-border bg-surface text-sm font-semibold text-ink hover:bg-elevated"
              >
                Ajustar opciones
              </button>
              <button
                type="button"
                onClick={handleAddProposal}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                Agregar todo al pedido
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
