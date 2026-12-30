'use client';

import React, { useMemo } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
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
    style: 'bg-accent-soft text-accent border-accent/30',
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
}

export function PedidosTab({ scope }: PedidosTabProps) {
  const { pedidos, llamados, updatePedidoEstado, resolveLlamado } =
    useRestaurant();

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

  return (
    <div className="space-y-6">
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
                  onClick={() => resolveLlamado(call.id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-olive px-3.5 text-xs font-semibold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Atendido
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          No hay pedidos en esta sección todavía.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((pedido) => {
            const meta = ESTADO_META[pedido.estado];
            const isSalon =
              pedido.tipoEntrega === 'mesa' || pedido.tipoEntrega === 'barra';
            return (
              <article
                key={pedido.id}
                className="flex flex-col rounded-3xl border border-border bg-surface p-4 shadow-soft"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-accent">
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
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.style}`}
                  >
                    {meta.label}
                  </span>
                </div>

                {(pedido.clienteNombre || pedido.direccionEnvio) && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2 text-xs text-muted">
                    <span>
                      {pedido.clienteNombre && (
                        <strong className="text-ink">
                          {pedido.clienteNombre}
                        </strong>
                      )}
                      {pedido.direccionEnvio && ` · ${pedido.direccionEnvio}`}
                      {pedido.direccionReferencia &&
                        ` (${pedido.direccionReferencia})`}
                    </span>
                    {pedido.direccionMapsUrl && (
                      <a
                        href={pedido.direccionMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Ver en Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                <ul className="mt-3 space-y-1 border-t border-border/70 pt-3 text-xs">
                  {pedido.items.map((it, idx) => (
                    <li
                      key={`${it.itemId}-${idx}`}
                      className="flex justify-between"
                    >
                      <span className="text-ink">
                        <strong>{it.cantidad}x</strong> {it.nombre}
                      </span>
                      <span className="text-muted">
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
                      onClick={() => updatePedidoEstado(pedido.id, meta.next!)}
                      className="h-10 rounded-xl bg-accent px-4 text-xs font-semibold text-white transition hover:bg-accent-hover"
                    >
                      {meta.nextLabel}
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
