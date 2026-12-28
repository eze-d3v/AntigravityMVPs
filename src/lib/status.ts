import type {
  ResolvedTheme,
  RestaurantConfig,
  TemaConfig,
  ThemePreference,
} from '@/types/restaurant';

export interface LiveStatus {
  isOpen: boolean;
  label: string;
  detail: string;
  demoraEstimadaMin: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function isWithinSlot(nowMin: number, openStr: string, closeStr: string): boolean {
  const open = toMinutes(openStr);
  const close = toMinutes(closeStr);
  if (close > open) {
    return nowMin >= open && nowMin <= close;
  }
  // Franja que cruza medianoche (ej: 19:00 -> 01:00)
  return nowMin >= open || nowMin <= close;
}

export function getRestaurantLiveStatus(
  config: RestaurantConfig,
  now: Date = new Date()
): LiveStatus {
  const { horarios, demoraEstimadaMin, forzarEstado } = config;

  if (forzarEstado === 'abierto') {
    return {
      isOpen: true,
      label: 'Abierto ahora',
      detail: `Demora est. ${demoraEstimadaMin} min`,
      demoraEstimadaMin,
    };
  }

  if (forzarEstado === 'cerrado') {
    return {
      isOpen: false,
      label: 'Cerrado ahora',
      detail: `Abrimos ${horarios.mediodia.apertura} · ${horarios.noche.apertura}`,
      demoraEstimadaMin,
    };
  }

  const day = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const openDay = horarios.diasAbiertos.includes(day);
  const inLunch = isWithinSlot(nowMin, horarios.mediodia.apertura, horarios.mediodia.cierre);
  const inDinner = isWithinSlot(nowMin, horarios.noche.apertura, horarios.noche.cierre);
  const isOpen = openDay && (inLunch || inDinner);

  if (isOpen) {
    return {
      isOpen: true,
      label: 'Abierto ahora',
      detail: `Demora est. ${demoraEstimadaMin} min`,
      demoraEstimadaMin,
    };
  }

  return {
    isOpen: false,
    label: 'Cerrado ahora',
    detail: `Próximo turno ${
      nowMin < toMinutes(horarios.mediodia.apertura)
        ? horarios.mediodia.apertura
        : horarios.noche.apertura
    }`,
    demoraEstimadaMin,
  };
}

export function resolveThemeForTime(
  preference: ThemePreference,
  tema: TemaConfig,
  now: Date = new Date()
): ResolvedTheme {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  const hour = now.getHours();
  if (hour >= tema.horaInicioClaro && hour < tema.horaInicioOscuro) {
    return 'light';
  }
  return 'dark';
}
