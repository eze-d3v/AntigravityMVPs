'use client';

import React, { useState } from 'react';
import { Check, Clock, Minus, Plus, Trash2 } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { SafeImage } from '@/components/ui/SafeImage';
import type {
  DietaryTag,
  MediaKey,
  MenuCategory,
  MenuZona,
} from '@/types/restaurant';

const CATEGORIES: MenuCategory[] = [
  'entradas',
  'principales',
  'guarniciones',
  'picadas',
  'bebidas',
  'postres',
];

const ZONAS: { id: MenuZona; label: string }[] = [
  { id: 'salon', label: 'Salón' },
  { id: 'barra', label: 'Barra' },
  { id: 'delivery', label: 'Delivery' },
];

const TAGS: DietaryTag[] = ['Vegano', 'Sin TACC', 'Sin alcohol', 'Para compartir'];

const DEFAULT_MEDIA_BY_CAT: Record<MenuCategory, MediaKey> = {
  entradas: 'burrata',
  principales: 'ojoDeBife',
  guarniciones: 'papasRotas',
  picadas: 'tablaQuesos',
  bebidas: 'ginTonica',
  postres: 'flanCasero',
};

export function MenuExpressTab() {
  const {
    config,
    menu,
    addMenuItem,
    toggleMenuItemDisponible,
    updateMenuItemPrice,
    deleteMenuItem,
    updateDemoraEstimada,
  } = useRestaurant();

  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [categoria, setCategoria] = useState<MenuCategory>('principales');
  const [zonas, setZonas] = useState<MenuZona[]>(['salon', 'delivery']);
  const [etiquetas, setEtiquetas] = useState<DietaryTag[]>([]);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  const toggleTag = (tag: DietaryTag) => {
    setEtiquetas((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleZona = (z: MenuZona) => {
    setZonas((prev) =>
      prev.includes(z)
        ? prev.length > 1
          ? prev.filter((x) => x !== z)
          : prev
        : [...prev, z]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(precio);
    if (!nombre.trim() || !numericPrice) return;
    addMenuItem({
      nombre: nombre.trim(),
      descripcion:
        descripcion.trim() || 'Preparación del día hecha al momento.',
      precio: numericPrice,
      categoria,
      zonas,
      etiquetas,
      imagenKey: DEFAULT_MEDIA_BY_CAT[categoria],
      disponible: true,
    });
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setZonas(['salon', 'delivery']);
    setEtiquetas([]);
    setShowForm(false);
  };

  const savePrice = (itemId: string) => {
    const raw = priceDrafts[itemId];
    if (raw === undefined) return;
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    updateMenuItemPrice(itemId, numeric);
    setSavedId(itemId);
    window.setTimeout(() => setSavedId(null), 1400);
  };

  return (
    <div className="space-y-5">
      {/* Control rápido de demora en vivo */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-surface p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Demora en cocina</p>
            <p className="text-xs text-muted">
              Se actualiza en vivo en el Hub y en cada mesa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-border bg-elevated p-1.5">
          <button
            type="button"
            onClick={() => updateDemoraEstimada(config.demoraEstimadaMin - 5)}
            aria-label="Restar 5 minutos"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-ink shadow-sm"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[68px] text-center font-serif text-lg font-bold text-ink">
            {config.demoraEstimadaMin} min
          </span>
          <button
            type="button"
            onClick={() => updateDemoraEstimada(config.demoraEstimadaMin + 5)}
            aria-label="Sumar 5 minutos"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-ink shadow-sm"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold">
            Stock y precios ({menu.length})
          </h2>
          <p className="text-xs text-muted">
            Pausá/activá con un toque o editá el precio al instante.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Cancelar' : 'Agregar plato'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-up space-y-3 rounded-3xl border border-accent/40 bg-surface p-5 shadow-soft"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre del plato o trago"
              className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm sm:col-span-2 focus:border-accent focus:outline-none"
            />
            <input
              type="number"
              required
              min={100}
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="Precio ARS"
              className="h-11 rounded-2xl border border-border bg-bg px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Descripción breve (1 línea)"
            className="h-11 w-full rounded-2xl border border-border bg-bg px-3.5 text-sm focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as MenuCategory)}
              className="h-10 rounded-xl border border-border bg-bg px-3 text-xs font-semibold"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>

            <span className="text-[11px] font-bold uppercase text-muted">
              Zonas:
            </span>
            {ZONAS.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => toggleZona(z.id)}
                className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                  zonas.includes(z.id)
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-muted'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
                  etiquetas.includes(tag)
                    ? 'border-olive bg-olive text-white'
                    : 'border-border bg-elevated text-ink'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="h-11 rounded-2xl bg-ink px-5 text-sm font-semibold text-bg hover:opacity-90"
          >
            Guardar en la carta
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        {menu.map((item) => {
          const draftPrice = priceDrafts[item.id] ?? String(item.precio);
          const dirty = draftPrice !== String(item.precio);
          return (
            <div
              key={item.id}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm transition ${
                !item.disponible ? 'opacity-75' : ''
              }`}
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                <SafeImage mediaKey={item.imagenKey} className="h-full w-full" />
              </div>

              <div className="min-w-[140px] flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {item.nombre}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {item.zonas?.map((z) => (
                    <span
                      key={z}
                      className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-semibold uppercase text-muted"
                    >
                      {z}
                    </span>
                  ))}
                </div>
              </div>

              {/* Edición rápida de precio */}
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={draftPrice}
                  onChange={(e) =>
                    setPriceDrafts((prev) => ({
                      ...prev,
                      [item.id]: e.target.value,
                    }))
                  }
                  aria-label={`Precio de ${item.nombre}`}
                  className="h-10 w-24 rounded-xl border border-border bg-bg px-2.5 text-xs font-bold text-ink focus:border-accent focus:outline-none"
                />
                {(dirty || savedId === item.id) && (
                  <button
                    type="button"
                    onClick={() => savePrice(item.id)}
                    aria-label="Guardar precio"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive text-white"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Switch grande ON/OFF de stock */}
              <button
                type="button"
                role="switch"
                aria-checked={item.disponible}
                onClick={() => toggleMenuItemDisponible(item.id)}
                className={`relative h-9 w-16 shrink-0 rounded-full transition ${
                  item.disponible ? 'bg-olive' : 'bg-elevated ring-1 ring-border'
                }`}
              >
                <span
                  className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition ${
                    item.disponible ? 'left-8' : 'left-1'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => deleteMenuItem(item.id)}
                aria-label={`Eliminar ${item.nombre}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-bg text-muted transition hover:border-red-500/40 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
