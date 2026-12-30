'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Landmark,
  MessageCircle,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import {
  getAvailableDates,
  sanitizeNameInput,
  sanitizePhoneInput,
  validateCustomerName,
  validateCustomerPhone,
  validateDeliveryAddress,
} from '@/lib/checkout';
import { copyToClipboard, formatPrice } from '@/lib/format';
import { buildWhatsAppUrl, formatPedidoWhatsApp } from '@/lib/whatsapp';
import { ModalShell } from '@/components/ui/ModalShell';
import { CartItemRow } from './CartItemRow';
import type { MetodoPago } from '@/types/restaurant';

export type ExternalOrderMode = 'pickup' | 'delivery';

interface GuidedCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  mode: ExternalOrderMode;
  onModeChange: (mode: ExternalOrderMode) => void;
}

/**
 * Cierre guiado en 3 pasos cortos para /pedir:
 * 1) Datos validados, fecha/franja horaria (con cruce de medianoche) y carrito con qty=0
 * 2) Cotización transparente + transferencia copiable
 * 3) Resumen y envío por WhatsApp con bloqueo anti doble envío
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
    activeCartItems,
    cartSubtotal,
    pendingRemovalCount,
    isSubmitting,
    checkoutDraft,
    getItemStockCap,
    updateCartQty,
    confirmRemoveCartItem,
    restoreCartItem,
    discardPendingRemovalItems,
    clearCart,
    updateCheckoutDraft,
    getAvailableSlotsForDate,
    submitPedido,
  } = useRestaurant();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nameWarning, setNameWarning] = useState<string | null>(null);
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);
  const [attemptedStep1, setAttemptedStep1] = useState(false);
  const [confirmPendingRemoval, setConfirmPendingRemoval] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setConfirmPendingRemoval(false);
    }
  }, [open]);

  useEffect(() => {
    if (pendingRemovalCount === 0) setConfirmPendingRemoval(false);
  }, [pendingRemovalCount]);

  // Sincronizar modo recibido desde /pedir con borrador persistido
  useEffect(() => {
    if (checkoutDraft.orderMode !== mode) {
      updateCheckoutDraft({ orderMode: mode });
    }
  }, [mode, checkoutDraft.orderMode, updateCheckoutDraft]);

  const dateOptions = useMemo(() => getAvailableDates(config), [config]);
  const selectedDate = dateOptions.some(
    (d) => d.iso === checkoutDraft.scheduledDate
  )
    ? checkoutDraft.scheduledDate
    : dateOptions[0]?.iso ?? '';

  const slotsInfo = useMemo(
    () => getAvailableSlotsForDate(selectedDate, mode),
    [getAvailableSlotsForDate, selectedDate, mode]
  );

  // Asegurar que siempre haya una franja válida seleccionada si existen
  useEffect(() => {
    if (
      slotsInfo.slots.length > 0 &&
      !slotsInfo.slots.some((s) => s.value === checkoutDraft.scheduledSlot)
    ) {
      updateCheckoutDraft({ scheduledSlot: slotsInfo.slots[0].value });
    } else if (slotsInfo.slots.length === 0 && checkoutDraft.scheduledSlot) {
      updateCheckoutDraft({ scheduledSlot: '' });
    }
  }, [slotsInfo.slots, checkoutDraft.scheduledSlot, updateCheckoutDraft]);

  const nameValidation = useMemo(
    () => validateCustomerName(checkoutDraft.clienteNombre),
    [checkoutDraft.clienteNombre]
  );
  const phoneValidation = useMemo(
    () => validateCustomerPhone(checkoutDraft.clienteTelefono),
    [checkoutDraft.clienteTelefono]
  );
  const addressValidation = useMemo(
    () => validateDeliveryAddress(checkoutDraft.direccionEnvio),
    [checkoutDraft.direccionEnvio]
  );
  const slotValid = Boolean(checkoutDraft.scheduledSlot);

  const step1Valid =
    nameValidation.valid &&
    phoneValidation.valid &&
    (mode !== 'delivery' || addressValidation.valid) &&
    slotValid &&
    cartSubtotal > 0;

  const costoEnvio = useMemo(() => {
    if (mode !== 'delivery' || cartSubtotal <= 0) return 0;
    if (cartSubtotal >= config.delivery.envioGratisDesde) return 0;
    return config.delivery.costoEnvio;
  }, [mode, cartSubtotal, config.delivery]);

  const recargoEnvio = useMemo(() => {
    if (mode !== 'delivery' || cartSubtotal <= 0) return 0;
    return Math.max(0, config.delivery.recargoEnvio ?? 0);
  }, [mode, cartSubtotal, config.delivery.recargoEnvio]);

  const total = cartSubtotal + costoEnvio + recargoEnvio;
  const freeShippingDiff = Math.max(
    0,
    config.delivery.envioGratisDesde - cartSubtotal
  );

  const waMessage = useMemo(
    () =>
      formatPedidoWhatsApp(
        {
          tipoEntrega: mode === 'delivery' ? 'delivery' : 'retiro',
          orderMode: mode,
          scheduledDate: selectedDate,
          scheduledSlot: checkoutDraft.scheduledSlot,
          clienteNombre: checkoutDraft.clienteNombre,
          clienteTelefono: checkoutDraft.clienteTelefono,
          direccionEnvio:
            mode === 'delivery' ? checkoutDraft.direccionEnvio : undefined,
          notas: checkoutDraft.notas,
          items: activeCartItems.map((c) => ({
            itemId: c.itemId,
            nombre: c.nombre,
            cantidad: c.cantidad,
            precioUnitario: c.precioUnitario,
            notas: c.notas,
          })),
          subtotal: cartSubtotal,
          costoEnvio,
          recargoEnvio,
          total,
          metodoPago: checkoutDraft.metodoPago,
          transferenciaConfirmada: checkoutDraft.transferenciaConfirmada,
        },
        config
      ),
    [
      mode,
      selectedDate,
      checkoutDraft,
      activeCartItems,
      cartSubtotal,
      costoEnvio,
      recargoEnvio,
      total,
      config,
    ]
  );

  const waUrl = buildWhatsAppUrl(config.whatsappNumero, waMessage);

  const copyField = async (key: string, value: string) => {
    await copyToClipboard(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const focusFirstInvalid = () => {
    window.setTimeout(() => {
      if (!nameValidation.valid) {
        nameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        nameRef.current?.focus();
        return;
      }
      if (!phoneValidation.valid) {
        phoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        phoneRef.current?.focus();
        return;
      }
      if (mode === 'delivery' && !addressValidation.valid) {
        addressRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        addressRef.current?.focus();
        return;
      }
      if (!slotValid) {
        slotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleGoToStep2 = () => {
    setAttemptedStep1(true);
    if (!step1Valid) {
      focusFirstInvalid();
      return;
    }
    setStep(2);
  };

  const handleRegisterAndSend = () => {
    setAttemptedStep1(true);
    if (!step1Valid || total <= 0 || isSubmitting) {
      if (!step1Valid) {
        setStep(1);
        focusFirstInvalid();
      }
      return;
    }
    if (pendingRemovalCount > 0 && !confirmPendingRemoval) {
      setConfirmPendingRemoval(true);
      return;
    }

    const order = submitPedido({
      tipoEntrega: mode === 'delivery' ? 'delivery' : 'retiro',
      orderMode: mode,
      scheduledDate: selectedDate,
      scheduledSlot: checkoutDraft.scheduledSlot,
      clienteNombre: checkoutDraft.clienteNombre,
      clienteTelefono: checkoutDraft.clienteTelefono,
      direccionEnvio:
        mode === 'delivery' ? checkoutDraft.direccionEnvio : undefined,
      notas: checkoutDraft.notas,
      metodoPago: checkoutDraft.metodoPago,
      transferenciaConfirmada: checkoutDraft.transferenciaConfirmada,
      costoEnvio,
      recargoEnvio,
    });
    if (!order) return;

    setConfirmPendingRemoval(false);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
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
        {cart.length === 0 ? (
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
                  onClick={() => {
                    if (s.n === 1) {
                      setStep(1);
                    } else if (!step1Valid) {
                      setAttemptedStep1(true);
                      setStep(1);
                      focusFirstInvalid();
                    } else {
                      setStep(s.n as 1 | 2 | 3);
                    }
                  }}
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

            {/* PASO 1: Datos, fecha/franja horaria y dirección */}
            {step === 1 && (
              <div className="animate-fade-up space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onModeChange('pickup')}
                    className={`h-11 rounded-2xl border text-xs font-semibold transition ${
                      mode === 'pickup'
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

                {/* Nombre & Teléfono */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-muted">
                    Tu nombre *
                    <input
                      ref={nameRef}
                      type="text"
                      value={checkoutDraft.clienteNombre}
                      onChange={(e) => {
                        const { value, blockedInvalid } = sanitizeNameInput(
                          e.target.value
                        );
                        setNameWarning(
                          blockedInvalid
                            ? 'Solo letras, tildes, ñ, espacios, apóstrofes o guiones.'
                            : null
                        );
                        updateCheckoutDraft({ clienteNombre: value });
                      }}
                      placeholder="Ej: Martín Gómez"
                      className={`mt-1 h-12 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink focus:outline-none ${
                        (attemptedStep1 && !nameValidation.valid) || nameWarning
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {(nameWarning || (attemptedStep1 && !nameValidation.valid)) && (
                      <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
                        {nameWarning ?? nameValidation.error}
                      </span>
                    )}
                  </label>

                  <label className="text-xs font-semibold text-muted">
                    Teléfono / WhatsApp *
                    <input
                      ref={phoneRef}
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={checkoutDraft.clienteTelefono}
                      onChange={(e) => {
                        const { value, blockedInvalid } = sanitizePhoneInput(
                          e.target.value
                        );
                        setPhoneWarning(
                          blockedInvalid ? 'Ingresá solo números (0-9).' : null
                        );
                        updateCheckoutDraft({ clienteTelefono: value });
                      }}
                      placeholder="Ej: 1155550199"
                      className={`mt-1 h-12 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink focus:outline-none ${
                        (attemptedStep1 && !phoneValidation.valid) || phoneWarning
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {(phoneWarning ||
                      (attemptedStep1 && !phoneValidation.valid)) && (
                      <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
                        {phoneWarning ?? phoneValidation.error}
                      </span>
                    )}
                  </label>
                </div>

                {/* Dirección solo para delivery */}
                {mode === 'delivery' && (
                  <label className="block text-xs font-semibold text-muted">
                    Dirección y piso/depto *
                    <input
                      ref={addressRef}
                      type="text"
                      value={checkoutDraft.direccionEnvio}
                      onChange={(e) =>
                        updateCheckoutDraft({ direccionEnvio: e.target.value })
                      }
                      placeholder="Ej: Gorriti 4500, 3B"
                      className={`mt-1 h-12 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink focus:outline-none ${
                        attemptedStep1 && !addressValidation.valid
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {attemptedStep1 && !addressValidation.valid && (
                      <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
                        {addressValidation.error}
                      </span>
                    )}
                  </label>
                )}

                {/* Fecha y franjas horarias */}
                <div ref={slotRef} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                      <CalendarDays className="h-3.5 w-3.5 text-accent" />
                      Fecha y horario *
                    </span>
                    <span className="text-[10px] text-muted">
                      Demora est. {slotsInfo.prepMarginMin} min
                    </span>
                  </div>

                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {dateOptions.map((d) => (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() =>
                          updateCheckoutDraft({ scheduledDate: d.iso })
                        }
                        className={`h-9 shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
                          selectedDate === d.iso
                            ? 'border-ink bg-ink text-bg'
                            : d.isOpenDay
                            ? 'border-border bg-elevated text-ink'
                            : 'border-border bg-bg text-muted opacity-70'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>

                  {slotsInfo.slots.length === 0 ? (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                      {!slotsInfo.isOpenDay
                        ? 'El local está cerrado ese día. Elegí otra fecha.'
                        : 'Ya no quedan franjas disponibles para hoy. Elegí otro día.'}
                    </p>
                  ) : (
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                      {slotsInfo.slots.map((slot) => (
                        <button
                          key={slot.value}
                          type="button"
                          onClick={() =>
                            updateCheckoutDraft({ scheduledSlot: slot.value })
                          }
                          className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition ${
                            checkoutDraft.scheduledSlot === slot.value
                              ? 'border-accent bg-accent text-white'
                              : 'border-border bg-surface text-ink hover:bg-elevated'
                          }`}
                        >
                          <Clock className="h-3 w-3 opacity-70" />
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {attemptedStep1 && !slotValid && (
                    <span className="block text-[11px] font-medium text-red-600 dark:text-red-400">
                      Elegí una fecha y franja horaria disponible.
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={checkoutDraft.notas}
                  onChange={(e) =>
                    updateCheckoutDraft({ notas: e.target.value })
                  }
                  placeholder="Nota opcional (cubiertos, timbre, alergia...)"
                  className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />

                {/* Carrito con soporte qty=0 */}
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Tu pedido ({activeCartItems.reduce((a, b) => a + b.cantidad, 0)}
                      {pendingRemovalCount > 0
                        ? ` · ${pendingRemovalCount} en 0`
                        : ''}
                      )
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
                    <CartItemRow
                      key={item.itemId}
                      item={item}
                      stockCap={getItemStockCap(item.itemId)}
                      compact
                      onUpdateQty={updateCartQty}
                      onConfirmRemove={confirmRemoveCartItem}
                      onRestore={restoreCartItem}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={cartSubtotal <= 0}
                  onClick={handleGoToStep2}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-base font-semibold text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cartSubtotal <= 0
                    ? 'Sumá al menos un ítem'
                    : 'Continuar a cotización'}
                  {cartSubtotal > 0 && <ArrowRight className="h-5 w-5" />}
                </button>
              </div>
            )}

            {/* PASO 2: Cotización transparente + transferencia copiable */}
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
                  {recargoEnvio > 0 && (
                    <div className="mt-1 flex justify-between text-muted">
                      <span>Recargo</span>
                      <span>{formatPrice(recargoEnvio)}</span>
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
                        onClick={() =>
                          updateCheckoutDraft({
                            metodoPago: mp.id as MetodoPago,
                          })
                        }
                        className={`h-11 rounded-2xl border text-xs font-semibold transition ${
                          checkoutDraft.metodoPago === mp.id
                            ? 'border-ink bg-ink text-bg'
                            : 'border-border bg-elevated text-ink'
                        }`}
                      >
                        {mp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Datos de transferencia siempre visibles cuando elige transferencia */}
                {checkoutDraft.metodoPago === 'transferencia' && (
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
                        checked={checkoutDraft.transferenciaConfirmada}
                        onChange={(e) =>
                          updateCheckoutDraft({
                            transferenciaConfirmada: e.target.checked,
                          })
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

            {/* PASO 3: Confirmación de pendientes + Resumen + WhatsApp */}
            {step === 3 && (
              <div className="animate-fade-up space-y-4">
                {pendingRemovalCount > 0 && (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
                    <p className="flex items-start gap-2 font-semibold text-amber-800 dark:text-amber-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {confirmPendingRemoval
                          ? `Al tocar enviar se excluirán ${pendingRemovalCount} ítem(s) en 0.`
                          : `Tenés ${pendingRemovalCount} ítem(s) en 0 pendientes de confirmación. No se incluyen en el total.`}
                      </span>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          discardPendingRemovalItems();
                          setConfirmPendingRemoval(false);
                        }}
                        className="h-8 rounded-xl bg-surface px-3 font-semibold text-ink shadow-sm"
                      >
                        Quitar ítems en 0
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="h-8 rounded-xl border border-border bg-bg px-3 font-semibold text-ink"
                      >
                        Revisar carrito
                      </button>
                    </div>
                  </div>
                )}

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

                <button
                  type="button"
                  disabled={total <= 0 || isSubmitting}
                  onClick={handleRegisterAndSend}
                  className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-stone-950 shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageCircle className="h-5 w-5" />
                  {isSubmitting
                    ? 'Registrando pedido...'
                    : pendingRemovalCount > 0 && confirmPendingRemoval
                    ? 'Confirmar y enviar por WhatsApp'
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
