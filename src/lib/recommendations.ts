import type { DietaryTag, MenuItem, RestaurantConfig } from '@/types/restaurant';

export interface CrossSellItem {
  item: MenuItem;
  etiquetaRelacion: string;
}

/**
 * Recomendaciones contextuales al abrir el detalle de un plato o bebida.
 * Respeta siempre `disponible === true`.
 */
export function getCrossSellRecommendations(
  current: MenuItem,
  menu: MenuItem[]
): CrossSellItem[] {
  const available = menu.filter((m) => m.disponible && m.id !== current.id);
  const byId = new Map(available.map((m) => [m.id, m]));
  const result: CrossSellItem[] = [];
  const used = new Set<string>();

  const pushIfValid = (item: MenuItem | undefined, label: string) => {
    if (!item || used.has(item.id)) return;
    used.add(item.id);
    result.push({ item, etiquetaRelacion: label });
  };

  const roleLabel = (target: MenuItem): string => {
    if (current.categoria === 'principales') {
      if (target.categoria === 'entradas') return 'Entrada sugerida';
      if (target.categoria === 'guarniciones') return 'Guarnición ideal';
      if (target.categoria === 'bebidas') return 'Maridaje';
      if (target.categoria === 'picadas') return 'Para arrancar';
    }
    if (current.categoria === 'bebidas') {
      if (target.categoria === 'picadas') return 'Picada ideal';
      if (target.categoria === 'entradas') return 'Snack / entrada';
    }
    if (target.categoria === 'bebidas') return 'Para acompañar';
    return 'También va muy bien';
  };

  // 1. Priorizar maridajeIds explícitos
  if (current.maridajeIds) {
    for (const id of current.maridajeIds) {
      pushIfValid(byId.get(id), roleLabel(byId.get(id)!));
    }
  }

  // 2. Completar según categoría
  if (current.categoria === 'principales') {
    if (!result.some((r) => r.item.categoria === 'entradas')) {
      pushIfValid(
        available.find((m) => m.categoria === 'entradas'),
        'Entrada sugerida'
      );
    }
    if (!result.some((r) => r.item.categoria === 'guarniciones')) {
      pushIfValid(
        available.find((m) => m.categoria === 'guarniciones'),
        'Guarnición ideal'
      );
    }
    if (!result.some((r) => r.item.categoria === 'bebidas')) {
      pushIfValid(
        available.find((m) => m.categoria === 'bebidas'),
        'Maridaje'
      );
    }
    return result.slice(0, 4);
  }

  if (current.categoria === 'bebidas') {
    for (const candidate of available) {
      if (result.length >= 3) break;
      if (candidate.categoria === 'picadas' || candidate.categoria === 'entradas') {
        pushIfValid(candidate, candidate.categoria === 'picadas' ? 'Picada ideal' : 'Snack / entrada');
      }
    }
    return result.slice(0, 3);
  }

  // Para desayunos y meriendas: sugerir acompañamientos sin alcohol o de la misma franja
  if (current.categoria === 'desayunos' || current.categoria === 'meriendas') {
    for (const candidate of available) {
      if (result.length >= 3) break;
      if (
        candidate.categoria === current.categoria ||
        (candidate.categoria === 'bebidas' &&
          candidate.etiquetas.includes('Sin alcohol'))
      ) {
        pushIfValid(
          candidate,
          candidate.categoria === 'bebidas'
            ? 'Para acompañar'
            : 'También va bien'
        );
      }
    }
    return result.slice(0, 3);
  }

  // Para entradas, picadas, guarniciones o postres
  for (const candidate of available) {
    if (result.length >= 3) break;
    if (current.categoria === 'postres' && candidate.categoria === 'bebidas') {
      pushIfValid(candidate, 'Para brindar');
    } else if (candidate.categoria === 'bebidas' || candidate.destacado) {
      pushIfValid(candidate, roleLabel(candidate));
    }
  }

  return result.slice(0, 3);
}

