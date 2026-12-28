'use client';

import React, { useState } from 'react';
import { Award, MessageCircle, Plus, UserPlus } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { getTodayIsoDate } from '@/lib/format';
import { buildWhatsAppUrl, formatPromoClienteWhatsApp } from '@/lib/whatsapp';

export function ClientesCrmTab() {
  const { config, clientes, addCliente, incrementClienteVisita } =
    useRestaurant();

  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [nota, setNota] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !contacto.trim()) return;
    addCliente({
      nombre: nombre.trim(),
      contacto: contacto.trim(),
      visitas: 1,
      ultimaVisita: getTodayIsoDate(),
      notaPreferencia: nota.trim() || undefined,
    });
    setNombre('');
    setContacto('');
    setNota('');
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold">
            Registro de clientes ({clientes.length})
          </h2>
          <p className="text-xs text-muted">
            Con 4 o más visitas se marcan como frecuentes para enviar promos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-olive px-4 text-sm font-semibold text-white hover:opacity-90"
        >
          <UserPlus className="h-4 w-4" />
          {showForm ? 'Cancelar' : 'Nuevo cliente'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-up grid grid-cols-1 gap-3 rounded-3xl border border-olive/30 bg-surface p-5 shadow-soft sm:grid-cols-3"
        >
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre y apellido"
            className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm focus:border-accent focus:outline-none"
          />
          <input
            type="text"
            required
            value={contacto}
            onChange={(e) => setContacto(e.target.value)}
            placeholder="WhatsApp (ej: 54911...)"
            className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm focus:border-accent focus:outline-none"
          />
          <input
            type="text"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Preferencia opcional"
            className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="h-11 rounded-2xl bg-ink px-5 text-sm font-semibold text-bg sm:col-span-3"
          >
            Guardar cliente
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {clientes.map((c) => (
          <div
            key={c.id}
            className="flex flex-col rounded-3xl border border-border bg-surface p-4 shadow-soft"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {c.nombre}
                </h3>
                <p className="text-xs text-muted">{c.contacto}</p>
              </div>
              {c.frecuente && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  Frecuente
                </span>
              )}
            </div>

            {c.notaPreferencia && (
              <p className="mt-2 rounded-xl bg-bg px-3 py-2 text-xs text-muted">
                {c.notaPreferencia}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <div className="text-xs">
                <strong className="text-ink">{c.visitas} visitas</strong>
                <span className="text-muted"> · Última: {c.ultimaVisita}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => incrementClienteVisita(c.id)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-elevated px-3 text-xs font-semibold text-ink hover:bg-accent-soft"
                >
                  <Plus className="h-3.5 w-3.5" />
                  +1 visita
                </button>
                <a
                  href={buildWhatsAppUrl(
                    c.contacto,
                    formatPromoClienteWhatsApp(c, config)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#25D366] px-3 text-xs font-bold text-stone-950"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Promo
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
