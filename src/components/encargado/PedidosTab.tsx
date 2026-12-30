'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatMinutesAgo, formatPrice } from '@/lib/format';
import type { EstadoPedido } from '@/types/restaurant';

const ESTADO_META: Record<
  EstadoPedido,
  { label: string; style: string; next?: EstadoPedido; nextLabel?: string }
> = {
  nuevo: {
    label: 'Nuevo',
    style: 'bg-accent text-white border-accent shadow-sm',
    next: 'en_preparacion',
    nextLabel: 'Preparar',
  },
  en_preparacion: {
    label: 'En cocina',
    style:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    next: 'listo',
    nextLabel: 'Marcar listo',
  },
  listo: {
    label: 'Listo',
    style: 'bg-olive-soft text-olive border-olive/30',
    next: 'entregado',
    nextLabel: 'Entregar',
  },
  entregado: {
    label: 'Entregado',
    style: 'bg-elevated text-muted border-border',
    next: 'cerrado',
    nextLabel: 'Archivar',
  },
  cerrado: {
    label: 'Cerrado',
    style: 'bg-elevated text-muted border-border',
  },
};

interface PedidosTabProps {
  scope: 'salon' | 'externos';
  highlightedOrderId?: string | null;
}

export function PedidosTab({ scope, highlightedOrderId }: PedidosTabProps) {
  const { pedidos, llamados, updatePedidoEstado, resolveLlamado } =
    useRestaurant();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeCalls = useMemo(
    () => (scope === 'salon' ? llamados.filter((l) => !l.resuelto) : []),
    [llamados, scope]
  );

  const filtered = useMemo(() => {
    return pedidos.filter((p) => {
      if (scope === 'salon') {
        return p.tipoEntrega === 'mesa' || p.tipoEntrega === 'barra';
      }
      return (
        p.tipoEntrega === 'delivery' ||
        p.tipoEntrega === 'retiro' ||
        p.tipoEntrega === 'comer_en_local'
      );
    });
  }, [pedidos, scope]);

  const handleResolveCall = async (callId: string) => {
    if (busyId) return;
    setBusyId(callId);
    setActionError(null);
    try {
      await resolveLlamado(callId);
    } catch {
      setActionError(
        'No se pudo marcar el llamado como atendido. Verificá que tu correo esté autorizado en Admin → Equipo de Encargados.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateOrderState = async (
    pedidoId: string,
    next: EstadoPedido
  ) => {
    if (busyId) return;
    setBusyId(pedidoId);
    setActionError(null);
    try {
      await updatePedidoEstado(pedidoId, next);
    } catch {
      setActionError(
        'No se pudo actualizar el estado del pedido. Verificá que tu correo esté autorizado en Admin → Equipo de Encargados.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Llamados de mozo en vivo (solo en pestaña Salón / Mesas) */}
      {activeCalls.length > 0 && (
        <div className="space-y-2.5 rounded-3xl border border-accent/40 bg-accent-soft p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
            <BellRing className="h-4 w-4 animate-pulse" />
            Llamados pendientes ({activeCalls.length})
          </p>
          <div className="space-y-2">
            {activeCalls.map((call) => (
              <div
                key={call.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface p-3 shadow-sm"
              >
                <div>
                  <span className="text-sm font-bold text-ink">
                    {call.mesaId === 'BARRA' ? 'Barra' : `Mesa ${call.mesaId}`}
                  </span>
                  <span className="ml-2 text-xs text-muted">
                    {formatMinutesAgo(call.createdAt)}
                  </span>
                  <p className="text-xs text-muted">{call.motivo}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === call.id}
                  onClick={() => {
                    void handleResolveCall(call.id);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-olive px-3.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {busyId === call.id ? 'Guardando...' : 'Atendido'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          No hay pedidos en esta sección todavía. Cuando un cliente envíe un
          pedido desde su celular, va a sonar y aparecer acá al instante.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((pedido) => {
            const meta = ESTADO_META[pedido.estado];
            const isNuevo = pedido.estado === 'nuevo';
            const isHighlighted = highlightedOrderId === pedido.id;
            const isSalon =
              pedido.tipoEntrega === 'mesa' || pedido.tipoEntrega === 'barra';
            return (
              <article
                id={`pedido-${pedido.id}`}
                key={pedido.id}
                className={`flex flex-col rounded-3xl border bg-surface p-4 transition-all duration-300 ${
                  isHighlighted
                    ? 'border-accent ring-4 ring-accent/30 shadow-elevated'
                    : isNuevo
                    ? 'border-accent/60 ring-2 ring-accent/15 shadow-soft'
                    : 'border-border shadow-soft'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        isNuevo
                          ? 'bg-accent text-white'
                          : 'bg-elevated text-accent'
                      }`}
                    >
                      {isSalon ? (
                        <Utensils className="h-4 w-4" />
                      ) : (
                        <ShoppingBag className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-ink">
                        {pedido.codigo} ·{' '}
                        {isSalon
                          ? pedido.mesaId === 'BARRA'
                            ? 'Barra'
                            : `Mesa ${pedido.mesaId}`
                          : pedido.tipoEntrega === 'delivery'
                          ? 'Delivery'
                          : pedido.tipoEntrega === 'retiro'
                          ? 'Retiro'
                          : 'Encargo en local'}
                      </h3>
                      <p className="flex items-center gap-1 text-[11px] text-muted">
                        <Clock className="h-3 w-3" />
                        {formatMinutesAgo(pedido.createdAt)}
                        {pedido.horaExacta && ` · Para las ${pedido.horaExacta}`}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.style}`}
                  >
                    {isNuevo && <Check className="h-3 w-3 stroke-[3]" />}
                    {meta.label}
                  </span>
                </div>

                {(pedido.clienteNombre || pedido.direccionEnvio) && (
                  <p className="mt-2.5 rounded-xl bg-bg px-3 py-2 text-xs text-muted">
                    {pedido.clienteNombre && (
                      <strong className="text-ink">
                        {pedido.clienteNombre}
                      </strong>
                    )}
                    {pedido.direccionEnvio && ` · ${pedido.direccionEnvio}`}
                  </p>
                )}

                {pedido.notas && (
                  <p className="mt-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs text-ink">
                    Nota: {pedido.notas}
                  </p>
                )}

                <ul className="mt-3 space-y-1 border-t border-border/70 pt-3 text-xs">
                  {pedido.items.map((it, idx) => (
                    <li
                      key={`${it.itemId}-${idx}`}
                      className="flex justify-between gap-2"
                    >
                      <span className="text-ink">
                        <strong>{it.cantidad}x</strong> {it.nombre}
                        {it.notas ? (
                          <span className="ml-1 text-muted">({it.notas})</span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-muted">
                        {formatPrice(it.precioUnitario * it.cantidad)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                  <div>
                    <span className="block text-[10px] uppercase text-muted">
                      {pedido.metodoPago}
                      {pedido.transferenciaConfirmada ? ' · Comp. OK' : ''}
                      {pedido.requiereFactura ? ' · Factura' : ''}
                    </span>
                    <span className="font-serif text-lg font-bold text-ink">
                      {formatPrice(pedido.total)}
                    </span>
                  </div>

                  {meta.next && (
                    <button
                      type="button"
                      disabled={busyId === pedido.id}
                      onClick={() => {
                        void handleUpdateOrderState(pedido.id, meta.next!);
                      }}
                      className="h-10 rounded-xl bg-accent px-4 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
                    >
                      {busyId === pedido.id ? 'Guardando...' : meta.nextLabel}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
