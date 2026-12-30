'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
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
import type {
  MetodoPago,
  OrderMode,
  QrContext,
  TipoEntrega,
} from '@/types/restaurant';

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

  const isInVenue = qrContext.tipo === 'mesa' || qrContext.tipo === 'barra';
  const orderMode: OrderMode =
    qrContext.tipo === 'mesa'
      ? 'table_qr'
      : qrContext.tipo === 'barra'
      ? 'bar_qr'
      : checkoutDraft.orderMode;

  const externalMode: 'delivery' | 'pickup' =
    checkoutDraft.orderMode === 'delivery' ? 'delivery' : 'pickup';

  const tipoEntrega: TipoEntrega =
    orderMode === 'bar_qr'
      ? 'barra'
      : orderMode === 'table_qr'
      ? 'mesa'
      : orderMode === 'delivery'
      ? 'delivery'
      : 'retiro';

  const [inVenueNotes, setInVenueNotes] = useState('');
  const [nameWarning, setNameWarning] = useState<string | null>(null);
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [confirmPendingRemoval, setConfirmPendingRemoval] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mesaSubmitted, setMesaSubmitted] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);

  const dateOptions = useMemo(() => getAvailableDates(config), [config]);
  const selectedDate = dateOptions.some((d) => d.iso === checkoutDraft.scheduledDate)
    ? checkoutDraft.scheduledDate
    : dateOptions[0]?.iso ?? '';

  const slotsInfo = useMemo(
    () => getAvailableSlotsForDate(selectedDate, externalMode),
    [getAvailableSlotsForDate, selectedDate, externalMode]
  );

  // Asegurar que la franja seleccionada exista en la fecha/modalidad actual
  useEffect(() => {
    if (isInVenue) return;
    if (
      slotsInfo.slots.length > 0 &&
      !slotsInfo.slots.some((s) => s.value === checkoutDraft.scheduledSlot)
    ) {
      updateCheckoutDraft({ scheduledSlot: slotsInfo.slots[0].value });
    } else if (slotsInfo.slots.length === 0 && checkoutDraft.scheduledSlot) {
      updateCheckoutDraft({ scheduledSlot: '' });
    }
  }, [
    isInVenue,
    slotsInfo.slots,
    checkoutDraft.scheduledSlot,
    updateCheckoutDraft,
  ]);

  useEffect(() => {
    if (pendingRemovalCount === 0) setConfirmPendingRemoval(false);
  }, [pendingRemovalCount]);

  // Validaciones de dominio (solo aplican fuera de QR mesa/barra)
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
  const slotValid = isInVenue || Boolean(checkoutDraft.scheduledSlot);

  const externalHasErrors =
    !isInVenue &&
    (!nameValidation.valid ||
      !phoneValidation.valid ||
      (externalMode === 'delivery' && !addressValidation.valid) ||
      !slotValid);

  const costoEnvio = useMemo(() => {
    if (isInVenue || externalMode !== 'delivery' || cartSubtotal <= 0) return 0;
    if (cartSubtotal >= config.delivery.envioGratisDesde) return 0;
    return config.delivery.costoEnvio;
  }, [isInVenue, externalMode, cartSubtotal, config.delivery]);

  const recargoEnvio = useMemo(() => {
    if (isInVenue || externalMode !== 'delivery' || cartSubtotal <= 0) return 0;
    return Math.max(0, config.delivery.recargoEnvio ?? 0);
  }, [isInVenue, externalMode, cartSubtotal, config.delivery.recargoEnvio]);

  const total = cartSubtotal + costoEnvio + recargoEnvio;
  const freeShippingDiff = Math.max(
    0,
    config.delivery.envioGratisDesde - cartSubtotal
  );

  const waMessage = useMemo(
    () =>
      formatPedidoWhatsApp(
        {
          tipoEntrega,
          orderMode,
          scheduledDate: isInVenue ? undefined : selectedDate,
          scheduledSlot: isInVenue ? undefined : checkoutDraft.scheduledSlot,
          clienteNombre: isInVenue ? undefined : checkoutDraft.clienteNombre,
          clienteTelefono: isInVenue ? undefined : checkoutDraft.clienteTelefono,
          direccionEnvio:
            !isInVenue && externalMode === 'delivery'
              ? checkoutDraft.direccionEnvio
              : undefined,
          notas: isInVenue ? inVenueNotes : checkoutDraft.notas,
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
      tipoEntrega,
      orderMode,
      isInVenue,
      selectedDate,
      checkoutDraft,
      externalMode,
      inVenueNotes,
      activeCartItems,
      cartSubtotal,
      costoEnvio,
      recargoEnvio,
      total,
      config,
    ]
  );

  const waUrl = buildWhatsAppUrl(config.whatsappNumero, waMessage);

  const copyField = async (label: string, value: string) => {
    await copyToClipboard(value);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const focusFirstInvalid = () => {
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
    if (externalMode === 'delivery' && !addressValidation.valid) {
      addressRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      addressRef.current?.focus();
      return;
    }
    if (!slotValid) {
      slotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleConfirmInVenue = () => {
    if (total <= 0 || isSubmitting) return;
    if (pendingRemovalCount > 0 && !confirmPendingRemoval) {
      setConfirmPendingRemoval(true);
      return;
    }
    const order = submitPedido({
      tipoEntrega,
      orderMode,
      mesaId: qrContext.mesaId ?? 'BARRA',
      notas: inVenueNotes,
      metodoPago: 'efectivo',
      costoEnvio: 0,
      recargoEnvio: 0,
    });
    if (!order) return;
    clearCart();
    setInVenueNotes('');
    setConfirmPendingRemoval(false);
    setMesaSubmitted(true);
  };

  const handleSendWhatsApp = () => {
    setAttemptedSubmit(true);
    if (total <= 0 || isSubmitting) return;
    if (externalHasErrors) {
      focusFirstInvalid();
      return;
    }
    if (pendingRemovalCount > 0 && !confirmPendingRemoval) {
      setConfirmPendingRemoval(true);
      return;
    }

    const order = submitPedido({
      tipoEntrega,
      orderMode,
      scheduledDate: selectedDate,
      scheduledSlot: checkoutDraft.scheduledSlot,
      clienteNombre: checkoutDraft.clienteNombre,
      clienteTelefono: checkoutDraft.clienteTelefono,
      direccionEnvio:
        externalMode === 'delivery' ? checkoutDraft.direccionEnvio : undefined,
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

  return (
    <ModalShell
      open={open}
      onClose={() => {
        setMesaSubmitted(false);
        setConfirmPendingRemoval(false);
        onClose();
      }}
      title={isInVenue ? `Tu pedido · ${qrContext.label}` : 'Tu pedido'}
      subtitle={
        isInVenue
          ? 'Enviá directo a cocina o barra'
          : 'Delivery o retiro programado por WhatsApp'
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
              ¡Pedido enviado a {qrContext.tipo === 'barra' ? 'la barra' : 'cocina'}!
            </h3>
            <p className="text-sm text-muted">
              Ya figura en el panel de encargados asociado a{' '}
              <strong className="text-ink">{qrContext.label}</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setMesaSubmitted(false);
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
              Sumá platos, tragos o probá “Ayudame a elegir”.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Ítems del carrito (soporte qty=0 atenuado + confirmación inline) */}
            <div className="space-y-2.5">
              {cart.map((item) => (
                <CartItemRow
                  key={item.itemId}
                  item={item}
                  stockCap={getItemStockCap(item.itemId)}
                  onUpdateQty={updateCartQty}
                  onConfirmRemove={confirmRemoveCartItem}
                  onRestore={restoreCartItem}
                />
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

            {/* Aviso explícito si hay ítems en 0 al intentar confirmar */}
            {pendingRemovalCount > 0 && confirmPendingRemoval && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
                <p className="flex items-start gap-2 font-semibold text-amber-800 dark:text-amber-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Tenés {pendingRemovalCount}{' '}
                    {pendingRemovalCount === 1
                      ? 'ítem en 0 pendiente'
                      : 'ítems en 0 pendientes'}{' '}
                    de baja. Se excluirán del pedido al confirmar.
                  </span>
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      discardPendingRemovalItems();
                      setConfirmPendingRemoval(false);
                    }}
                    className="h-8 rounded-xl bg-surface px-3 font-semibold text-ink shadow-sm"
                  >
                    Quitar ahora y seguir
                  </button>
                </div>
              </div>
            )}

            {/* Modalidad fuera del restaurante (EN QR mesa/barra se OCULTAN fecha, hora y dirección) */}
            {!isInVenue && (
              <div className="space-y-4 border-t border-border pt-4">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                    ¿Cómo querés recibirlo?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'pickup', label: 'Retiro en local' },
                      { id: 'delivery', label: 'Delivery' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateCheckoutDraft({
                            orderMode: opt.id as 'delivery' | 'pickup',
                          })
                        }
                        className={`h-11 rounded-2xl border px-2 text-xs font-semibold transition ${
                          externalMode === opt.id
                            ? 'border-accent bg-accent text-white'
                            : 'border-border bg-elevated text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {externalMode === 'delivery' && freeShippingDiff > 0 && cartSubtotal > 0 && (
                  <p className="rounded-xl bg-olive-soft px-3 py-2 text-xs font-medium text-olive">
                    Te faltan {formatPrice(freeShippingDiff)} para envío gratis.
                  </p>
                )}

                {/* Nombre & Teléfono validados en tiempo real */}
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
                            ? 'Solo se permiten letras, tildes, ñ, espacios, apóstrofes o guiones.'
                            : null
                        );
                        updateCheckoutDraft({ clienteNombre: value });
                      }}
                      placeholder="Ej: Sofía Pérez"
                      className={`mt-1 h-11 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink placeholder:text-muted focus:outline-none ${
                        (attemptedSubmit && !nameValidation.valid) || nameWarning
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {(nameWarning || (attemptedSubmit && !nameValidation.valid)) && (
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
                      className={`mt-1 h-11 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink placeholder:text-muted focus:outline-none ${
                        (attemptedSubmit && !phoneValidation.valid) || phoneWarning
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {(phoneWarning ||
                      (attemptedSubmit && !phoneValidation.valid)) && (
                      <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
                        {phoneWarning ?? phoneValidation.error}
                      </span>
                    )}
                  </label>
                </div>

                {/* Dirección solo para delivery */}
                {externalMode === 'delivery' && (
                  <label className="block text-xs font-semibold text-muted">
                    Dirección de entrega *
                    <input
                      ref={addressRef}
                      type="text"
                      value={checkoutDraft.direccionEnvio}
                      onChange={(e) =>
                        updateCheckoutDraft({ direccionEnvio: e.target.value })
                      }
                      placeholder="Calle, altura y piso/depto"
                      className={`mt-1 h-11 w-full rounded-2xl border bg-bg px-3.5 text-sm font-normal text-ink placeholder:text-muted focus:outline-none ${
                        attemptedSubmit && !addressValidation.valid
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-border focus:border-accent'
                      }`}
                    />
                    {attemptedSubmit && !addressValidation.valid && (
                      <span className="mt-1 block text-[11px] font-medium text-red-600 dark:text-red-400">
                        {addressValidation.error}
                      </span>
                    )}
                  </label>
                )}

                {/* Fecha y franjas horarias */}
                <div ref={slotRef} className="space-y-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                    <CalendarDays className="h-3.5 w-3.5 text-accent" />
                    Fecha y franja ({slotsInfo.intervalMin} min)
                  </span>
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {dateOptions.map((d) => (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => updateCheckoutDraft({ scheduledDate: d.iso })}
                        className={`h-9 shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
                          selectedDate === d.iso
                            ? 'border-ink bg-ink text-bg'
                            : 'border-border bg-elevated text-ink'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  {slotsInfo.slots.length === 0 ? (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                      {!slotsInfo.isOpenDay
                        ? 'El local permanece cerrado ese día.'
                        : 'No quedan franjas disponibles para hoy. Elegí otra fecha.'}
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
                </div>
              </div>
            )}

            {/* Notas generales */}
            <input
              type="text"
              value={isInVenue ? inVenueNotes : checkoutDraft.notas}
              onChange={(e) =>
                isInVenue
                  ? setInVenueNotes(e.target.value)
                  : updateCheckoutDraft({ notas: e.target.value })
              }
              placeholder="Aclaraciones del pedido (ej: sin cubiertos, alergias...)"
              className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />

            {/* Medio de pago + Transferencia previa (solo fuera de QR mesa/barra) */}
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
                      onClick={() =>
                        updateCheckoutDraft({
                          metodoPago: mp.id as MetodoPago,
                        })
                      }
                      className={`h-10 rounded-xl border text-xs font-semibold transition ${
                        checkoutDraft.metodoPago === mp.id
                          ? 'border-ink bg-ink text-bg'
                          : 'border-border bg-elevated text-ink'
                      }`}
                    >
                      {mp.label}
                    </button>
                  ))}
                </div>

                {checkoutDraft.metodoPago === 'transferencia' && (
                  <div className="space-y-2.5 rounded-2xl border border-olive/30 bg-olive-soft p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-olive">
                      <Landmark className="h-4 w-4" />
                      Transferencia previa para preparar tu pedido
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
                        Confirmo que transferiré el total y enviaré el comprobante
                        por WhatsApp antes de comenzar la preparación.
                      </span>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Desglose transparente */}
            <div className="rounded-2xl bg-elevated p-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              {!isInVenue && externalMode === 'delivery' && (
                <div className="mt-1 flex justify-between text-muted">
                  <span>
                    Envío estimado (~{config.delivery.tiempoEstimadoMin} min)
                  </span>
                  <span
                    className={costoEnvio === 0 ? 'font-semibold text-olive' : ''}
                  >
                    {costoEnvio === 0 ? 'GRATIS' : formatPrice(costoEnvio)}
                  </span>
                </div>
              )}
              {!isInVenue && recargoEnvio > 0 && (
                <div className="mt-1 flex justify-between text-muted">
                  <span>Recargo</span>
                  <span>{formatPrice(recargoEnvio)}</span>
                </div>
              )}
              <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                <span className="font-semibold text-ink">Total estimado</span>
                <span className="font-serif text-2xl font-bold text-ink">
                  {formatPrice(total)}
                </span>
              </div>
            </div>

            {/* CTAs */}
            {isInVenue ? (
              <button
                type="button"
                disabled={total <= 0 || isSubmitting}
                onClick={handleConfirmInVenue}
                className="flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-semibold text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting
                  ? 'Enviando pedido...'
                  : total <= 0
                  ? 'Sumá al menos un ítem'
                  : `Enviar pedido a ${qrContext.label} · ${formatPrice(total)}`}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={total <= 0 || isSubmitting}
                  onClick={handleSendWhatsApp}
                  className={`flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    externalHasErrors
                      ? 'bg-accent text-white hover:bg-accent-hover'
                      : 'bg-[#25D366] text-stone-950 hover:brightness-95'
                  }`}
                >
                  <MessageCircle className="h-5 w-5" />
                  {isSubmitting
                    ? 'Registrando pedido...'
                    : total <= 0
                    ? 'Sumá al menos un ítem'
                    : externalHasErrors
                    ? 'Completar datos requeridos'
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
