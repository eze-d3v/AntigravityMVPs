'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  MessageSquareHeart,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { TABLE_CARDS, TRIVIA_QUESTIONS } from '@/data/game';
import { ModalShell } from '@/components/ui/ModalShell';

interface WaitingGameModalProps {
  open: boolean;
  onClose: () => void;
}

export function WaitingGameModal({ open, onClose }: WaitingGameModalProps) {
  const [tab, setTab] = useState<'trivia' | 'cartas'>('trivia');

  // Trivia state
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Cartas state
  const [cardIdx, setCardIdx] = useState(0);

  const currentQ = TRIVIA_QUESTIONS[qIdx];

  const resetTrivia = () => {
    setQIdx(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  const handleSelectOption = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === currentQ.correctaIndex) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (qIdx + 1 >= TRIVIA_QUESTIONS.length) {
      setFinished(true);
    } else {
      setQIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Mientras esperás"
      subtitle="Algo liviano para jugar en la mesa"
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6">
        {/* Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-elevated p-1">
          <button
            type="button"
            onClick={() => setTab('trivia')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
              tab === 'trivia'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-accent" />
            Trivia express
          </button>
          <button
            type="button"
            onClick={() => setTab('cartas')}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
              tab === 'cartas'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <MessageSquareHeart className="h-3.5 w-3.5 text-olive" />
            Cartas de charla
          </button>
        </div>

        {tab === 'trivia' ? (
          finished ? (
            <div className="animate-fade-up space-y-4 rounded-3xl border border-border bg-bg p-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Trophy className="h-8 w-8" />
              </div>
              <h3 className="font-serif text-2xl font-semibold">
                {score} / {TRIVIA_QUESTIONS.length} correctas
              </h3>
              <p className="text-sm text-muted">
                {score >= 4
                  ? '¡Paladar y cultura gastronómica de nivel sommelier!'
                  : score >= 2
                  ? 'Muy buen puntaje. ¿Ya salió el pedido?'
                  : 'Lo importante es disfrutar la comida — ¡revancha en la próxima!'}
              </p>
              <button
                type="button"
                onClick={resetTrivia}
                className="inline-flex h-12 items-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                <RotateCcw className="h-4 w-4" />
                Reiniciar trivia
              </button>
            </div>
          ) : (
            <div className="animate-fade-up space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-muted">
                <span>
                  Pregunta {qIdx + 1} de {TRIVIA_QUESTIONS.length}
                </span>
                <span className="text-accent">Puntaje: {score}</span>
              </div>

              <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
                {currentQ.pregunta}
              </h3>

              <div className="space-y-2.5">
                {currentQ.opciones.map((opt, idx) => {
                  const isPicked = selected === idx;
                  const isCorrect = idx === currentQ.correctaIndex;
                  let style =
                    'border-border bg-elevated text-ink hover:border-accent/60';
                  if (selected !== null) {
                    if (isCorrect) {
                      style = 'border-olive bg-olive-soft text-olive';
                    } else if (isPicked) {
                      style = 'border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-300';
                    } else {
                      style = 'border-border bg-surface text-muted opacity-65';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${style}`}
                    >
                      <span>{opt}</span>
                      {selected !== null && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                      )}
                      {selected !== null && isPicked && !isCorrect && (
                        <XCircle className="h-5 w-5 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <div className="animate-fade-up space-y-3">
                  <p className="rounded-2xl bg-accent-soft px-4 py-3 text-xs leading-relaxed text-ink">
                    <strong className="text-accent">Dato curioso:</strong>{' '}
                    {currentQ.datoCurioso}
                  </p>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-ink text-sm font-semibold text-bg hover:opacity-90"
                  >
                    {qIdx + 1 >= TRIVIA_QUESTIONS.length
                      ? 'Ver resultado'
                      : 'Siguiente pregunta'}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="animate-fade-up space-y-4">
            <div className="flex min-h-[210px] flex-col justify-between rounded-3xl border border-border bg-gradient-to-br from-accent-soft via-surface to-olive-soft p-6 shadow-soft">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
                Carta {cardIdx + 1} de {TABLE_CARDS.length}
              </span>
              <p className="my-4 font-serif text-2xl font-semibold leading-snug text-ink">
                {TABLE_CARDS[cardIdx]}
              </p>
              <span className="text-xs text-muted">
                Respondan todos antes de que llegue el plato.
              </span>
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              <button
                type="button"
                onClick={() => setCardIdx(0)}
                aria-label="Reiniciar mazo"
                className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-ink hover:bg-elevated"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCardIdx((i) => (i + 1) % TABLE_CARDS.length)}
                className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-accent text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Siguiente carta
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
