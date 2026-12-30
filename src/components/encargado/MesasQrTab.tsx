'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Minus,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { copyToClipboard } from '@/lib/format';
import type { Mesa, ReservaZona } from '@/types/restaurant';

const ZONAS: ReservaZona[] = ['Salón', 'Patio/Vereda', 'Barra'];

function getNextSuggestedNumber(mesas: Mesa[]): string {
  const nums = mesas
    .map((m) => Number(m.numero))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (nums.length === 0) return '1';
  return String(Math.max(...nums) + 1);
}

export function MesasQrTab() {
  const {
    config,
    mesas,
    pedidos,
    llamados,
    addMesa,
    updateMesa,
    toggleMesaActiva,
    deleteMesa,
  } = useRestaurant();

  const [baseUrl, setBaseUrl] = useState('https://tu-restaurante.com');
  const [zoneFilter, setZoneFilter] = useState<ReservaZona | 'Todas'>('Todas');
  const [showSpecialQrs, setShowSpecialQrs] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Estado formulario crear
  const [newNumero, setNewNumero] = useState('');
  const [newEtiqueta, setNewEtiqueta] = useState('');
  const [newCapacidad, setNewCapacidad] = useState(4);
  const [newZona, setNewZona] = useState<ReservaZona>('Salón');
  const [createError, setCreateError] = useState<string | null>(null);

  // Estado edición inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNumero, setEditNumero] = useState('');
  const [editEtiqueta, setEditEtiqueta] = useState('');
  const [editCapacidad, setEditCapacidad] = useState(4);
  const [editZona, setEditZona] = useState<ReservaZona>('Salón');
  const [editError, setEditError] = useState<string | null>(null);

  // Confirmación eliminar, feedback copiar e impresión individual
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [printOnlyId, setPrintOnlyId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setBaseUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (showCreateForm && !newNumero) {
      setNewNumero(getNextSuggestedNumber(mesas));
    }
  }, [showCreateForm, newNumero, mesas]);

  useEffect(() => {
    if (!printOnlyId) return;
    const reset = () => setPrintOnlyId(null);
    window.addEventListener('afterprint', reset);
    const timer = window.setTimeout(() => {
      window.print();
    }, 80);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', reset);
    };
  }, [printOnlyId]);

  const cleanBase = baseUrl.trim().replace(/\/+$/, '');

  const activeCount = useMemo(
    () => mesas.filter((m) => m.activa).length,
    [mesas]
  );

  const filteredMesas = useMemo(() => {
    if (zoneFilter === 'Todas') return mesas;
    return mesas.filter((m) => m.zona === zoneFilter);
  }, [mesas, zoneFilter]);

  const occupiedCodes = useMemo(() => {
    const set = new Set<string>();
    for (const p of pedidos) {
      if (
        p.mesaId &&
        (p.tipoEntrega === 'mesa' || p.tipoEntrega === 'barra') &&
        p.estado !== 'cerrado'
      ) {
        set.add(p.mesaId.toLowerCase());
      }
    }
    for (const l of llamados) {
      if (!l.resuelto && l.mesaId) {
        set.add(l.mesaId.toLowerCase());
      }
    }
    return set;
  }, [pedidos, llamados]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addMesa({
      numero: newNumero,
      etiqueta: newEtiqueta,
      capacidad: newCapacidad,
      zona: newZona,
    });
    if (!res.ok) {
      setCreateError(res.error ?? 'No se pudo crear la mesa.');
      return;
    }
    setCreateError(null);
    setNewNumero('');
    setNewEtiqueta('');
    setNewCapacidad(4);
    setShowCreateForm(false);
  };

  const startEdit = (mesa: Mesa) => {
    setEditingId(mesa.id);
    setEditNumero(mesa.numero);
    setEditEtiqueta(mesa.etiqueta);
    setEditCapacidad(mesa.capacidad);
    setEditZona(mesa.zona);
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const saveEdit = (mesaId: string) => {
    const res = updateMesa(mesaId, {
      numero: editNumero,
      etiqueta: editEtiqueta,
      capacidad: editCapacidad,
      zona: editZona,
    });
    if (!res.ok) {
      setEditError(res.error ?? 'No se pudo actualizar.');
      return;
    }
    setEditError(null);
    setEditingId(null);
  };

  const handleCopyUrl = async (id: string, url: string) => {
    await copyToClipboard(url);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownloadSvg = (svgElementId: string, filename: string) => {
    const svg = document.getElementById(svgElementId);
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const specialEntries = useMemo(
    () => [
      {
        id: 'qr-barra-general',
        titulo: 'Barra (General)',
        subtitulo: 'Tragos, promos y picadas',
        url: `${cleanBase}/?zona=barra`,
      },
      {
        id: 'qr-pedir-general',
        titulo: 'Delivery / Retiros',
        subtitulo: 'Encargos fuera del local',
        url: `${cleanBase}/pedir`,
      },
    ],
    [cleanBase]
  );

  return (
    <div className="space-y-5">
      {/* Cabecera de gestión y creación */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
            <QrCode className="h-5 w-5 text-accent" />
            Mesas y códigos QR ({activeCount} activas / {mesas.length})
          </h2>
          <p className="text-xs text-muted">
            Creá, editá, pausá, descargá o imprimí los QR de cada mesa al instante.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setPrintOnlyId(null);
              window.print();
            }}
            className="inline-flex h-11 items-center gap-2 rounded-2xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-elevated"
          >
            <Printer className="h-4 w-4" />
            Imprimir todos
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setShowCreateForm((v) => !v);
            }}
            className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            {showCreateForm ? (
              <>
                <X className="h-4 w-4" /> Cancelar
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Nueva mesa
              </>
            )}
          </button>
        </div>
      </div>

      {/* Formulario crear nueva mesa */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="animate-fade-up space-y-3 rounded-3xl border border-accent/40 bg-surface p-5 shadow-soft print:hidden"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Crear mesa y generar su QR
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-muted">
              Código QR (URL) *
              <input
                type="text"
                required
                value={newNumero}
                onChange={(e) => {
                  setNewNumero(e.target.value);
                  setCreateError(null);
                }}
                placeholder="Ej: 7, 15 o P3"
                className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink focus:border-accent focus:outline-none"
              />
            </label>

            <label className="text-xs font-semibold text-muted sm:col-span-2">
              Nombre visible (opcional)
              <input
                type="text"
                value={newEtiqueta}
                onChange={(e) => setNewEtiqueta(e.target.value)}
                placeholder={`Ej: Mesa ${newNumero || '7'} o Patio Ventana`}
                className="mt-1 h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm font-normal text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-xs font-semibold text-muted">
              <span className="mb-1 block">Capacidad</span>
              <div className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-elevated p-1">
                <button
                  type="button"
                  onClick={() => setNewCapacidad((c) => Math.max(1, c - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-ink"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[54px] text-center text-xs font-bold text-ink">
                  {newCapacidad} pers.
                </span>
                <button
                  type="button"
                  onClick={() => setNewCapacidad((c) => Math.min(20, c + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-xs font-semibold text-muted">
              <span className="mb-1 block">Zona</span>
              <div className="flex flex-wrap gap-1.5">
                {ZONAS.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setNewZona(z)}
                    className={`h-10 rounded-xl border px-3 text-xs font-semibold transition ${
                      newZona === z
                        ? 'border-olive bg-olive text-white'
                        : 'border-border bg-elevated text-ink'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {createError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {createError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <span className="truncate text-[11px] text-muted">
              Link QR: <code>{cleanBase}/?mesa={newNumero.trim() || '...'}</code>
            </span>
            <button
              type="submit"
              className="h-11 rounded-2xl bg-ink px-5 text-sm font-semibold text-bg hover:opacity-90"
            >
              Crear mesa y QR
            </button>
          </div>
        </form>
      )}

      {/* URL base + filtros */}
      <div className="space-y-3 rounded-3xl border border-border bg-surface p-4 shadow-soft print:hidden">
        <label className="block text-xs font-semibold text-muted">
          URL base de los QR (usá tu dominio público al desplegar)
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="mt-1 h-10 w-full rounded-2xl border border-border bg-bg px-3.5 text-xs font-normal text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['Todas', ...ZONAS] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`h-9 rounded-full border px-3.5 text-xs font-semibold transition ${
                  zoneFilter === z
                    ? 'border-ink bg-ink text-bg'
                    : 'border-border bg-elevated text-ink hover:bg-surface'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSpecialQrs((v) => !v)}
            className="text-xs font-semibold text-accent hover:underline"
          >
            {showSpecialQrs ? 'Ocultar QRs fijos' : 'Mostrar QRs Barra/Delivery'}
          </button>
        </div>
      </div>

      {/* Grilla imprimible de Mesas */}
      {filteredMesas.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted print:hidden">
          No hay mesas en esta zona. Creá una con <strong>Nueva mesa</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-4">
          {filteredMesas.map((mesa) => {
            const qrUrl = `${cleanBase}/?mesa=${encodeURIComponent(mesa.numero)}`;
            const svgId = `enc-qr-mesa-${mesa.id}`;
            const isEditing = editingId === mesa.id;
            const isOccupied = occupiedCodes.has(mesa.numero.toLowerCase());
            const hideInPrint =
              printOnlyId !== null ? printOnlyId !== mesa.id : !mesa.activa;

            return (
              <article
                key={mesa.id}
                className={`flex break-inside-avoid flex-col rounded-3xl border bg-surface p-4 shadow-soft transition print:border-stone-300 print:bg-white print:text-stone-900 print:shadow-none ${
                  mesa.activa
                    ? 'border-border'
                    : 'border-dashed border-border opacity-70'
                } ${hideInPrint ? 'print:hidden' : ''}`}
              >
                {/* Estado superior */}
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-semibold text-ink print:bg-stone-100 print:text-stone-700">
                    {mesa.zona} · <Users className="h-3 w-3" /> {mesa.capacidad}
                  </span>

                  <div className="flex items-center gap-1.5 print:hidden">
                    {isOccupied && (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
                        Activa
                      </span>
                    )}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={mesa.activa}
                      onClick={() => toggleMesaActiva(mesa.id)}
                      title={mesa.activa ? 'Pausar mesa' : 'Activar mesa'}
                      className={`relative h-6 w-11 rounded-full transition ${
                        mesa.activa
                          ? 'bg-olive'
                          : 'bg-elevated ring-1 ring-border'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                          mesa.activa ? 'left-[22px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Contenido editable o vista QR */}
                {isEditing ? (
                  <div className="space-y-2.5 py-2 print:hidden">
                    <label className="block text-[11px] font-semibold text-muted">
                      Nombre visible
                      <input
                        type="text"
                        value={editEtiqueta}
                        onChange={(e) => setEditEtiqueta(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] font-semibold text-muted">
                        Código QR
                        <input
                          type="text"
                          value={editNumero}
                          onChange={(e) => {
                            setEditNumero(e.target.value);
                            setEditError(null);
                          }}
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                        />
                      </label>
                      <label className="text-[11px] font-semibold text-muted">
                        Capacidad
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={editCapacidad}
                          onChange={(e) =>
                            setEditCapacidad(Number(e.target.value))
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-sm font-normal text-ink"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ZONAS.map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => setEditZona(z)}
                          className={`h-8 rounded-lg border px-2.5 text-[11px] font-semibold ${
                            editZona === z
                              ? 'border-olive bg-olive text-white'
                              : 'border-border bg-elevated text-ink'
                          }`}
                        >
                          {z}
                        </button>
                      ))}
                    </div>
                    {editError && (
                      <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                        {editError}
                      </p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => saveEdit(mesa.id)}
                        className="h-9 flex-1 rounded-xl bg-olive text-xs font-semibold text-white"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="h-9 rounded-xl border border-border bg-elevated px-3 text-xs font-semibold text-ink"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted print:text-stone-500">
                      {config.nombre}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-ink print:text-stone-900">
                      {mesa.etiqueta}
                    </h3>
                    <div className="my-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
                      <QRCodeSVG
                        id={svgId}
                        value={qrUrl}
                        size={128}
                        level="M"
                      />
                    </div>
                    <p className="max-w-full truncate text-[10px] text-muted print:text-stone-500">
                      {qrUrl}
                    </p>
                    {!mesa.activa && (
                      <span className="mt-1.5 rounded-full bg-elevated px-2.5 py-0.5 text-[10px] font-bold uppercase text-muted print:hidden">
                        Pausada
                      </span>
                    )}
                  </div>
                )}

                {/* Acciones por tarjeta */}
                {!isEditing && (
                  <div className="mt-4 space-y-2 border-t border-border/70 pt-3 print:hidden">
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(mesa.id, qrUrl)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-elevated text-[11px] font-semibold text-ink hover:bg-accent-soft"
                      >
                        {copiedId === mesa.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-olive" /> OK
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadSvg(svgId, `qr-mesa-${mesa.numero}.svg`)
                        }
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-elevated text-[11px] font-semibold text-ink hover:bg-accent-soft"
                      >
                        <Download className="h-3.5 w-3.5" /> SVG
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintOnlyId(mesa.id)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-elevated text-[11px] font-semibold text-ink hover:bg-accent-soft"
                      >
                        <Printer className="h-3.5 w-3.5" /> Imprimir
                      </button>
                    </div>

                    {confirmDeleteId === mesa.id ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/10 px-2.5 py-1.5 text-[11px]">
                        <span className="font-semibold text-red-600 dark:text-red-300">
                          ¿Eliminar?
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              deleteMesa(mesa.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-7 rounded-lg bg-red-600 px-2.5 font-semibold text-white"
                          >
                            Quitar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-7 rounded-lg bg-surface px-2 font-semibold text-ink"
                          >
                            No
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1.5">
                        <a
                          href={qrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-border bg-bg text-[11px] font-semibold text-ink hover:border-accent"
                        >
                          Probar
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => startEdit(mesa)}
                          aria-label={`Editar ${mesa.etiqueta}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-bg text-ink hover:border-accent"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(mesa.id)}
                          aria-label={`Eliminar ${mesa.etiqueta}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-bg text-muted hover:border-red-500/40 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* QRs fijos especiales (Barra / Delivery) */}
      {showSpecialQrs && (
        <div
          className={`space-y-3 pt-2 ${
            printOnlyId && !specialEntries.some((e) => e.id === printOnlyId)
              ? 'print:hidden'
              : ''
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-muted print:hidden">
            QRs fijos de acceso rápido
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2">
            {specialEntries.map((entry) => {
              const svgId = `enc-${entry.id}`;
              const hide = printOnlyId !== null && printOnlyId !== entry.id;
              return (
                <article
                  key={entry.id}
                  className={`flex break-inside-avoid flex-col items-center rounded-3xl border border-border bg-surface p-4 text-center shadow-soft print:border-stone-300 print:bg-white print:text-stone-900 print:shadow-none ${
                    hide ? 'print:hidden' : ''
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted print:text-stone-500">
                    {config.nombre}
                  </span>
                  <h3 className="font-serif text-lg font-bold text-ink print:text-stone-900">
                    {entry.titulo}
                  </h3>
                  <p className="text-xs text-muted print:text-stone-600">
                    {entry.subtitulo}
                  </p>
                  <div className="my-3 rounded-2xl bg-white p-2.5 ring-1 ring-stone-200">
                    <QRCodeSVG
                      id={svgId}
                      value={entry.url}
                      size={112}
                      level="M"
                    />
                  </div>
                  <p className="max-w-full truncate text-[10px] text-muted print:text-stone-500">
                    {entry.url}
                  </p>
                  <div className="mt-3 flex gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(entry.id, entry.url)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-elevated px-3 text-[11px] font-semibold text-ink"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-olive" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSvg(svgId, `${entry.id}.svg`)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-elevated px-3 text-[11px] font-semibold text-ink"
                    >
                      <Download className="h-3.5 w-3.5" /> SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintOnlyId(entry.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-elevated px-3 text-[11px] font-semibold text-ink"
                    >
                      <Printer className="h-3.5 w-3.5" /> Imprimir
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
