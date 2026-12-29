'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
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
import type { MetodoPago, QrContext, TipoEntrega } from '@/types/restaurant';

interface CartOrderDrawerProps {
  open: boolean;
  onClose: () => void;
  qrContext: QrContext;
}

export function CartOrderDrawer({
  open,
  onClose,
  qrContext,
}: CartOrderDrawerProps) {
  const {
    config,
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    submitPedido,
  } = useRestaurant();

  const isInVenue = qrContext.tipo === 'mesa' || qrContext.tipo === 'barra';
  const [modalidad, setModalidad] = useState<'delivery' | 'retiro' | 'comer_en_local'>(
    'delivery'
  );
  const [horaExacta, setHoraExacta] = useState('21:30');
  const [clienteNombre, setClienteNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [notas, setNotas] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('transferencia');
  const [transferenciaConfirmada, setTransferenciaConfirmada] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mesaSubmitted, setMesaSubmitted] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authFallback, setAuthFallback] = useState<SignInResult | null>(null);

  const tipoEntrega: TipoEntrega = isInVenue
    ? qrContext.tipo === 'barra'
      ? 'barra'
      : 'mesa'
    : modalidad;

  const costoEnvio = useMemo(() => {
    if (isInVenue || modalidad !== 'delivery') return 0;
    if (cartSubtotal >= config.delivery.envioGratisDesde) return 0;
    return config.delivery.costoEnvio;
  }, [isInVenue, modalidad, cartSubtotal, config.delivery]);

  const total = cartSubtotal + costoEnvio;
  const freeShippingDiff = Math.max(
    0,
    config.delivery.envioGratisDesde - cartSubtotal
  );

  const waMessage = useMemo(
    () =>
      formatPedidoWhatsApp(
        {
          tipoEntrega,
          horaExacta: modalidad !== 'delivery' ? horaExacta : undefined,
          clienteNombre,
          direccionEnvio: direccion,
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
      tipoEntrega,
      modalidad,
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

  const copyField = async (label: string, value: string) => {
    await copyToClipboard(value);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleConfirmInVenue = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setAuthFallback(null);
    try {
      const res = await submitPedido({
        tipoEntrega,
        mesaId: qrContext.mesaId ?? 'BARRA',
        notas,
        metodoPago,
        costoEnvio: 0,
      });
      if (!res.ok) {
        if (res.authFallback) setAuthFallback(res.authFallback);
        return;
      }
      setSubmittedCode(res.pedido?.codigo ?? null);
      setSubmittedWaUrl(null);
      clearCart();
      setMesaSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterAndWhatsApp = async () => {
    if (cart.length === 0 || submitting) return;
    const nextWaUrl = waUrl;
    setSubmitting(true);
    setAuthFallback(null);
    try {
      const res = await submitPedido({
        tipoEntrega,
        horaExacta: modalidad !== 'delivery' ? horaExacta : undefined,
        clienteNombre,
        direccionEnvio: direccion,
        notas,
        metodoPago,
        transferenciaConfirmada,
        costoEnvio,
      });
      if (!res.ok) {
        if (res.authFallback) setAuthFallback(res.authFallback);
        return;
      }
      setSubmittedCode(res.pedido?.codigo ?? null);
      setSubmittedWaUrl(nextWaUrl);
      clearCart();
      setMesaSubmitted(true);
      window.open(nextWaUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={() => {
        setMesaSubmitted(false);
        setSubmittedWaUrl(null);
        setAuthFallback(null);
        onClose();
      }}
      title={isInVenue ? `Tu pedido · ${qrContext.label}` : 'Tu pedido'}
      subtitle={
        isInVenue
          ? 'Enviá directo a cocina o barra'
          : 'Delivery o encargo previo por WhatsApp'
      }
      maxWidthClass="max-w-lg"
    >
      <div className="p-5 sm:p-6">
        {mesaSubmitted ? (
          <div className="animate-fade-up space-y-4 py-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive-soft text-olive">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="font-serif text-2xl font-semibold">
              ¡Pedido {submittedCode ? `${submittedCode} ` : ''}enviado
              {isInVenue
                ? ` a ${qrContext.tipo === 'barra' ? 'la barra' : 'cocina'}`
                : ' al local'}
              !
            </h3>
            <p className="text-sm text-muted">
              {isInVenue ? (
                <>
                  Ya suena en el panel de encargados asociado a{' '}
                  <strong className="text-ink">{qrContext.label}</strong>.
                </>
              ) : (
                'El encargado ya recibió la notificación en tiempo real.'
              )}
            </p>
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
              onClick={() => {
                setMesaSubmitted(false);
                setSubmittedWaUrl(null);
                onClose();
              }}
              className="h-12 rounded-2xl bg-accent px-6 text-sm font-semibold text-white"
            >
              Volver a la carta
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-elevated text-muted">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h3 className="font-serif text-xl font-semibold">
              Tu pedido está vacío
            </h3>
            <p className="mt-1 text-sm text-muted">
              Sumá platos, tragos o probá “Decidí por mí”.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Items */}
            <div className="space-y-2.5">
              {cart.map((item) => (
                <div
                  key={item.itemId}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-bg p-3"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                    <SafeImage
                      mediaKey={item.imagenKey}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.nombre}
                    </p>
                    <p className="text-xs font-bold text-accent">
                      {formatPrice(item.precioUnitario * item.cantidad)}
                    </p>
                    {item.notas && (
                      <p className="truncate text-[11px] text-muted">
                        Nota: {item.notas}
                      </p>
                    )}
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
                    <span className="w-6 text-center text-xs font-bold">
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
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Vaciar carrito
              </button>
            </div>

            {/* Modalidad fuera del restaurante */}
            {!isInVenue && (
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  ¿Cómo querés recibirlo?
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'delivery', label: 'Delivery' },
                    { id: 'retiro', label: 'Retiro' },
                    { id: 'comer_en_local', label: 'Comer acá' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setModalidad(
                          opt.id as 'delivery' | 'retiro' | 'comer_en_local'
                        )
                      }
                      className={`h-11 rounded-2xl border px-2 text-xs font-semibold transition ${
                        modalidad === opt.id
                          ? 'border-accent bg-accent text-white'
                          : 'border-border bg-elevated text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {modalidad === 'delivery' && freeShippingDiff > 0 && (
                  <p className="rounded-xl bg-olive-soft px-3 py-2 text-xs font-medium text-olive">
                    Te faltan {formatPrice(freeShippingDiff)} para envío gratis.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    placeholder="Tu nombre"
                    className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                  {modalidad === 'delivery' ? (
                    <input
                      type="text"
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      placeholder="Dirección y piso/depto"
                      className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                    />
                  ) : (
                    <input
                      type="time"
                      value={horaExacta}
                      onChange={(e) => setHoraExacta(e.target.value)}
                      aria-label="Horario exacto"
                      className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Notas generales */}
            <input
              type="text"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Notas del pedido (ej: sin cubiertos, alergias...)"
              className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />

            {/* Medio de pago + Transferencia previa */}
            {!isInVenue && (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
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
                      className={`h-10 rounded-xl border text-xs font-semibold transition ${
                        metodoPago === mp.id
                          ? 'border-ink bg-ink text-bg'
                          : 'border-border bg-elevated text-ink'
                      }`}
                    >
                      {mp.label}
                    </button>
                  ))}
                </div>

                {metodoPago === 'transferencia' && (
                  <div className="space-y-2.5 rounded-2xl border border-olive/30 bg-olive-soft p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-olive">
                      <Landmark className="h-4 w-4" />
                      Transferencia previa para preparar tu pedido
                    </div>

                    {[
                      { key: 'alias', label: 'Alias', value: config.transferencia.alias },
                      { key: 'cbu', label: 'CBU', value: config.transferencia.cbu },
                      { key: 'titular', label: 'Titular', value: config.transferencia.titular },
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
                        Confirmo que transferiré el total y enviaré el comprobante
                        por WhatsApp antes de comenzar la preparación.
                      </span>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Cotización */}
            <div className="rounded-2xl bg-elevated p-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              {!isInVenue && modalidad === 'delivery' && (
                <div className="mt-1 flex justify-between text-muted">
                  <span>Envío estimado (~{config.delivery.tiempoEstimadoMin} min)</span>
                  <span className={costoEnvio === 0 ? 'font-semibold text-olive' : ''}>
                    {costoEnvio === 0 ? 'GRATIS' : formatPrice(costoEnvio)}
                  </span>
                </div>
              )}
              <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                <span className="font-semibold text-ink">Total estimado</span>
                <span className="font-serif text-2xl font-bold text-ink">
                  {formatPrice(total)}
                </span>
              </div>
            </div>

            <AuthFallbackNotice
              fallback={authFallback}
              onRetry={
                isInVenue ? handleConfirmInVenue : handleRegisterAndWhatsApp
              }
            />

            {/* CTAs */}
            {isInVenue ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmInVenue}
                className="flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting
                  ? 'Enviando a cocina...'
                  : `Enviar pedido a ${qrContext.label} · ${formatPrice(total)}`}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRegisterAndWhatsApp}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-stone-950 shadow-sm transition hover:brightness-95 disabled:opacity-60"
                >
                  <MessageCircle className="h-5 w-5" />
                  {submitting
                    ? 'Enviando pedido al local...'
                    : 'Enviar pedido por WhatsApp'}
                </button>
                <button
                  type="button"
                  onClick={() => copyField('resumen', waMessage)}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface text-xs font-semibold text-ink hover:bg-elevated"
                >
                  {copiedKey === 'resumen' ? (
                    <>
                      <Check className="h-4 w-4 text-olive" /> Resumen copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copiar resumen del pedido
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalShell>
  );
}
