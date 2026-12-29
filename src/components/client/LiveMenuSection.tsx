'use client';

import React, { useMemo, useState } from 'react';
import { EyeOff, Search, Sparkles, X } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type {
  DietaryTag,
  MenuCategory,
  MenuItem,
  MenuZona,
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
  'Sin TACC':
    'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  'Sin alcohol':
    'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
  'Para compartir': 'bg-accent-soft text-accent border-accent/25',
};

interface LiveMenuSectionProps {
  /** Filtra el menú unificado según la vista actual (salon | barra | delivery) */
  zoneFilter?: MenuZona;
  /** En Barra ordena Bebidas y Picadas arriba de todo */
  prioritizeBarra?: boolean;
  heading?: string;
  onSelectItem: (item: MenuItem) => void;
}

export function LiveMenuSection({
  zoneFilter,
  prioritizeBarra = false,
  heading,
  onSelectItem,
}: LiveMenuSectionProps) {
  const { menu, menuFilters, setMenuFilters } = useRestaurant();
  const [search, setSearch] = useState('');

  // Menú base filtrado por zona (un solo catálogo, distintas vistas)
  const zoneMenu = useMemo(() => {
    if (!zoneFilter) return menu;
    return menu.filter(
      (item) => !item.zonas || item.zonas.includes(zoneFilter)
    );
  }, [menu, zoneFilter]);

  // Orden de categorías + oculta categorías vacías en esa zona
  const categories: (MenuCategory | 'todas')[] = useMemo(() => {
    const order: MenuCategory[] = prioritizeBarra
      ? [
          'bebidas',
          'picadas',
          'entradas',
          'guarniciones',
          'postres',
          'principales',
        ]
      : [
          'entradas',
          'principales',
          'picadas',
          'guarniciones',
          'bebidas',
          'postres',
        ];
    const nonEmpty = order.filter((cat) =>
      zoneMenu.some((item) => item.categoria === cat)
    );
    return ['todas', ...nonEmpty];
  }, [prioritizeBarra, zoneMenu]);

  // Si la categoría guardada no existe en esta zona, mostrar "todas"
  const activeCategory: MenuCategory | 'todas' = categories.includes(
    menuFilters.categoria
  )
    ? menuFilters.categoria
    : 'todas';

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
    return zoneMenu.filter((item) => {
      if (menuFilters.ocultarAgotados && !item.disponible) return false;
      if (activeCategory !== 'todas' && item.categoria !== activeCategory) {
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
  }, [zoneMenu, menuFilters.ocultarAgotados, menuFilters.etiquetas, activeCategory, search]);

  const groupedSections = useMemo(() => {
    const catOrder = categories.filter((c): c is MenuCategory => c !== 'todas');
    if (activeCategory !== 'todas') {
      return [{ categoria: activeCategory, items: filteredItems }].filter(
        (g) => g.items.length > 0
      );
    }
    return catOrder
      .map((cat) => ({
        categoria: cat,
        items: filteredItems.filter((item) => item.categoria === cat),
      }))
      .filter((g) => g.items.length > 0);
  }, [categories, filteredItems, activeCategory]);

  const clearFilters = () => {
    setSearch('');
    setMenuFilters({
      categoria: 'todas',
      etiquetas: [],
      ocultarAgotados: false,
    });
  };

  return (
    <section id="menu-vivo" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            {heading ??
              (prioritizeBarra ? 'Bebidas y picadas' : 'La carta')}
          </h2>
          <p className="text-xs text-muted">
            Tocá cualquier plato para ver detalle, maridaje y sumar al pedido.
          </p>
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
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() =>
                setMenuFilters((prev) => ({ ...prev, categoria: cat }))
              }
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

      {/* Etiquetas / restricciones */}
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

      {/* Tarjetas minimalistas: SOLO foto, nombre y precio */}
      {groupedSections.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="font-serif text-lg font-medium">
            No encontramos ítems con esos filtros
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
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className={`group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface text-left shadow-soft transition active:scale-[0.98] ${
                      item.disponible
                        ? 'hover:border-accent/50'
                        : 'opacity-65 grayscale-[35%]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <SafeImage
                        mediaKey={item.imagenKey}
                        className="h-full w-full transition duration-300 group-hover:scale-105"
                      />
                      {!item.disponible && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                          <span className="rounded-full bg-surface/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink">
                            Agotado
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-1.5 p-3 sm:p-4">
                      <h4 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-ink sm:text-base">
                        {item.nombre}
                      </h4>
                      <span className="text-sm font-bold text-accent sm:text-base">
                        {formatPrice(item.precio)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
