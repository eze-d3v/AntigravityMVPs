'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, Printer, QrCode } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';

interface QrEntry {
  id: string;
  titulo: string;
  subtitulo: string;
  url: string;
}

export function QrGeneratorSection({ restaurantName }: { restaurantName: string }) {
  const { mesas } = useRestaurant();
  const [baseUrl, setBaseUrl] = useState('https://tu-restaurante.com');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const cleanBase = baseUrl.replace(/\/+$/, '');

  const entries: QrEntry[] = useMemo(() => {
    const list: QrEntry[] = [
      {
        id: 'qr-barra',
        titulo: 'Barra',
        subtitulo: 'Tragos, promos y picadas',
        url: `${cleanBase}/?zona=barra`,
      },
      {
        id: 'qr-pedir',
        titulo: 'Delivery / Retiros',
        subtitulo: 'Encargos fuera del local',
        url: `${cleanBase}/pedir`,
      },
    ];
    for (const mesa of mesas) {
      if (!mesa.activa) continue;
      list.push({
        id: `qr-${mesa.id}`,
        titulo: mesa.etiqueta,
        subtitulo: `${mesa.zona} · ${mesa.capacidad} pers.`,
        url: `${cleanBase}/?mesa=${encodeURIComponent(mesa.numero)}`,
      });
    }
    return list;
  }, [cleanBase, mesas]);

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6 print:border-0 print:bg-white print:p-0 print:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
            <QrCode className="h-5 w-5 text-accent" />
            QRs imprimibles por mesa y zona
          </h2>
          <p className="text-xs text-muted">
            Sincronizados con las mesas activas gestionadas en{' '}
            <strong className="text-ink">/encargado</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/encargado"
            className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-border bg-elevated px-4 text-xs font-semibold text-ink hover:border-accent"
          >
            Gestionar mesas
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-ink px-4 text-xs font-semibold text-bg hover:opacity-90"
          >
            <Printer className="h-4 w-4" />
            Imprimir QRs
          </button>
        </div>
      </div>

      <label className="block text-xs font-semibold text-muted print:hidden">
        URL base del sitio
        <input
          type="url"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
        />
      </label>

      {/* Grilla imprimible */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 print:grid-cols-3 print:gap-4">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="flex break-inside-avoid flex-col items-center rounded-2xl border border-border bg-white p-4 text-center text-stone-900"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">
              {restaurantName}
            </span>
            <p className="mt-0.5 font-serif text-lg font-bold text-stone-900">
              {entry.titulo}
            </p>
            <div className="my-3 rounded-xl bg-white p-2 ring-1 ring-stone-200">
              <QRCodeSVG value={entry.url} size={112} level="M" />
            </div>
            <p className="text-[11px] font-medium text-stone-600">
              {entry.subtitulo}
            </p>
            <p className="mt-1 max-w-full truncate text-[9px] text-stone-400">
              {entry.url}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
