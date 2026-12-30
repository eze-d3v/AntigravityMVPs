'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  Landmark,
  MessagesSquare,
  QrCode,
  RotateCcw,
  Save,
  SunMoon,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { Navbar } from '@/components/layout/Navbar';
import { QrGeneratorSection } from '@/components/admin/QrGeneratorSection';
import { EncargadosTeamSection } from '@/components/admin/EncargadosTeamSection';
import type { RestaurantConfig } from '@/types/restaurant';

export default function AdminPage() {
  const { config, updateConfig, resetDemoData } = useRestaurant();
  const [draft, setDraft] = useState<RestaurantConfig>(config);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateConfig(draft);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  const updateFaq = (id: string, field: 'pregunta' | 'respuesta', value: string) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f) => (f.id === id ? { ...f, [field]: value } : f)),
    }));
  };

  return (
    <div className="min-h-screen bg-bg pb-20">
      <Navbar
        rightSlot={
          <Link
            href="/encargado"
            className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-elevated"
          >
            <ClipboardList className="h-4 w-4 text-olive" />
            <span className="hidden sm:inline">Encargado</span>
          </Link>
        }
      />

      <main className="mx-auto max-w-4xl px-4 pt-6 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link
              href="/"
              className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a la carta cliente
            </Link>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Administración Central
            </h1>
            <p className="text-sm text-muted">
              Fase 3 · Equipo de encargados, horarios, tema automático, transferencia, WhatsApp, bot FAQ y zonas QR.
            </p>
          </div>
          <span className="rounded-full bg-olive-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-olive">
            Fase 3
          </span>
        </div>

        <EncargadosTeamSection />

        <form onSubmit={handleSave} className="space-y-6 print:hidden">
          {/* General & WhatsApp */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="font-serif text-xl font-semibold">
              Identidad, WhatsApp y estado en vivo
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted">
                Nombre del local
                <input
                  type="text"
                  value={draft.nombre}
                  onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Número WhatsApp (sin + ni espacios)
                <input
                  type="text"
                  value={draft.whatsappNumero}
                  onChange={(e) =>
                    setDraft({ ...draft, whatsappNumero: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted sm:col-span-2">
                Enlace de reseñas en Google
                <input
                  type="url"
                  value={draft.googleReviewUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, googleReviewUrl: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Demora estimada (min)
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={draft.demoraEstimadaMin}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      demoraEstimadaMin: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Estado del local
                <select
                  value={draft.forzarEstado}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      forzarEstado: e.target.value as 'auto' | 'abierto' | 'cerrado',
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                >
                  <option value="auto">Automático por horarios</option>
                  <option value="abierto">Forzar Abierto</option>
                  <option value="cerrado">Forzar Cerrado</option>
                </select>
              </label>
            </div>
          </section>

          {/* Horarios & Tema automático */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <SunMoon className="h-5 w-5 text-accent" />
              Horarios y tema automático
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="text-xs font-semibold text-muted">
                Apertura mediodía
                <input
                  type="time"
                  value={draft.horarios.mediodia.apertura}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      horarios: {
                        ...draft.horarios,
                        mediodia: {
                          ...draft.horarios.mediodia,
                          apertura: e.target.value,
                        },
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Cierre mediodía
                <input
                  type="time"
                  value={draft.horarios.mediodia.cierre}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      horarios: {
                        ...draft.horarios,
                        mediodia: {
                          ...draft.horarios.mediodia,
                          cierre: e.target.value,
                        },
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Hora inicio Claro
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={draft.tema.horaInicioClaro}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tema: {
                        ...draft.tema,
                        horaInicioClaro: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Hora inicio Oscuro
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={draft.tema.horaInicioOscuro}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      tema: {
                        ...draft.tema,
                        horaInicioOscuro: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                />
              </label>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Clock className="h-3.5 w-3.5 text-accent" />
              Modo Noche activo automáticamente desde las {draft.tema.horaInicioOscuro}:00 hs hasta las {draft.tema.horaInicioClaro}:00 hs.
            </p>
          </section>

          {/* Transferencia & Delivery */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <Landmark className="h-5 w-5 text-olive" />
              Datos de transferencia y envío
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-muted">
                Alias bancario
                <input
                  type="text"
                  value={draft.transferencia.alias}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      transferencia: {
                        ...draft.transferencia,
                        alias: e.target.value,
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                CBU / CVU
                <input
                  type="text"
                  value={draft.transferencia.cbu}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      transferencia: {
                        ...draft.transferencia,
                        cbu: e.target.value,
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Titular
                <input
                  type="text"
                  value={draft.transferencia.titular}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      transferencia: {
                        ...draft.transferencia,
                        titular: e.target.value,
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
              <label className="text-xs font-semibold text-muted">
                Costo de envío (ARS)
                <input
                  type="number"
                  min={0}
                  value={draft.delivery.costoEnvio}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      delivery: {
                        ...draft.delivery,
                        costoEnvio: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink"
                />
              </label>
            </div>
          </section>

          {/* Zonas QR */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <QrCode className="h-5 w-5 text-accent" />
              Textos de zonas QR
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-2xl bg-bg p-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  QR Mesa (`/?mesa=12`)
                </span>
                <input
                  type="text"
                  value={draft.zonasQr.mesa.titulo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      zonasQr: {
                        ...draft.zonasQr,
                        mesa: { ...draft.zonasQr.mesa, titulo: e.target.value },
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                />
                <input
                  type="text"
                  value={draft.zonasQr.mesa.subtitulo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      zonasQr: {
                        ...draft.zonasQr,
                        mesa: { ...draft.zonasQr.mesa, subtitulo: e.target.value },
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs"
                />
              </div>

              <div className="space-y-2 rounded-2xl bg-bg p-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-olive">
                  QR Barra (`/?zona=barra`)
                </span>
                <input
                  type="text"
                  value={draft.zonasQr.barra.titulo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      zonasQr: {
                        ...draft.zonasQr,
                        barra: { ...draft.zonasQr.barra, titulo: e.target.value },
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm"
                />
                <input
                  type="text"
                  value={draft.zonasQr.barra.subtitulo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      zonasQr: {
                        ...draft.zonasQr,
                        barra: {
                          ...draft.zonasQr.barra,
                          subtitulo: e.target.value,
                        },
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-xs"
                />
              </div>
            </div>
          </section>

          {/* Textos del Bot FAQ */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
              <MessagesSquare className="h-5 w-5 text-olive" />
              Textos del Bot de WhatsApp / FAQ
            </h2>
            <div className="space-y-3">
              {draft.faqs.map((faq) => (
                <div key={faq.id} className="space-y-2 rounded-2xl bg-bg p-3.5">
                  <input
                    type="text"
                    value={faq.pregunta}
                    onChange={(e) => updateFaq(faq.id, 'pregunta', e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={faq.respuesta}
                    onChange={(e) => updateFaq(faq.id, 'respuesta', e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface p-3 text-xs"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Acciones */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-border bg-surface px-4 text-xs font-semibold text-muted hover:text-red-500"
            >
              <RotateCcw className="h-4 w-4" />
              Restaurar datos demo
            </button>

            <button
              type="submit"
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
            >
              <Save className="h-4 w-4" />
              Guardar configuración
            </button>
          </div>
        </form>

        <div className="mt-8 print:mt-0">
          <QrGeneratorSection restaurantName={draft.nombre} />
        </div>

        {savedToast && (
          <div className="animate-fade-up fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-bg shadow-elevated">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Configuración guardada localmente
          </div>
        )}
      </main>
    </div>
  );
}
