'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type { DietaryTag, MediaKey, MenuCategory } from '@/types/restaurant';

const CATEGORIES: MenuCategory[] = [
  'entradas',
  'principales',
  'guarniciones',
  'picadas',
  'bebidas',
  'postres',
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
  const { menu, addMenuItem, toggleMenuItemDisponible, deleteMenuItem } =
    useRestaurant();

  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [categoria, setCategoria] = useState<MenuCategory>('principales');
  const [etiquetas, setEtiquetas] = useState<DietaryTag[]>([]);

  const toggleTag = (tag: DietaryTag) => {
    setEtiquetas((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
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
      etiquetas,
      imagenKey: DEFAULT_MEDIA_BY_CAT[categoria],
      disponible: true,
    });
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setEtiquetas([]);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold">
            Control express de la carta ({menu.length})
          </h2>
          <p className="text-xs text-muted">
            Los cambios se reflejan al instante en la vista de clientes.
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

          <div className="flex flex-wrap gap-2">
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

            {TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`h-10 rounded-xl border px-3 text-xs font-semibold transition ${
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
        {menu.map((item) => (
          <div
            key={item.id}
            className={`flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm transition ${
              !item.disponible ? 'opacity-70' : ''
            }`}
          >
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
              <SafeImage mediaKey={item.imagenKey} className="h-full w-full" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {item.nombre}
              </p>
              <p className="text-xs text-muted">
                {item.categoria} ·{' '}
                <strong className="text-ink">{formatPrice(item.precio)}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleMenuItemDisponible(item.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                  item.disponible
                    ? 'border-olive/30 bg-olive-soft text-olive'
                    : 'border-border bg-elevated text-muted'
                }`}
              >
                {item.disponible ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Disponible
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Pausado
                  </>
                )}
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
          </div>
        ))}
      </div>
    </div>
  );
}
