'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Landmark,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { copyToClipboard, formatPrice } from '@/lib/format';
import { buildWhatsAppUrl, formatPedidoWhatsApp } from '@/lib/whatsapp';
import { ModalShell } from '@/components/ui/ModalShell';
import { SafeImage } from '@/components/ui/SafeImage';
import { AuthFallbackNotice } from '@/components/ui/AuthFallbackNotice';
import type { SignInResult } from '@/lib/firebase';
import type { MetodoPago } from '@/types/restaurant';

export type OrderMode = 'retiro' | 'delivery';

interface GuidedCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  mode: OrderMode;
  onModeChange: (mode: OrderMode) => void;
}

/**
 * Cierre guiado en 3 pasos cortos para /pedir:
 * 1) Horario exacto y dirección
 * 2) Cotización automática + transferencia copiable
 * 3) Botón grande para mandar el resumen armado a WhatsApp
 */
export function GuidedCheckoutModal({
  open,
  onClose,
  mode,
  onModeChange,
}: GuidedCheckoutModalProps) {
  const {
    config,
    cart,
    cartSubtotal,
    updateCartQty,
    clearCart,
    submitPedido,
  } = useRestaurant();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [clienteNombre, setClienteNombre] = useState('');
  const [horaExacta, setHoraExacta] = useState('21:30');
  const [direccion, setDireccion] = useState('');
  const [notas, setNotas] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('transferencia');
  const [transferenciaConfirmada, setTransferenciaConfirmada] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setAuthFallback(null);
      setSubmittedCode(null);
      setSubmittedWaUrl(null);
    }
  }, [open]);

  const costoEnvio = useMemo(() => {
    if (mode !== 'delivery') return 0;
    if (cartSubtotal >= config.delivery.envioGratisDesde) return 0;
    return config.delivery.costoEnvio;
  }, [mode, cartSubtotal, config.delivery]);

  const total = cartSubtotal + costoEnvio;
  const freeShippingDiff = Math.max(
    0,
    config.delivery.envioGratisDesde - cartSubtotal
  );

  const waMessage = useMemo(
    () =>
      formatPedidoWhatsApp(
        {
          tipoEntrega: mode,
          horaExacta: mode === 'retiro' ? horaExacta : undefined,
          clienteNombre,
          direccionEnvio: mode === 'delivery' ? direccion : undefined,
          notas,
          items: cart.map((c) => ({
            itemId: c.itemId,
            nombre: c.nombre,
            cantidad: c.cantidad,
            precioUnitario: c.precioUnitario,
            notas: c.notas,
          })),
          subtotal: cartSubtotal,
          costoEnvio,
          total,
          metodoPago,
          transferenciaConfirmada,
        },
        config
      ),
    [
      mode,
      horaExacta,
      clienteNombre,
      direccion,
      notas,
      cart,
      cartSubtotal,
      costoEnvio,
      total,
      metodoPago,
      transferenciaConfirmada,
      config,
    ]
  );

  const waUrl = buildWhatsAppUrl(config.whatsappNumero, waMessage);

  const copyField = async (key: string, value: string) => {
    await copyToClipboard(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleRegisterOrder = async () => {
    if (cart.length === 0 || submitting) return;
    const finalWaUrl = waUrl;
    setSubmitting(true);
    setAuthFallback(null);
    try {
      const res = await submitPedido({
        tipoEntrega: mode,
        horaExacta: mode === 'retiro' ? horaExacta : undefined,
        clienteNombre,
        direccionEnvio: mode === 'delivery' ? direccion : undefined,
        notas,
        metodoPago,
        transferenciaConfirmada,
        costoEnvio,
      });
      if (!res.ok) {
        if (res.authFallback) setAuthFallback(res.authFallback);
        return;
      }
      setSubmittedCode(res.pedido?.codigo ?? 'RECIBIDO');
      setSubmittedWaUrl(finalWaUrl);
      clearCart();
      window.open(finalWaUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { n: 1, label: 'Entrega' },
    { n: 2, label: 'Pago' },
    { n: 3, label: 'WhatsApp' },
  ];

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={mode === 'delivery' ? 'Cerrar delivery' : 'Cerrar retiro en local'}
      subtitle="Solo 3 pasos cortos"
      maxWidthClass="max-w-lg"
    >
      <div className="p-5 sm:p-6">
        {submittedCode ? (
          <div className="animate-fade-up space-y-4 py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive-soft text-olive">
              <Check className="h-9 w-9" />
            </div>
            <div>
              <h3 className="font-serif text-2xl font-semibold text-ink">
                ¡Pedido {submittedCode} enviado al local!
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                El encargado ya recibió la notificación en vivo. Si WhatsApp no
                se abrió automáticamente, tocalo acá abajo:
              </p>
            </div>
            {submittedWaUrl && (
              <a
                href={submittedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-stone-950 shadow-sm transition hover:brightness-95"
              >
                <MessageCircle className="h-5 w-5" />
                Abrir WhatsApp con mi resumen
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center rounded-2xl border border-border bg-surface text-xs font-semibold text-ink"
            >
              Cerrar
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-elevated text-muted">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <p className="font-serif text-xl font-semibold">
              Tu pedido está vacío
            </p>
            <p className="mt-1 text-sm text-muted">
              Tocá cualquier plato de la carta para sumarlo.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Indicador visual de los 3 pasos */}
            <div className="grid grid-cols-3 gap-2">
              {stepLabels.map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n as 1 | 2 | 3)}
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className={`h-1.5 w-full rounded-full transition ${
                      step >= s.n ? 'bg-accent' : 'bg-elevated'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-bold ${
                      step === s.n ? 'text-accent' : 'text-muted'
                    }`}
                  >
                    {s.n}. {s.label}
                  </span>
                </button>
              ))}
            </div>

            {/* PASO 1: Horario exacto y dirección */}
            {step === 1 && (
              <div className="animate-fade-up space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onModeChange('retiro')}
                    className={`h-11 rounded-2xl border text-xs font-semibold transition ${
                      mode === 'retiro'
                        ? 'border-ink bg-ink text-bg'
                        : 'border-border bg-elevated text-ink'
                    }`}
                  >
                    Retiro en local
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('delivery')}
                    className={`h-11 rounded-2xl border text-xs font-semibold transition ${
                      mode === 'delivery'
                        ? 'border-ink bg-ink text-bg'
                        : 'border-border bg-elevated text-ink'
                    }`}
                  >
                    Delivery
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-muted">
                    Tu nombre
                    <input
                      type="text"
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      placeholder="Ej: Martín"
                      className="mt-1 h-12 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink focus:border-accent focus:outline-none"
                    />
                  </label>

                  {mode === 'delivery' ? (
                    <label className="text-xs font-semibold text-muted">
                      Dirección y piso/depto
                      <input
                        type="text"
                        value={direccion}
                        onChange={(e) => setDireccion(e.target.value)}
                        placeholder="Ej: Gorriti 4500, 3B"
                        className="mt-1 h-12 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink focus:border-accent focus:outline-none"
                      />
                    </label>
                  ) : (
                    <label className="text-xs font-semibold text-muted">
                      Horario exacto de retiro
                      <input
                        type="time"
                        value={horaExacta}
                        onChange={(e) => setHoraExacta(e.target.value)}
                        className="mt-1 h-12 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink focus:border-accent focus:outline-none"
                      />
                    </label>
                  )}
                </div>

                <input
                  type="text"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Nota opcional (cubiertos, timbre, alergia...)"
                  className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />

                {/* Resumen editable de ítems */}
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Tu pedido ({cart.reduce((a, b) => a + b.cantidad, 0)})
                    </span>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Vaciar
                    </button>
                  </div>
                  {cart.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center gap-3 rounded-2xl border border-border bg-bg p-2.5"
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                        <SafeImage
                          mediaKey={item.imagenKey}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink">
                          {item.nombre}
                        </p>
                        <p className="text-xs font-bold text-accent">
                          {formatPrice(item.precioUnitario * item.cantidad)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.itemId, -1)}
                          aria-label="Restar"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.itemId, 1)}
                          aria-label="Sumar"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-base font-semibold text-white shadow-sm hover:bg-accent-hover"
                >
                  Continuar a cotización
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* PASO 2: Cotización automática + transferencia copiable */}
            {step === 2 && (
              <div className="animate-fade-up space-y-4">
                <div className="rounded-2xl bg-elevated p-4 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span>{formatPrice(cartSubtotal)}</span>
                  </div>
                  {mode === 'delivery' && (
                    <div className="mt-1 flex justify-between text-muted">
                      <span>
                        Envío estimado (~{config.delivery.tiempoEstimadoMin} min)
                      </span>
                      <span
                        className={
                          costoEnvio === 0 ? 'font-semibold text-olive' : ''
                        }
                      >
                        {costoEnvio === 0 ? 'GRATIS' : formatPrice(costoEnvio)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                    <span className="font-semibold text-ink">Total</span>
                    <span className="font-serif text-2xl font-bold text-ink">
                      {formatPrice(total)}
                    </span>
                  </div>
                </div>

                {mode === 'delivery' && freeShippingDiff > 0 && (
                  <p className="rounded-xl bg-olive-soft px-3 py-2 text-xs font-medium text-olive">
                    Te faltan {formatPrice(freeShippingDiff)} para envío gratis.
                  </p>
                )}

                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                    Medio de pago
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'transferencia', label: 'Transferencia' },
                        { id: 'efectivo', label: 'Efectivo' },
                        { id: 'tarjeta', label: 'Tarjeta' },
                      ] as const
                    ).map((mp) => (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => setMetodoPago(mp.id)}
                        className={`h-11 rounded-2xl border text-xs font-semibold transition ${
                          metodoPago === mp.id
                            ? 'border-ink bg-ink text-bg'
                            : 'border-border bg-elevated text-ink'
                        }`}
                      >
                        {mp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {metodoPago === 'transferencia' && (
                  <div className="space-y-2.5 rounded-2xl border border-olive/30 bg-olive-soft p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-olive">
                      <Landmark className="h-4 w-4" />
                      Datos de transferencia previa
                    </div>
                    {[
                      {
                        key: 'alias',
                        label: 'Alias',
                        value: config.transferencia.alias,
                      },
                      {
                        key: 'cbu',
                        label: 'CBU',
                        value: config.transferencia.cbu,
                      },
                      {
                        key: 'titular',
                        label: 'Titular',
                        value: config.transferencia.titular,
                      },
                    ].map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-muted">
                            {row.label}
                          </span>
                          <span className="block truncate font-semibold text-ink">
                            {row.value}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyField(row.key, row.value)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-elevated px-2.5 py-1.5 font-semibold text-ink"
                        >
                          {copiedKey === row.key ? (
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
                    ))}
                    <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-ink">
                      <input
                        type="checkbox"
                        checked={transferenciaConfirmada}
                        onChange={(e) =>
                          setTransferenciaConfirmada(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 accent-[#3f5a45]"
                      />
                      <span>
                        Confirmo que enviaré el comprobante por WhatsApp antes de
                        iniciar la preparación.
                      </span>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-[auto_1fr] gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex h-14 items-center justify-center rounded-2xl border border-border bg-surface px-4 text-sm font-semibold text-ink"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-base font-semibold text-white hover:bg-accent-hover"
                  >
                    Revisar resumen
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}

            {/* PASO 3: Resumen y WhatsApp */}
            {step === 3 && (
              <div className="animate-fade-up space-y-4">
                <div className="rounded-2xl border border-border bg-elevated/70 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Resumen listo para WhatsApp
                    </span>
                    <button
                      type="button"
                      onClick={() => copyField('resumen', waMessage)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      {copiedKey === 'resumen' ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copiar
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink/90">
                    {waMessage}
                  </pre>
                </div>

                <AuthFallbackNotice
                  fallback={authFallback}
                  onRetry={handleRegisterOrder}
                />

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRegisterOrder}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-stone-950 shadow-sm transition hover:brightness-95 disabled:opacity-60"
                >
                  <MessageCircle className="h-5 w-5" />
                  {submitting
                    ? 'Enviando pedido al local...'
                    : 'Enviar pedido por WhatsApp'}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface text-xs font-semibold text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Volver al paso anterior
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalShell>
  );
}