// ---------------------------------------------------------------------------
// ASISTENTE "DECIDÍ POR MÍ"
// ---------------------------------------------------------------------------

export interface DecideForMeInput {
  personas: number;
  presupuestoTotal: number;
  restricciones: DietaryTag[];
  incluirBebidas: boolean;
  incluirPostre: boolean;
}

export interface DecideForMeLine {
  item: MenuItem;
  cantidad: number;
  rol: string;
}

export interface DecideForMeProposal {
  lines: DecideForMeLine[];
  total: number;
  perPerson: number;
  withinBudget: boolean;
  nota: string;
}

function matchesRestrictions(item: MenuItem, restrictions: DietaryTag[]): boolean {
  if (restrictions.length === 0) return true;
  return restrictions.every((tag) => item.etiquetas.includes(tag));
}

export function buildDecideForMeProposal(
  input: DecideForMeInput,
  menu: MenuItem[]
): DecideForMeProposal {
  const safePersonas = Math.max(1, Math.min(12, input.personas));
  const available = menu.filter((m) => m.disponible);

  // Filtro flexible: si la intersección estricta deja vacío, relaja categoría sin romper
  const foodRestrictions = input.restricciones.filter(
    (t) => t !== 'Sin alcohol' && t !== 'Para compartir'
  );
  const noAlcohol = input.restricciones.includes('Sin alcohol');

  const eligibleFood = available.filter(
    (m) =>
      m.categoria !== 'bebidas' &&
      m.categoria !== 'desayunos' &&
      m.categoria !== 'meriendas' &&
      matchesRestrictions(m, foodRestrictions)
  );
  const fallbackFood = available.filter(
    (m) =>
      m.categoria !== 'bebidas' &&
      m.categoria !== 'desayunos' &&
      m.categoria !== 'meriendas'
  );
  const foodPool = eligibleFood.length >= 2 ? eligibleFood : fallbackFood;

  const eligibleDrinks = available.filter(
    (m) =>
      m.categoria === 'bebidas' &&
      (!noAlcohol || m.etiquetas.includes('Sin alcohol'))
  );
  const drinkPool =
    eligibleDrinks.length > 0
      ? eligibleDrinks
      : available.filter((m) => m.categoria === 'bebidas');

  const lines: DecideForMeLine[] = [];
  let running = 0;

  const addLine = (item: MenuItem | undefined, cantidad: number, rol: string) => {
    if (!item || cantidad <= 0) return;
    lines.push({ item, cantidad, rol });
    running += item.precio * cantidad;
  };

  const sortByPriceAsc = (arr: MenuItem[]) =>
    [...arr].sort((a, b) => a.precio - b.precio);

  const mains = sortByPriceAsc(foodPool.filter((m) => m.categoria === 'principales'));
  const starters = sortByPriceAsc(
    foodPool.filter((m) => m.categoria === 'entradas' || m.categoria === 'picadas')
  );
  const desserts = sortByPriceAsc(foodPool.filter((m) => m.categoria === 'postres'));
  const drinks = sortByPriceAsc(drinkPool);

  // Presupuesto objetivo por persona para elegir gama
  const perPersonBudget = input.presupuestoTotal / safePersonas;

  // 1. Entrada / Picada para compartir
  if (starters.length > 0 && perPersonBudget >= 14000) {
    const starter =
      perPersonBudget >= 28000 ? starters[starters.length - 1] : starters[0];
    const starterQty = Math.max(1, Math.ceil(safePersonas / 3));
    if (running + starter.precio * starterQty <= input.presupuestoTotal * 0.92) {
      addLine(starter, starterQty, 'Para compartir');
    }
  }

  // 2. Platos principales (1 por persona o combinando)
  if (mains.length > 0) {
    const budgetLeft = input.presupuestoTotal - running;
    const targetPerMain =
      (budgetLeft * (input.incluirBebidas ? 0.65 : 0.85)) / safePersonas;
    const chosenMain =
      mains.find((m) => m.precio <= targetPerMain) ?? mains[0];
    addLine(chosenMain, safePersonas, 'Principal');
  }

  // 3. Bebidas
  if (input.incluirBebidas && drinks.length > 0) {
    const remaining = input.presupuestoTotal - running;
    const chosenDrink =
      drinks
        .slice()
        .reverse()
        .find((d) => d.precio * safePersonas <= remaining) ?? drinks[0];
    if (running + chosenDrink.precio <= input.presupuestoTotal * 1.1) {
      addLine(chosenDrink, safePersonas, noAlcohol ? 'Sin alcohol' : 'Bebida');
    }
  }

  // 4. Postre (para compartir cada 2 personas)
  if (input.incluirPostre && desserts.length > 0) {
    const dessertQty = Math.max(1, Math.ceil(safePersonas / 2));
    const chosenDessert =
      desserts
        .slice()
        .reverse()
        .find((d) => d.precio * dessertQty <= input.presupuestoTotal - running) ??
      desserts[0];
    if (running + chosenDessert.precio * dessertQty <= input.presupuestoTotal * 1.12) {
      addLine(chosenDessert, dessertQty, 'Postre');
    }
  }

  const withinBudget = running <= input.presupuestoTotal;
  const nota = withinBudget
    ? `Armamos una mesa equilibrada para ${safePersonas} ${
        safePersonas === 1 ? 'persona' : 'personas'
      } respetando tu presupuesto.`
    : `Es la opción más cercana disponible para ${safePersonas} ${
        safePersonas === 1 ? 'persona' : 'personas'
      } (supera levemente el presupuesto sugerido).`;

  return {
    lines,
    total: running,
    perPerson: running / safePersonas,
    withinBudget,
    nota,
  };
}

