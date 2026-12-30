'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useRestaurant } from '@/context/RestaurantContext';
import {
  CATEGORY_LABELS,
  getMenuGroup,
  GROUP_CATEGORIES,
  GROUP_LABELS,
  MENU_GROUPS,
  MENU_SUBCATEGORIES,
} from '@/data/menu';
import { SafeImage } from '@/components/ui/SafeImage';
import type {
  DietaryTag,
  MediaKey,
  MenuCategory,
  MenuGroup,
  MenuItem,
  MenuZona,
} from '@/types/restaurant';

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
  desayunos: 'tostonPalta',
  meriendas: 'meriendaCompartir',
};

interface EditDraft {
  nombre: string;
  descripcion: string;
  precio: string;
  grupo: MenuGroup;
  categoria: MenuCategory;
  subcategoria: string;
  zonas: MenuZona[];
  etiquetas: DietaryTag[];
}

export function MenuExpressTab() {
  const {
    config,
    menu,
    addMenuItem,
    updateMenuItem,
    toggleMenuItemDisponible,
    updateMenuItemPrice,
    deleteMenuItem,
    updateDemoraEstimada,
  } = useRestaurant();

  // Nivel 1: Macro-categoría (Platos | Bebidas | Postres | Desayunos | Meriendas)
  // Nivel 2: Tipo (para Platos: Entradas, Principales, Picadas, Guarniciones; para el resto: subcategoría directa)
  // Nivel 3 (solo Platos): Subcategoría
  const [activeGroup, setActiveGroup] = useState<MenuGroup | 'todos'>('todos');
  const [activeCategory, setActiveCategory] = useState<MenuCategory | 'todas'>('todas');
  const [activeSubcategory, setActiveSubcategory] = useState<string>('todas');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'activos' | 'pausados'>('todos');
  const [search, setSearch] = useState('');

  // Formulario alta rápida
  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [formGroup, setFormGroup] = useState<MenuGroup>('platos');
  const [categoria, setCategoria] = useState<MenuCategory>('principales');
  const [subcategoria, setSubcategoria] = useState('');
  const [zonas, setZonas] = useState<MenuZona[]>(['salon', 'delivery']);
  const [etiquetas, setEtiquetas] = useState<DietaryTag[]>([]);

  // Edición rápida de precio
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  // Editor completo inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

  // Confirmación eliminar 2 pasos
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const getSubcategoryOptions = (cat: MenuCategory): string[] => {
    const set = new Set<string>(MENU_SUBCATEGORIES[cat] ?? []);
    for (const item of menu) {
      if (item.categoria === cat && item.subcategoria?.trim()) {
        set.add(item.subcategoria.trim());
      }
    }
    return Array.from(set);
  };

  const groupCounts = useMemo(() => {
    const map: Record<string, number> = { todos: menu.length };
    for (const g of MENU_GROUPS) {
      map[g] = menu.filter((m) => getMenuGroup(m.categoria) === g).length;
    }
    return map;
  }, [menu]);

  const dishCategoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      todas: menu.filter((m) => getMenuGroup(m.categoria) === 'platos').length,
    };
    for (const cat of GROUP_CATEGORIES.platos) {
      map[cat] = menu.filter((m) => m.categoria === cat).length;
    }
    return map;
  }, [menu]);

  // Para grupos directos (bebidas, postres, desayunos, meriendas) o tipo seleccionado dentro de Platos
  const directSubCategoryKey: MenuCategory | null =
    activeGroup === 'todos'
      ? null
      : activeGroup === 'platos'
      ? activeCategory !== 'todas'
        ? activeCategory
        : null
      : GROUP_CATEGORIES[activeGroup][0];

  const activeSubcategoryOptions = useMemo(() => {
    if (!directSubCategoryKey) return [];
    return getSubcategoryOptions(directSubCategoryKey);
  }, [directSubCategoryKey, menu]);

  const subcategoryCounts = useMemo(() => {
    if (!directSubCategoryKey) return {};
    const inCat = menu.filter((m) => m.categoria === directSubCategoryKey);
    const map: Record<string, number> = { todas: inCat.length };
    for (const sub of activeSubcategoryOptions) {
      map[sub] = inCat.filter(
        (m) => (m.subcategoria?.trim() || 'General') === sub
      ).length;
    }
    const sinSub = inCat.filter((m) => !m.subcategoria?.trim()).length;
    if (sinSub > 0) map.General = sinSub;
    return map;
  }, [directSubCategoryKey, activeSubcategoryOptions, menu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      const grp = getMenuGroup(item.categoria);
      if (activeGroup !== 'todos' && grp !== activeGroup) return false;
      if (
        activeGroup === 'platos' &&
        activeCategory !== 'todas' &&
        item.categoria !== activeCategory
      ) {
        return false;
      }
      if (directSubCategoryKey && activeSubcategory !== 'todas') {
        const sub = item.subcategoria?.trim() || 'General';
        if (sub !== activeSubcategory) return false;
      }
      if (statusFilter === 'activos' && !item.disponible) return false;
      if (statusFilter === 'pausados' && item.disponible) return false;
      if (q) {
        const hay = `${item.nombre} ${item.descripcion} ${item.subcategoria ?? ''} ${CATEGORY_LABELS[item.categoria]} ${GROUP_LABELS[grp]} ${item.etiquetas.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    menu,
    activeGroup,
    activeCategory,
    directSubCategoryKey,
    activeSubcategory,
    statusFilter,
    search,
  ]);

  // Lista agrupada por Macro-Categoría → Tipo / Subcategoría
  const groupedSections = useMemo(() => {
    const groupsToRender =
      activeGroup === 'todos' ? MENU_GROUPS : [activeGroup];

    return groupsToRender
      .map((grp) => {
        const inGroup = filteredMenu.filter(
          (m) => getMenuGroup(m.categoria) === grp
        );
        if (inGroup.length === 0) return null;

        const subGroups: {
          key: string;
          label: string;
          items: MenuItem[];
          activeItems: number;
        }[] = [];

        const cats = GROUP_CATEGORIES[grp];
        for (const cat of cats) {
          const inCat = inGroup.filter((m) => m.categoria === cat);
          if (inCat.length === 0) continue;

          const orderedSubs = getSubcategoryOptions(cat);
          const presentSubs = Array.from(
            new Set(inCat.map((m) => m.subcategoria?.trim() || 'General'))
          );
          presentSubs.sort((a, b) => {
            const ia = orderedSubs.indexOf(a);
            const ib = orderedSubs.indexOf(b);
            if (ia !== -1 && ib !== -1) return ia - ib;
            if (ia !== -1) return -1;
            if (ib !== -1) return 1;
            if (a === 'General') return 1;
            if (b === 'General') return -1;
            return a.localeCompare(b, 'es');
          });

          for (const sub of presentSubs) {
            const items = inCat.filter(
              (m) => (m.subcategoria?.trim() || 'General') === sub
            );
            subGroups.push({
              key: `${cat}-${sub}`,
              label:
                grp === 'platos' ? `${CATEGORY_LABELS[cat]} · ${sub}` : sub,
              items,
              activeItems: items.filter((m) => m.disponible).length,
            });
          }
        }

        return {
          grupo: grp,
          totalItems: inGroup.length,
          activeItems: inGroup.filter((m) => m.disponible).length,
          subGroups,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);
  }, [activeGroup, filteredMenu, menu]);

  const handleSelectGroup = (grp: MenuGroup | 'todos') => {
    setActiveGroup(grp);
    setActiveCategory('todas');
    setActiveSubcategory('todas');
  };

  const handleSelectDishCategory = (cat: MenuCategory | 'todas') => {
    setActiveCategory(cat);
    setActiveSubcategory('todas');
  };

  const openCreateForm = () => {
    if (showForm) {
      setShowForm(false);
      return;
    }
    const targetGroup: MenuGroup =
      activeGroup === 'todos' ? 'platos' : activeGroup;
    const targetCat: MenuCategory =
      targetGroup === 'platos'
        ? activeCategory !== 'todas'
          ? activeCategory
          : 'principales'
        : GROUP_CATEGORIES[targetGroup][0];
    const defaultSub =
      activeSubcategory !== 'todas' && activeSubcategory !== 'General'
        ? activeSubcategory
        : MENU_SUBCATEGORIES[targetCat][0] ?? '';

    setFormGroup(targetGroup);
    setCategoria(targetCat);
    setSubcategoria(defaultSub);
    setZonas(
      targetGroup === 'bebidas' || targetGroup === 'meriendas'
        ? ['salon', 'barra', 'delivery']
        : ['salon', 'delivery']
    );
    setShowForm(true);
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
      subcategoria: subcategoria.trim() || undefined,
      zonas,
      etiquetas,
      imagenKey: DEFAULT_MEDIA_BY_CAT[categoria],
      disponible: true,
    });
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setSubcategoria('');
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

  const startEdit = (item: MenuItem) => {
    if (editingId === item.id) {
      setEditingId(null);
      setEditDraft(null);
      return;
    }
    setEditingId(item.id);
    setConfirmDeleteId(null);
    setEditDraft({
      nombre: item.nombre,
      descripcion: item.descripcion,
      precio: String(item.precio),
      grupo: getMenuGroup(item.categoria),
      categoria: item.categoria,
      subcategoria: item.subcategoria ?? '',
      zonas: item.zonas?.length ? [...item.zonas] : ['salon', 'delivery'],
      etiquetas: [...item.etiquetas],
    });
  };

  const handleSaveEdit = (itemId: string) => {
    if (!editDraft) return;
    const numericPrice = Number(editDraft.precio);
    if (!editDraft.nombre.trim() || !Number.isFinite(numericPrice)) return;
    updateMenuItem(itemId, {
      nombre: editDraft.nombre,
      descripcion: editDraft.descripcion,
      precio: numericPrice,
      categoria: editDraft.categoria,
      subcategoria: editDraft.subcategoria,
      zonas: editDraft.zonas,
      etiquetas: editDraft.etiquetas,
    });
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setEditingId(null);
    setEditDraft(null);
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

      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold">
            Carta por secciones ({filteredMenu.length}/{menu.length})
          </h2>
          <p className="text-xs text-muted">
            Platos, Bebidas, Postres, Desayunos y Meriendas separados por encima de cada tipo.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" /> Cancelar
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              {activeGroup === 'todos'
                ? 'Agregar ítem'
                : `Agregar en ${GROUP_LABELS[activeGroup]}`}
            </>
          )}
        </button>
      </div>

      {/* Formulario alta con Categoría principal → Tipo / Subcategoría */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-up space-y-3 rounded-3xl border border-accent/40 bg-surface p-5 shadow-soft"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Nuevo ítem de carta
          </p>

          {/* Selector nivel 1: Macro-categoría */}
          <div className="flex flex-wrap gap-1.5">
            {MENU_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setFormGroup(g);
                  const nextCat = GROUP_CATEGORIES[g][0];
                  setCategoria(nextCat);
                  setSubcategoria(MENU_SUBCATEGORIES[nextCat][0] ?? '');
                }}
                className={`h-9 rounded-full border px-3.5 text-xs font-semibold transition ${
                  formGroup === g
                    ? 'border-ink bg-ink text-bg'
                    : 'border-border bg-elevated text-ink'
                }`}
              >
                {GROUP_LABELS[g]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre del producto"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {formGroup === 'platos' && (
              <label className="text-xs font-semibold text-muted">
                Tipo de plato
                <select
                  value={categoria}
                  onChange={(e) => {
                    const nextCat = e.target.value as MenuCategory;
                    setCategoria(nextCat);
                    setSubcategoria(MENU_SUBCATEGORIES[nextCat][0] ?? '');
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-xs font-semibold text-ink"
                >
                  {GROUP_CATEGORIES.platos.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label
              className={`text-xs font-semibold text-muted ${
                formGroup !== 'platos' ? 'sm:col-span-2' : ''
              }`}
            >
              {formGroup === 'platos'
                ? 'Subcategoría'
                : `Tipo de ${GROUP_LABELS[formGroup].toLowerCase()}`}{' '}
              (elegí o escribí)
              <input
                type="text"
                value={subcategoria}
                onChange={(e) => setSubcategoria(e.target.value)}
                placeholder={`Ej: ${MENU_SUBCATEGORIES[categoria][0] ?? 'General'}`}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-bg px-3 text-xs font-normal text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {getSubcategoryOptions(categoria).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubcategoria(sub)}
                className={`h-8 rounded-full border px-3 text-[11px] font-semibold transition ${
                  subcategoria.trim() === sub
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-elevated text-muted hover:text-ink'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase text-muted">
              Zonas:
            </span>
            {ZONAS.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() =>
                  setZonas((prev) =>
                    prev.includes(z.id)
                      ? prev.length > 1
                        ? prev.filter((x) => x !== z.id)
                        : prev
                      : [...prev, z.id]
                  )
                }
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
                onClick={() =>
                  setEtiquetas((prev) =>
                    prev.includes(tag)
                      ? prev.filter((t) => t !== tag)
                      : [...prev, tag]
                  )
                }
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
            Guardar en {GROUP_LABELS[formGroup]}
          </button>
        </form>
      )}

      {/* Navegación jerárquica: Nivel 1 (Macro) → Nivel 2 (Tipo) → Nivel 3 (Subcategoría en Platos) */}
      <div className="space-y-3 rounded-3xl border border-border bg-surface p-4 shadow-soft">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar en toda la carta..."
              className="h-10 w-full rounded-2xl border border-border bg-bg pl-10 pr-8 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex gap-1 rounded-2xl bg-elevated p-1">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'activos', label: 'Activos' },
                { id: 'pausados', label: 'Pausados' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`h-8 rounded-xl px-3 text-[11px] font-semibold transition ${
                  statusFilter === s.id
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nivel 1: Macro-categorías */}
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          <button
            type="button"
            onClick={() => handleSelectGroup('todos')}
            className={`h-11 shrink-0 rounded-2xl border px-4 text-xs font-bold transition ${
              activeGroup === 'todos'
                ? 'border-ink bg-ink text-bg shadow-sm'
                : 'border-border bg-elevated text-ink hover:bg-surface'
            }`}
          >
            Todo ({groupCounts.todos})
          </button>
          {MENU_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => handleSelectGroup(grp)}
              className={`h-11 shrink-0 rounded-2xl border px-4 text-xs font-bold transition ${
                activeGroup === grp
                  ? 'border-ink bg-ink text-bg shadow-sm'
                  : 'border-border bg-elevated text-ink hover:bg-surface'
              }`}
            >
              {GROUP_LABELS[grp]} ({groupCounts[grp] ?? 0})
            </button>
          ))}
        </div>

        {/* Nivel 2 (Platos): Tipos de plato */}
        {activeGroup === 'platos' && (
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto border-t border-border/60 px-1 pt-2.5">
            <button
              type="button"
              onClick={() => handleSelectDishCategory('todas')}
              className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                activeCategory === 'todas'
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-bg text-ink hover:bg-elevated'
              }`}
            >
              Todos ({dishCategoryCounts.todas})
            </button>
            {GROUP_CATEGORIES.platos.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectDishCategory(cat)}
                className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                  activeCategory === cat
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-bg text-ink hover:bg-elevated'
                }`}
              >
                {CATEGORY_LABELS[cat]} ({dishCategoryCounts[cat] ?? 0})
              </button>
            ))}
          </div>
        )}

        {/* Nivel 2 (Bebidas/Postres/Desayunos/Meriendas) o Nivel 3 (Platos → tipo elegido) */}
        {directSubCategoryKey && (
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto border-t border-border/60 px-1 pt-2.5">
            <button
              type="button"
              onClick={() => setActiveSubcategory('todas')}
              className={`h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${
                activeSubcategory === 'todas'
                  ? 'border-olive bg-olive text-white'
                  : 'border-border bg-bg text-muted hover:text-ink'
              }`}
            >
              Todos ({subcategoryCounts.todas ?? 0})
            </button>
            {activeSubcategoryOptions.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSubcategory(sub)}
                className={`h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${
                  activeSubcategory === sub
                    ? 'border-olive bg-olive text-white'
                    : 'border-border bg-bg text-muted hover:text-ink'
                }`}
              >
                {sub} ({subcategoryCounts[sub] ?? 0})
              </button>
            ))}
            {(subcategoryCounts.General ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => setActiveSubcategory('General')}
                className={`h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${
                  activeSubcategory === 'General'
                    ? 'border-olive bg-olive text-white'
                    : 'border-border bg-bg text-muted hover:text-ink'
                }`}
              >
                General ({subcategoryCounts.General})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lista agrupada por Macro-Categoría → Tipo / Subcategoría */}
      {groupedSections.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          No hay ítems con estos filtros.
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map((section) => (
            <section key={section.grupo} className="space-y-4">
              <div className="flex items-baseline justify-between border-b-2 border-border pb-1.5">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  {GROUP_LABELS[section.grupo]}
                </h3>
                <span className="text-xs font-medium text-muted">
                  {section.activeItems} activos / {section.totalItems}
                </span>
              </div>

              {section.subGroups.map((group) => (
                <div key={`${section.grupo}-${group.key}`} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      {group.label}
                    </span>
                    <span className="text-[11px] text-muted">
                      {group.activeItems}/{group.items.length}
                    </span>
                  </div>

                  {group.items.map((item) => {
                    const draftPrice = priceDrafts[item.id] ?? String(item.precio);
                    const dirty = draftPrice !== String(item.precio);
                    const isEditing = editingId === item.id && editDraft !== null;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border border-border bg-surface p-3 shadow-sm transition ${
                          !item.disponible ? 'opacity-75' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                            <SafeImage
                              mediaKey={item.imagenKey}
                              className="h-full w-full"
                            />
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

                          {/* Precio rápido */}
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

                          {/* Switch grande ON/OFF */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.disponible}
                            onClick={() => toggleMenuItemDisponible(item.id)}
                            className={`relative h-9 w-16 shrink-0 rounded-full transition ${
                              item.disponible
                                ? 'bg-olive'
                                : 'bg-elevated ring-1 ring-border'
                            }`}
                          >
                            <span
                              className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition ${
                                item.disponible ? 'left-8' : 'left-1'
                              }`}
                            />
                          </button>

                          {/* Botón Editar */}
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Editar ${item.nombre}`}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                              isEditing
                                ? 'border-accent bg-accent-soft text-accent'
                                : 'border-border bg-bg text-ink hover:border-accent'
                            }`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          {/* Eliminar 2 pasos */}
                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1 rounded-xl bg-red-500/10 px-2 py-1 text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteMenuItem(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="h-8 rounded-lg bg-red-600 px-2.5 font-semibold text-white"
                              >
                                Quitar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 rounded-lg bg-surface px-2 font-semibold text-ink"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Eliminar ${item.nombre}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-bg text-muted transition hover:border-red-500/40 hover:text-red-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {/* Editor completo inline */}
                        {isEditing && editDraft && (
                          <div className="animate-fade-up mt-3 space-y-3 border-t border-border/70 pt-3">
                            {/* Macro-categoría */}
                            <div className="flex flex-wrap gap-1.5">
                              {MENU_GROUPS.map((g) => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => {
                                    const nextCat = GROUP_CATEGORIES[g][0];
                                    setEditDraft({
                                      ...editDraft,
                                      grupo: g,
                                      categoria: nextCat,
                                      subcategoria:
                                        MENU_SUBCATEGORIES[nextCat][0] ?? '',
                                    });
                                  }}
                                  className={`h-8 rounded-full border px-3 text-[11px] font-semibold ${
                                    editDraft.grupo === g
                                      ? 'border-ink bg-ink text-bg'
                                      : 'border-border bg-elevated text-ink'
                                  }`}
                                >
                                  {GROUP_LABELS[g]}
                                </button>
                              ))}
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              <input
                                type="text"
                                value={editDraft.nombre}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    nombre: e.target.value,
                                  })
                                }
                                placeholder="Nombre"
                                className="h-10 rounded-xl border border-border bg-bg px-3 text-sm sm:col-span-2"
                              />
                              <input
                                type="number"
                                min={0}
                                value={editDraft.precio}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    precio: e.target.value,
                                  })
                                }
                                placeholder="Precio"
                                className="h-10 rounded-xl border border-border bg-bg px-3 text-sm"
                              />
                            </div>

                            <input
                              type="text"
                              value={editDraft.descripcion}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  descripcion: e.target.value,
                                })
                              }
                              placeholder="Descripción"
                              className="h-10 w-full rounded-xl border border-border bg-bg px-3 text-xs"
                            />

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {editDraft.grupo === 'platos' && (
                                <label className="text-[11px] font-semibold text-muted">
                                  Tipo de plato
                                  <select
                                    value={editDraft.categoria}
                                    onChange={(e) => {
                                      const nextCat = e.target
                                        .value as MenuCategory;
                                      setEditDraft({
                                        ...editDraft,
                                        categoria: nextCat,
                                        subcategoria:
                                          MENU_SUBCATEGORIES[nextCat][0] ?? '',
                                      });
                                    }}
                                    className="mt-1 h-9 w-full rounded-xl border border-border bg-bg px-2.5 text-xs font-semibold text-ink"
                                  >
                                    {GROUP_CATEGORIES.platos.map((c) => (
                                      <option key={c} value={c}>
                                        {CATEGORY_LABELS[c]}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}

                              <label
                                className={`text-[11px] font-semibold text-muted ${
                                  editDraft.grupo !== 'platos'
                                    ? 'sm:col-span-2'
                                    : ''
                                }`}
                              >
                                {editDraft.grupo === 'platos'
                                  ? 'Subcategoría'
                                  : `Tipo de ${GROUP_LABELS[editDraft.grupo].toLowerCase()}`}
                                <input
                                  type="text"
                                  value={editDraft.subcategoria}
                                  onChange={(e) =>
                                    setEditDraft({
                                      ...editDraft,
                                      subcategoria: e.target.value,
                                    })
                                  }
                                  placeholder="Subcategoría"
                                  className="mt-1 h-9 w-full rounded-xl border border-border bg-bg px-2.5 text-xs font-normal text-ink"
                                />
                              </label>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {getSubcategoryOptions(editDraft.categoria).map(
                                (sub) => (
                                  <button
                                    key={sub}
                                    type="button"
                                    onClick={() =>
                                      setEditDraft({
                                        ...editDraft,
                                        subcategoria: sub,
                                      })
                                    }
                                    className={`h-7 rounded-full border px-2.5 text-[10px] font-semibold ${
                                      editDraft.subcategoria.trim() === sub
                                        ? 'border-accent bg-accent-soft text-accent'
                                        : 'border-border bg-elevated text-muted'
                                    }`}
                                  >
                                    {sub}
                                  </button>
                                )
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase text-muted">
                                Zonas:
                              </span>
                              {ZONAS.map((z) => {
                                const active = editDraft.zonas.includes(z.id);
                                return (
                                  <button
                                    key={z.id}
                                    type="button"
                                    onClick={() =>
                                      setEditDraft({
                                        ...editDraft,
                                        zonas: active
                                          ? editDraft.zonas.length > 1
                                            ? editDraft.zonas.filter(
                                                (x) => x !== z.id
                                              )
                                            : editDraft.zonas
                                          : [...editDraft.zonas, z.id],
                                      })
                                    }
                                    className={`h-8 rounded-lg border px-2.5 text-[11px] font-semibold ${
                                      active
                                        ? 'border-accent bg-accent-soft text-accent'
                                        : 'border-border bg-elevated text-muted'
                                    }`}
                                  >
                                    {z.label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {TAGS.map((tag) => {
                                const active = editDraft.etiquetas.includes(tag);
                                return (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() =>
                                      setEditDraft({
                                        ...editDraft,
                                        etiquetas: active
                                          ? editDraft.etiquetas.filter(
                                              (t) => t !== tag
                                            )
                                          : [...editDraft.etiquetas, tag],
                                      })
                                    }
                                    className={`h-8 rounded-lg border px-2.5 text-[11px] font-semibold ${
                                      active
                                        ? 'border-olive bg-olive text-white'
                                        : 'border-border bg-elevated text-ink'
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(item.id)}
                                className="h-9 flex-1 rounded-xl bg-olive text-xs font-semibold text-white"
                              >
                                Guardar cambios
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditDraft(null);
                                }}
                                className="h-9 rounded-xl border border-border bg-elevated px-4 text-xs font-semibold text-ink"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
