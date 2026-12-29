'use client';

import React from 'react';
import {
  ChevronRight,
  Dice5,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { ModalShell } from '@/components/ui/ModalShell';

interface HelpChooseModalProps {
  open: boolean;
  onClose: () => void;
  onSelectDecide: () => void;
  onSelectSurprise: () => void;
  onSelectChat: () => void;
}

export function HelpChooseModal({
  open,
  onClose,
  onSelectDecide,
  onSelectSurprise,
  onSelectChat,
}: HelpChooseModalProps) {
  const options = [
    {
      title: 'Decidí por mí',
      desc: 'Armamos una mesa completa según presupuesto, personas y restricciones.',
      icon: Sparkles,
      badge: 'bg-accent text-white',
      action: onSelectDecide,
    },
    {
      title: 'Sorpréndeme',
      desc: '3 preguntas cortas para que la casa elija tu bebida o postre.',
      icon: Dice5,
      badge: 'bg-olive text-white',
      action: onSelectSurprise,
    },
    {
      title: 'Asistente de carta',
      desc: 'Chateá para buscar opciones Sin TACC, veganas o maridajes.',
      icon: MessageCircleHeart,
      badge: 'bg-ink text-bg',
      action: onSelectChat,
    },
  ];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Ayudame a elegir"
      subtitle="Elegí cómo preferís encontrar tu próximo plato"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3 p-5 sm:p-6">
        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.title}
              type="button"
              onClick={() => {
                onClose();
                opt.action();
              }}
              className="flex w-full items-center gap-4 rounded-2xl border border-border bg-elevated p-4 text-left transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${opt.badge}`}
              >
                <Icon className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg font-semibold text-ink">
                  {opt.title}
                </p>
                <p className="text-xs leading-relaxed text-muted">{opt.desc}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}
