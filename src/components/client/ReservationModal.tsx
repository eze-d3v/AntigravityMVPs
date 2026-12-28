'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { copyToClipboard, getTodayIsoDate } from '@/lib/format';
import { buildWhatsAppUrl, formatReservaWhatsApp } from '@/lib/whatsapp';
import { ModalShell } from '@/components/ui/ModalShell';
import type { ReservaZona } from '@/types/restaurant';

interface ReservationModalProps {
  open: boolean;
  onClose: () => void;
}

const ZONAS: ReservaZona[] = ['Patio/Vereda', 'Salón', 'Barra'];
const HORARIOS = ['13:00', '14:00', '20:00', '20:30', '21:00', '21:30', '22:00'];

export function ReservationModal({ open, onClose }: ReservationModalProps) {
  const { config } = useRestaurant();
  const [fecha, setFecha] = useState(getTodayIsoDate());
  const [hora, setHora] = useState('21:00');
  const [personas, setPersonas] = useState(2);
  const [zona, setZona] = useState<ReservaZona>('Patio/Vereda');
  const [nombre, setNombre] = useState('');
  const [nota, setNota] = useState('');
  const [copied, setCopied] = useState(false);

  const message = useMemo(
    () =>
      formatReservaWhatsApp(
        { fecha, hora, personas, zona, nombre, nota },
        config
      ),
    [fecha, hora, personas, zona, nombre, nota, config]
  );

  const waUrl = buildWhatsAppUrl(config.whatsappNumero, message);

  const handleCopy = async () => {
    await copyToClipboard(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Reservar mesa"
      subtitle="Se envía formateado directo a nuestro WhatsApp"
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              Fecha
            </label>
            <input
              type="date"
              value={fecha}
              min={getTodayIsoDate()}
              onChange={(e) => setFecha(e.target.value)}
              className="h-12 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              Personas
            </label>
            <div className="flex h-12 items-center justify-between rounded-2xl border border-border bg-elevated px-2">
              <button
                type="button"
                onClick={() => setPersonas((p) => Math.max(1, p - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-ink"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold">
                {personas} {personas === 1 ? 'persona' : 'personas'}
              </span>
              <button
                type="button"
                onClick={() => setPersonas((p) => Math.min(16, p + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-ink"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Hora */}
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
            Hora preferida
          </label>
          <div className="flex flex-wrap gap-2">
            {HORARIOS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHora(h)}
                className={`h-10 rounded-xl border px-3.5 text-xs font-semibold transition ${
                  hora === h
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-elevated text-ink hover:bg-surface'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        {/* Zona */}
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
            Zona
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ZONAS.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZona(z)}
                className={`h-11 rounded-2xl border px-2 text-xs font-semibold transition ${
                  zona === z
                    ? 'border-olive bg-olive text-white'
                    : 'border-border bg-elevated text-ink hover:bg-surface'
                }`}
              >
                {z}
              </button>
            ))}
          </div>
        </div>

        {/* Nombre & nota */}
        <div className="grid grid-cols-1 gap-3">
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre"
            className="h-12 w-full rounded-2xl border border-border bg-bg px-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <input
            type="text"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Nota opcional (cumpleaños, silla bebé, alergia...)"
            className="h-12 w-full rounded-2xl border border-border bg-bg px-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        {/* Vista previa */}
        <div className="rounded-2xl border border-border bg-elevated/70 p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted">
              <CalendarCheck className="h-3.5 w-3.5 text-olive" />
              Vista previa del mensaje
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copiar resumen
                </>
              )}
            </button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink/90">
            {message}
          </pre>
        </div>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-bold text-stone-950 shadow-sm transition hover:brightness-95 active:scale-[0.98]"
        >
          <MessageCircle className="h-5 w-5" />
          Enviar reserva por WhatsApp
        </a>
      </div>
    </ModalShell>
  );
}
