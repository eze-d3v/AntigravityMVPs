'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Clock } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { ModalShell } from '@/components/ui/ModalShell';
import { AuthFallbackNotice } from '@/components/ui/AuthFallbackNotice';
import type { SignInResult } from '@/lib/firebase';
import type { QrContext } from '@/types/restaurant';

interface WaiterCallModalProps {
  open: boolean;
  onClose: () => void;
  qrContext: QrContext;
}

const MOTIVOS_MESA = [
  'Quiero pedir algo más',
  'Consulta sobre la carta',
  'Agua / hielo / servilletas',
  'Traer la cuenta',
];

const MOTIVOS_BARRA = [
  'Otro trago por favor',
  'Consulta de coctelería',
  'Agua / hielo',
  'Cerrar mi cuenta',
];

export function WaiterCallModal({
  open,
  onClose,
  qrContext,
}: WaiterCallModalProps) {
  const { callWaiter, waiterCooldownUntil } = useRestaurant();
  const [motivo, setMotivo] = useState('');
  const [sent, setSent] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  useEffect(() => {
    const tick = () => {
      const diff = Math.ceil((waiterCooldownUntil - Date.now()) / 1000);
      setRemaining(diff > 0 ? diff : 0);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [waiterCooldownUntil]);

  const isBarra = qrContext.tipo === 'barra';
  const motivos = isBarra ? MOTIVOS_BARRA : MOTIVOS_MESA;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setAuthFallback(null);
    try {
      const res = await callWaiter(qrContext.mesaId ?? 'BARRA', motivo);
      if (res.ok) {
        setSent(true);
      } else if (res.authFallback) {
        setAuthFallback(res.authFallback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={() => {
        setSent(false);
        setAuthFallback(null);
        onClose();
      }}
      title={isBarra ? 'Avisar al bartender' : `Llamar al mozo · ${qrContext.label}`}
      subtitle="Elegí un motivo opcional para agilizar la atención"
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6">
        {sent || remaining > 0 ? (
          <div className="space-y-4 rounded-3xl bg-olive-soft p-6 text-center text-olive">
            <CheckCircle2 className="mx-auto h-12 w-12" />
            <h3 className="font-serif text-xl font-semibold text-ink">
              ¡Aviso enviado a {qrContext.label}!
            </h3>
            <p className="text-sm text-muted">
              Nuestro equipo ya vio tu solicitud y se acerca en un instante.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink">
              <Clock className="h-3.5 w-3.5 text-accent" />
              Podés volver a llamar en {remaining}s
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  onClose();
                }}
                className="h-11 rounded-2xl bg-ink px-6 text-sm font-semibold text-bg"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              {motivos.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMotivo(m === motivo ? '' : m)}
                  className={`flex min-h-[48px] items-center justify-between rounded-2xl border px-4 text-left text-sm font-semibold transition ${
                    motivo === m
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-elevated text-ink hover:bg-surface'
                  }`}
                >
                  {m}
                  {motivo === m && <CheckCircle2 className="h-4 w-4" />}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="O escribí un mensaje breve..."
              className="h-12 w-full rounded-2xl border border-border bg-bg px-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />

            <AuthFallbackNotice
              fallback={authFallback}
              onRetry={handleConfirm}
            />

            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-base font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-60"
            >
              <BellRing className="h-5 w-5" />
              {submitting ? 'Enviando aviso...' : 'Enviar aviso ahora'}
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
