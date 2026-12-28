'use client';

import React, { useMemo, useState } from 'react';
import {
  EyeOff,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type {
  DietaryTag,
  MenuCategory,
  MenuItem,
  QrContext,
} from '@/types/restaurant';

const CATEGORY_LABELS: Record<MenuCategory | 'todas', string> = {
  todas: 'Todo',
  entradas: 'Entradas',
  principales: 'Principales',
  guarniciones: 'Guarniciones',
  picadas: 'Picadas',
  bebidas: 'Bebidas',
  postres: 'Postres',
};

const ALL_TAGS: DietaryTag[] = [
  'Vegano',
  'Sin TACC',
  'Sin alcohol',
  'Para compartir',
];

const TAG_STYLE: Record<DietaryTag, string> = {
  Vegano: 'bg-olive-soft text-olive border-olive/25',
  'Sin TACC': 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  'Sin alcohol': 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  'Para compartir': 'bg-accent-soft text-accent border-accent/25',
};

interface LiveMenuSectionProps {
  qrContext: QrContext;
  onSelectItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}

export function LiveMenuSection({
  qrContext,
  onSelectItem,
  onQuickAdd,
}: LiveMenuSectionProps) {
  const { menu, menuFilters, setMenuFilters } = useRestaurant();
  const [search, setSearch] = useState('');

  // En modo Barra priorizamos Bebidas y Picadas al frente
  const categories: (MenuCategory | 'todas')[] = useMemo(() => {
    if (qrContext.tipo === 'barra') {
      return [
        'todas',
        'bebidas',
        'picadas',
        'entradas',
        'principales',
        'guarniciones',
        'postres',
      ];
    }
    return [
      'todas',
      'entradas',
      'principales',
      'picadas',
      'guarniciones',
      'bebidas',
      'postres',
    ];
  }, [qrContext.tipo]);

  const toggleTag = (tag: DietaryTag) => {
    setMenuFilters((prev) => ({
      ...prev,
      etiquetas: prev.etiquetas.includes(tag)
        ? prev.etiquetas.filter((t) => t !== tag)
        : [...prev.etiquetas, tag],
    }));
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (menuFilters.ocultarAgotados && !item.disponible) return false;
      if (
        menuFilters.categoria !== 'todas' &&
        item.categoria !== menuFilters.categoria
      ) {
        return false;
      }
      if (
        menuFilters.etiquetas.length > 0 &&
        !menuFilters.etiquetas.every((t) => item.etiquetas.includes(t))
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.nombre} ${item.descripcion} ${item.etiquetas.join(' ')} ${item.categoria}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menu, menuFilters, search]);

  // Agrupado por categoría cuando se ve "Todo"
  const groupedSections = useMemo(() => {
    const catOrder = categories.filter((c): c is MenuCategory => c !== 'todas');
    if (menuFilters.categoria !== 'todas') {
      return [{ categoria: menuFilters.categoria, items: filteredItems }];
    }
    return catOrder
      .map((cat) => ({
        categoria: cat,
        items: filteredItems.filter((item) => item.categoria === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [categories, filteredItems, menuFilters.categoria]);

  const clearFilters = () => {
    setSearch('');
    setMenuFilters({
      categoria: 'todas',
      etiquetas: [],
      ocultarAgotados: false,
    });
  };

  return (
    <section id="menu-vivo" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Carta en vivo
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            {qrContext.tipo === 'barra'
              ? 'Tragos, picadas y cocina'
              : 'Elegí tu próximo plato'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            setMenuFilters((prev) => ({
              ...prev,
              ocultarAgotados: !prev.ocultarAgotados,
            }))
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
            menuFilters.ocultarAgotados
              ? 'border-accent bg-accent-soft text-accent'
              : 'border-border bg-surface text-muted hover:text-ink'
          }`}
        >
          <EyeOff className="h-3.5 w-3.5" />
          Ocultar agotados
        </button>
      </div>

      {/* Buscador rápido */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar plato, ingrediente o trago..."
          className="h-12 w-full rounded-2xl border border-border bg-surface pl-11 pr-10 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Categorías */}
      <div className="no-scrollbar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {categories.map((cat) => {
          const active = menuFilters.categoria === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setMenuFilters((prev) => ({ ...prev, categoria: cat }))}
              className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-ink text-bg shadow-sm'
                  : 'border border-border bg-surface text-ink hover:bg-elevated'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      {/* Etiquetas / ingredientes */}
      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {ALL_TAGS.map((tag) => {
          const active = menuFilters.etiquetas.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold transition ${
                active
                  ? TAG_STYLE[tag]
                  : 'border-border bg-elevated/70 text-muted hover:text-ink'
              }`}
            >
              {active && <Sparkles className="h-3 w-3" />}
              {tag}
            </button>
          );
        })}
      </div>

      {/* Resultados */}
      {groupedSections.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="font-serif text-lg font-medium">
            No encontramos platos con esos filtros
          </p>
          <p className="mt-1 text-sm text-muted">
            Probá quitar alguna etiqueta o limpiar el buscador.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 h-11 rounded-2xl bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-hover"
          >
            Ver toda la carta
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map((group) => (
            <div key={group.categoria}>
              <h3 className="mb-3 font-serif text-xl font-semibold text-ink">
                {CATEGORY_LABELS[group.categoria]}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => onSelectItem(item)}
                    className={`group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-soft transition ${
                      item.disponible
                        ? 'hover:-translate-y-0.5 hover:border-accent/50'
                        : 'opacity-70 grayscale-[35%]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <SafeImage
                        mediaKey={item.imagenKey}
                        className="h-full w-full transition duration-500 group-hover:scale-105"
                      />
                      {!item.disponible && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                          <span className="rounded-full bg-surface/95 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-ink shadow">
                            Agotado por hoy
                          </span>
                        </div>
                      )}
                      {item.destacado && item.disponible && (
                        <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white shadow">
                          Favorito
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif text-lg font-semibold leading-snug text-ink">
                          {item.nombre}
                        </h4>
                        <span className="shrink-0 text-base font-bold text-ink">
                          {formatPrice(item.precio)}
                        </span>
                      </div>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                        {item.descripcion}
                      </p>

                      {item.etiquetas.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {item.etiquetas.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TAG_STYLE[tag]}`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                        <span className="text-[11px] font-medium text-muted">
                          {item.disponible
                            ? 'Ver maridaje y detalle'
                            : 'Sin stock momentáneo'}
                        </span>
                        <button
                          type="button"
                          disabled={!item.disponible}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickAdd(item);
                          }}
                          className={`inline-flex h-10 items-center gap-1 rounded-2xl px-3.5 text-xs font-semibold transition ${
                            item.disponible
                              ? 'bg-ink text-bg hover:bg-accent hover:text-white active:scale-95'
                              : 'cursor-not-allowed bg-elevated text-muted'
                          }`}
                        >
                          <Plus className="h-4 w-4" />
                          Agregar
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
