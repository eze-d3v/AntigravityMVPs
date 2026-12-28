'use client';

import React from 'react';
import {
  Dice5,
  Gamepad2,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';

interface AssistantsHubProps {
  onOpenDecide: () => void;
  onOpenSurprise: () => void;
  onOpenChat: () => void;
  onOpenGame: () => void;
}

export function AssistantsHub({
  onOpenDecide,
  onOpenSurprise,
  onOpenChat,
  onOpenGame,
}: AssistantsHubProps) {
  const cards = [
    {
      title: 'Decidí por mí',
      desc: 'Armamos la mesa completa según presupuesto y gustos.',
      icon: Sparkles,
      accent: 'bg-accent text-white',
      onClick: onOpenDecide,
    },
    {
      title: 'Sorpréndeme',
      desc: '3 preguntas cortas para elegir tu trago o postre.',
      icon: Dice5,
      accent: 'bg-olive text-white',
      onClick: onOpenSurprise,
    },
    {
      title: 'Asistente de carta',
      desc: 'Chateá para encontrar platos Sin TACC, veganos o maridajes.',
      icon: MessageCircleHeart,
      accent: 'bg-ink text-bg',
      onClick: onOpenChat,
    },
    {
      title: 'Mientras esperás',
      desc: 'Trivia gastronómica express o cartas de charla.',
      icon: Gamepad2,
      accent: 'bg-accent-soft text-accent',
      onClick: onOpenGame,
    },
  ];

  return (
    <section className="mx-auto max-w-5xl px-4 pb-10">
      <div className="mb-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Ayuda en un toque
        </p>
        <h2 className="mt-1 font-serif text-xl font-semibold tracking-tight sm:text-2xl">
          ¿No sabés qué pedir?
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={card.onClick}
              className="group flex flex-col items-start rounded-3xl border border-border bg-surface p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-accent/50 active:scale-[0.98]"
            >
              <span
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-105 ${card.accent}`}
              >
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="font-serif text-lg font-semibold text-ink">
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {card.desc}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
