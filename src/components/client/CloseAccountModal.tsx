'use client';

import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Landmark,
  Star,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { copyToClipboard, formatPrice } from '@/lib/format';
import { ModalShell } from '@/components/ui/ModalShell';
import { AuthFallbackNotice } from '@/components/ui/AuthFallbackNotice';
import type { SignInResult } from '@/lib/firebase';
import type { MetodoPago, QrContext } from '@/types/restaurant';

interface CloseAccountModalProps {
  open: boolean;
  onClose: () => void;
  qrContext: QrContext;
}

export function CloseAccountModal({
  open,
  onClose,
  qrContext,
}: CloseAccountModalProps) {
  const { config, pedidos, cart, closeMesaAccount } = useRestaurant();
  const [metodo, setMetodo] = useState<MetodoPago>('tarjeta');
  const [factura, setFactura] = useState(false);
  const [done, setDone] = useState(false);
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  const mesaKey = qrContext.mesaId ?? 'BARRA';

  const activeOrders = useMemo(
    () =>
      pedidos.filter(
        (p) => p.mesaId === mesaKey && p.estado !== 'cerrado'
      ),
    [pedidos, mesaKey]
  );

  const totalMesa = useMemo(() => {
    const ordersSum = activeOrders.reduce((acc, p) => acc + p.total, 0);
    if (ordersSum > 0) return ordersSum;
    return cart.reduce((acc, c) => acc + c.precioUnitario * c.cantidad, 0);
  }, [activeOrders, cart]);

  const allItems = useMemo(() => {
    if (activeOrders.length > 0) {
      return activeOrders.flatMap((o) => o.items);
    }
    return cart.map((c) => ({
      itemId: c.itemId,
      nombre: c.nombre,
      cantidad: c.cantidad,
      precioUnitario: c.precioUnitario,
    }));
  }, [activeOrders, cart]);

  const handleCloseAccount = async () => {
    if (submitting) return;
    setSubmitting(true);
    setAuthFallback(null);
    try {
      const res = await closeMesaAccount(mesaKey, metodo, factura);
      if (res.ok) {
        setDone(true);
      } else if (res.authFallback) {
        setAuthFallback(res.authFallback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAlias = async () => {
    await copyToClipboard(config.transferencia.alias);
    setCopiedAlias(true);
    setTimeout(() => setCopiedAlias(false), 1800);
  };

  const metodos: { id: MetodoPago; label: string; icon: React.ElementType }[] = [
    { id: 'efectivo', label: 'Efectivo', icon: Banknote },
    { id: 'tarjeta', label: 'Tarjeta / POS', icon: CreditCard },
    { id: 'transferencia', label: 'Transferencia', icon: Landmark },
  ];

  return (
    <ModalShell
      open={open}
      onClose={() => {
        setDone(false);
        setAuthFallback(null);
        onClose();
      }}
      title={done ? '¡Gracias por visitarnos!' : `Cerrar cuenta · ${qrContext.label}`}
      subtitle={
        done
          ? 'Ya avisamos para acercarte el cierre'
          : 'Elegí cómo preferís abonar'
      }
      maxWidthClass="max-w-md"
    >
      <div className="p-5 sm:p-6">
        {!done ? (
          <div className="space-y-5">
            {/* Resumen */}
            <div className="rounded-2xl border border-border bg-elevated p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                Resumen de consumo
              </p>
              {allItems.length === 0 ? (
                <p className="text-sm text-muted">
                  Aún no hay pedidos cargados en {qrContext.label}, pero podés
                  pedir la cuenta igual.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {allItems.map((it, idx) => (
                    <div
                      key={`${it.itemId}-${idx}`}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="truncate pr-2 text-ink">
                        {it.cantidad}x {it.nombre}
                      </span>
                      <span className="shrink-0 font-semibold text-ink">
                        {formatPrice(it.precioUnitario * it.cantidad)}
                      </span>
                    </div>
                  ))}
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                    <span className="text-sm font-semibold text-muted">Total</span>
                    <span className="font-serif text-2xl font-bold text-ink">
                      {formatPrice(totalMesa)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Método de pago */}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                Método de pago
              </p>
              <div className="grid grid-cols-3 gap-2">
                {metodos.map((m) => {
                  const Icon = m.icon;
                  const active = metodo === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMetodo(m.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs font-semibold transition ${
                        active
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-border bg-surface text-ink hover:bg-elevated'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {metodo === 'transferencia' && (
              <div className="rounded-2xl border border-olive/30 bg-olive-soft p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="block font-bold uppercase tracking-wider text-olive">
                      Alias para transferir
                    </span>
                    <span className="text-sm font-bold text-ink">
                      {config.transferencia.alias}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAlias}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-surface px-3 font-semibold text-ink shadow-sm"
                  >
                    {copiedAlias ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-olive" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1 text-muted">
                  Titular: {config.transferencia.titular}
                </p>
              </div>
            )}

            {/* Toggle factura */}
            <button
              type="button"
              onClick={() => setFactura((f) => !f)}
              className="flex w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3.5 text-left"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                <FileText className="h-4 w-4 text-accent" />
                Necesito factura (A / B)
              </span>
              <span
                className={`relative h-6 w-11 rounded-full transition ${
                  factura ? 'bg-accent' : 'bg-elevated'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                    factura ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>

            <AuthFallbackNotice
              fallback={authFallback}
              onRetry={handleCloseAccount}
            />

            <button
              type="button"
              disabled={submitting}
              onClick={handleCloseAccount}
              className="flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting ? 'Enviando aviso...' : 'Confirmar cierre de cuenta'}
            </button>
          </div>
        ) : (
          <div className="animate-fade-up space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive-soft text-olive">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div>
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Cuenta solicitada
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                Pago elegido: <strong className="text-ink">{metodo}</strong>
                {factura ? ' · Con factura' : ''}. Nuestro equipo se acerca en breve.
              </p>
            </div>

            {/* Reseña en Google */}
            <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5">
              <div className="mb-2 flex justify-center gap-1 text-amber-500">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="h-5 w-5 fill-current" />
                ))}
              </div>
              <p className="font-serif text-lg font-semibold text-ink">
                ¿Te gustó la experiencia?
              </p>
              <p className="mt-1 text-xs text-muted">
                Una reseña en Google nos ayuda muchísimo. ¡Te toma 20 segundos!
              </p>
              <a
                href={config.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-sm font-semibold text-bg transition hover:opacity-90"
              >
                Dejar recomendación en Google
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