// ---------------------------------------------------------------------------
// ASISTENTE "SORPRÉNDEME" (3 preguntas -> bebida o postre)
// ---------------------------------------------------------------------------

export interface SurpriseAnswers {
  tipo: 'bebida' | 'postre';
  mood: 'fresco' | 'intenso' | 'dulce';
  preferencia: 'sin_alcohol' | 'con_caracter' | 'clasico';
}

export interface SurpriseResult {
  item: MenuItem;
  mensaje: string;
}

export function pickSurpriseItem(
  answers: SurpriseAnswers,
  menu: MenuItem[]
): SurpriseResult | null {
  const category = answers.tipo === 'bebida' ? 'bebidas' : 'postres';
  const pool = menu.filter((m) => m.disponible && m.categoria === category);
  if (pool.length === 0) return null;

  let filtered = pool;
  if (answers.tipo === 'bebida' && answers.preferencia === 'sin_alcohol') {
    const sinAlc = pool.filter((m) => m.etiquetas.includes('Sin alcohol'));
    if (sinAlc.length > 0) filtered = sinAlc;
  }

  const scored = filtered.map((item) => {
    let score = 0;
    if (item.perfilSabor === answers.mood) score += 4;
    if (answers.preferencia === 'clasico' && item.perfilSabor === 'clasico') score += 3;
    if (answers.preferencia === 'con_caracter' && item.perfilSabor === 'intenso') score += 3;
    if (answers.preferencia === 'sin_alcohol' && item.etiquetas.includes('Sin alcohol')) {
      score += 5;
    }
    if (item.destacado) score += 1;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0].item;

  const mensajes: Record<SurpriseAnswers['mood'], string> = {
    fresco: 'Tu mood pide algo vibrante, liviano y bien refrescante.',
    intenso: 'Elegimos carácter y presencia: una apuesta segura de la casa.',
    dulce: 'Un mimo exacto para cerrar o cortar el ritmo de la noche.',
  };

  return {
    item: chosen,
    mensaje: mensajes[answers.mood],
  };
}

// ---------------------------------------------------------------------------
// CHATBOT / ASISTENTE GUIADO LOCAL (listo para conectar a API IA luego)
// ---------------------------------------------------------------------------

export interface AssistantReply {
  text: string;
  suggestedItems: MenuItem[];
  quickReplies: string[];
}

export function replyCartaAssistant(
  userText: string,
  menu: MenuItem[],
  config: RestaurantConfig
): AssistantReply {
  const q = userText.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const available = menu.filter((m) => m.disponible);

  const defaultReplies = [
    'Opciones Sin TACC',
    'Algo vegano',
    'Tragos y picadas',
    '¿Qué me recomendás?',
    'Horarios y demora',
  ];

  if (q.includes('vegano') || q.includes('plant') || q.includes('vegetar')) {
    const items = available.filter((m) => m.etiquetas.includes('Vegano')).slice(0, 4);
    return {
      text: 'Estas opciones 100% veganas están disponibles hoy y salen increíbles:',
      suggestedItems: items,
      quickReplies: ['Sin alcohol para acompañar', 'Algo para compartir', 'Postres'],
    };
  }

  if (q.includes('tacc') || q.includes('celiac') || q.includes('gluten')) {
    const items = available.filter((m) => m.etiquetas.includes('Sin TACC')).slice(0, 4);
    return {
      text: 'Toda nuestra cocina cuida la contaminación cruzada. Mirá estos platos Sin TACC:',
      suggestedItems: items,
      quickReplies: ['Algo vegano', 'Principales a la brasa', 'Postres'],
    };
  }

  if (q.includes('sin alcohol') || q.includes('limonada') || q.includes('no tomo')) {
    const items = available.filter((m) => m.etiquetas.includes('Sin alcohol'));
    return {
      text: 'Para refrescarte sin alcohol te recomiendo estas preparaciones frescas:',
      suggestedItems: items,
      quickReplies: ['Picadas', 'Opciones Sin TACC', 'Postres'],
    };
  }

  if (q.includes('trago') || q.includes('bebida') || q.includes('barra') || q.includes('picada') || q.includes('vino')) {
    const drinks = available.filter((m) => m.categoria === 'bebidas').slice(0, 2);
    const snacks = available.filter((m) => m.categoria === 'picadas').slice(0, 2);
    return {
      text: 'Ideal para arrancar o disfrutar en la barra. Combiná un trago con una buena picada:',
      suggestedItems: [...drinks, ...snacks],
      quickReplies: ['Sin alcohol', 'Platos principales', 'Postres'],
    };
  }

  if (q.includes('postre') || q.includes('dulce')) {
    const items = available.filter((m) => m.categoria === 'postres');
    return {
      text: 'Para cerrar la cena, nuestros postres caseros son la mejor excusa:',
      suggestedItems: items,
      quickReplies: ['Opciones Sin TACC', 'Tragos y picadas', 'Horarios y demora'],
    };
  }

  if (q.includes('compartir') || q.includes('grupo') || q.includes('amigos')) {
    const items = available
      .filter((m) => m.etiquetas.includes('Para compartir'))
      .slice(0, 4);
    return {
      text: 'Para poner al centro de la mesa y picar entre todos:',
      suggestedItems: items,
      quickReplies: ['Tragos y picadas', 'Algo vegano', 'Principales'],
    };
  }

  if (q.includes('horario') || q.includes('abierto') || q.includes('demora') || q.includes('donde') || q.includes('direccion')) {
    return {
      text: `Estamos en ${config.direccion}. Horarios: ${config.horarios.textoResumen}. La demora estimada en cocina hoy es de ${config.demoraEstimadaMin} min.`,
      suggestedItems: [],
      quickReplies: ['¿Qué me recomendás?', 'Opciones Sin TACC', 'Tragos y picadas'],
    };
  }

  const featured = available.filter((m) => m.destacado).slice(0, 4);
  return {
    text: 'Si es tu primera vez en la casa, te sugiero arrancar por nuestros favoritos de hoy:',
    suggestedItems: featured.length > 0 ? featured : available.slice(0, 4),
    quickReplies: defaultReplies,
  };
}
