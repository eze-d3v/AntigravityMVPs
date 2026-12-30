'use client';

import React, { useMemo, useState } from 'react';
import { EyeOff, Search, Sparkles, X } from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import {
  CATEGORY_LABELS,
  getMenuGroup,
  GROUP_CATEGORIES,
  GROUP_LABELS,
} from '@/data/menu';
import { formatPrice } from '@/lib/format';
import { SafeImage } from '@/components/ui/SafeImage';
import type {
  DietaryTag,
  MenuCategory,
  MenuGroup,
  MenuItem,
  MenuZona,
} from '@/types/restaurant';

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
  /** En Barra ordena Bebidas primero */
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
  const [activeSubcategory, setActiveSubcategory] = useState<string>('todas');

  // Menú base filtrado por zona (un solo catálogo, distintas vistas)
  const zoneMenu = useMemo(() => {
    if (!zoneFilter) return menu;
    return menu.filter(
      (item) => !item.zonas || item.zonas.includes(zoneFilter)
    );
  }, [menu, zoneFilter]);

  // Nivel 1: Macro-categorías con ítems disponibles en esta zona
  const groups: (MenuGroup | 'todos')[] = useMemo(() => {
    const order: MenuGroup[] = prioritizeBarra
      ? ['bebidas', 'platos', 'meriendas', 'postres', 'desayunos']
      : ['platos', 'bebidas', 'postres', 'desayunos', 'meriendas'];
    const nonEmpty = order.filter((grp) =>
      zoneMenu.some((item) => getMenuGroup(item.categoria) === grp)
    );
    return ['todos', ...nonEmpty];
  }, [prioritizeBarra, zoneMenu]);

  const activeGroup: MenuGroup | 'todos' =
    menuFilters.grupo && groups.includes(menuFilters.grupo)
      ? menuFilters.grupo
      : 'todos';

  // Nivel 2 para "Platos": tipos (entradas, principales, picadas, guarniciones)
  const dishCategories: (MenuCategory | 'todas')[] = useMemo(() => {
    if (activeGroup !== 'platos') return [];
    const nonEmpty = GROUP_CATEGORIES.platos.filter((cat) =>
      zoneMenu.some((item) => item.categoria === cat)
    );
    return nonEmpty.length > 1 ? ['todas', ...nonEmpty] : nonEmpty;
  }, [activeGroup, zoneMenu]);

  const activeCategory: MenuCategory | 'todas' =
    activeGroup === 'platos' && dishCategories.includes(menuFilters.categoria)
      ? menuFilters.categoria
      : 'todas';

  // Nivel 2 para Bebidas / Postres / Desayunos / Meriendas: subcategorías
  const directSubcategories = useMemo(() => {
    if (activeGroup === 'todos' || activeGroup === 'platos') return [];
    const cat = GROUP_CATEGORIES[activeGroup][0];
    const subs = Array.from(
      new Set(
        zoneMenu
          .filter((m) => m.categoria === cat && m.subcategoria?.trim())
          .map((m) => m.subcategoria!.trim())
      )
    );
    return subs.length > 1 ? subs : [];
  }, [activeGroup, zoneMenu]);

  const toggleTag = (tag: DietaryTag) => {
    setMenuFilters((prev) => ({
      ...prev,
      etiquetas: prev.etiquetas.includes(tag)
        ? prev.etiquetas.filter((t) => t !== tag)
        : [...prev.etiquetas, tag],
    }));
  };

  const handleSelectGroup = (grp: MenuGroup | 'todos') => {
    setActiveSubcategory('todas');
    setMenuFilters((prev) => ({
      ...prev,
      grupo: grp,
      categoria: 'todas',
    }));
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return zoneMenu.filter((item) => {
      if (menuFilters.ocultarAgotados && !item.disponible) return false;
      const grp = getMenuGroup(item.categoria);
      if (activeGroup !== 'todos' && grp !== activeGroup) return false;
      if (
        activeGroup === 'platos' &&
        activeCategory !== 'todas' &&
        item.categoria !== activeCategory
      ) {
        return false;
      }
      if (
        directSubcategories.length > 0 &&
        activeSubcategory !== 'todas' &&
        item.subcategoria?.trim() !== activeSubcategory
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
        const hay = `${item.nombre} ${item.descripcion} ${item.subcategoria ?? ''} ${item.etiquetas.join(' ')} ${item.categoria} ${GROUP_LABELS[grp]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    zoneMenu,
    menuFilters.ocultarAgotados,
    menuFilters.etiquetas,
    activeGroup,
    activeCategory,
    directSubcategories.length,
    activeSubcategory,
    search,
  ]);

  // Secciones agrupadas por Macro-Categoría
  const groupedSections = useMemo(() => {
    const grpOrder = groups.filter((g): g is MenuGroup => g !== 'todos');
    const renderGroups = activeGroup === 'todos' ? grpOrder : [activeGroup];
    return renderGroups
      .map((grp) => ({
        grupo: grp,
        items: filteredItems.filter((item) => getMenuGroup(item.categoria) === grp),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, activeGroup, filteredItems]);

  const clearFilters = () => {
    setSearch('');
    setActiveSubcategory('todas');
    setMenuFilters({
      grupo: 'todos',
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
            {heading ?? (prioritizeBarra ? 'Bebidas y picadas' : 'La carta')}
          </h2>
          <p className="text-xs text-muted">
            Tocá cualquier ítem para ver detalle, maridaje y sumar al pedido.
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
          placeholder="Buscar plato, trago, postre o desayuno..."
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

      {/* Nivel 1: Macro-categorías (Platos / Bebidas / Postres / Desayunos / Meriendas) */}
      <div className="no-scrollbar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {groups.map((grp) => {
          const active = activeGroup === grp;
          return (
            <button
              key={grp}
              type="button"
              onClick={() => handleSelectGroup(grp)}
              className={`h-11 shrink-0 rounded-2xl px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-ink text-bg shadow-sm'
                  : 'border border-border bg-surface text-ink hover:bg-elevated'
              }`}
            >
              {grp === 'todos' ? 'Todo' : GROUP_LABELS[grp]}
            </button>
          );
        })}
      </div>

      {/* Nivel 2 (Platos): Tipos de plato */}
      {dishCategories.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {dishCategories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  setMenuFilters((prev) => ({ ...prev, categoria: cat }))
                }
                className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-surface text-ink hover:bg-elevated'
                }`}
              >
                {cat === 'todas' ? 'Todos los platos' : CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>
      )}

      {/* Nivel 2 (Bebidas / Postres / Desayunos / Meriendas): Tipos */}
      {directSubcategories.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setActiveSubcategory('todas')}
            className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
              activeSubcategory === 'todas'
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-surface text-ink hover:bg-elevated'
            }`}
          >
            Todos
          </button>
          {directSubcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setActiveSubcategory(sub)}
              className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                activeSubcategory === sub
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-surface text-ink hover:bg-elevated'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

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
            <div key={group.grupo}>
              <h3 className="mb-3 font-serif text-xl font-semibold text-ink">
                {GROUP_LABELS[group.grupo]}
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
