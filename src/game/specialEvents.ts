import type { SpecialEventNotice, WeatherType } from './types';

export const SPECIAL_EVENT_HISTORY_LIMIT = 10;
export const SPECIAL_EVENT_FRESH_MOUNT_MS = 3500;

export function createWeatherEventNotice(
  weather: WeatherType,
  isTerrarium: boolean,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice | null {
  switch (weather) {
    case 'MAREA_EXCEPCIONAL':
      return {
        id,
        kind: 'EXCEPTIONAL_TIDE',
        title: isTerrarium ? 'Humedad de pleamar' : 'Marea excepcional',
        detail: isTerrarium
          ? 'Sube el nivel freático y brotan conchas junto a la poza.'
          : 'Pleamar extrema: arrastra conchas y tesoros a la orilla.',
        actionTarget: 'LOG',
        createdAt,
      };
    case 'TORMENTA_VERANO':
      return {
        id,
        kind: 'STORM',
        title: isTerrarium ? 'Neblina húmeda' : 'Tormenta de verano',
        detail: isTerrarium
          ? 'El aire del terrario se cubre de bruma y alta humedad.'
          : 'Lluvia intensa; los cangrejos buscan refugio bajo mangles.',
        actionTarget: 'LOG',
        createdAt,
      };
    case 'OLA_CALOR':
      return {
        id,
        kind: 'HEAT_WAVE',
        title: isTerrarium ? 'Calor de lámpara' : 'Ola de calor costera',
        detail: 'Evaporación rápida: hidrata el sustrato para evitar grietas.',
        actionTarget: 'LOG',
        createdAt,
      };
    case 'DESPEJADO':
    default:
      return null;
  }
}

export function createBirthEventNotice(
  babyName: string,
  speciesName: string,
  isComplexDance: boolean,
  babyId: string,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice {
  return {
    id,
    kind: 'BIRTH',
    title: isComplexDance ? `¡Nacimiento! ${babyName}` : `Nuevo nacimiento: ${babyName}`,
    detail: isComplexDance
      ? `Danza nupcial perfecta · Cría de ${speciesName}.`
      : `Una cría de ${speciesName} nació en la colonia.`,
    actionTarget: 'CRAB',
    targetCrabId: babyId,
    createdAt,
  };
}

export function createRescueBirthEventNotice(
  babyName: string,
  speciesName: string,
  babyId: string,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice {
  return {
    id,
    kind: 'BIRTH',
    title: `¡Cría hallada: ${babyName}!`,
    detail: `Un juvenil de ${speciesName} emergió sano de la arena.`,
    actionTarget: 'CRAB',
    targetCrabId: babyId,
    createdAt,
  };
}

export function createCoastalSightingNotice(
  biomeName: string,
  candidateCount: number,
  isExpedition: boolean,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice {
  return {
    id,
    kind: 'COASTAL_SIGHTING',
    title: isExpedition ? `Regresó expedición · ${biomeName}` : 'Avistamiento en la orilla',
    detail: `${candidateCount} ejemplares listos para elegir en Expediciones.`,
    actionTarget: 'EXPEDITION',
    createdAt,
  };
}

export function createPredatorEventNotice(
  birdLabel: string,
  targetName: string,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice {
  return {
    id,
    kind: 'PREDATOR',
    title: `Alerta: ${birdLabel}`,
    detail: `Acecha a ${targetName}. Toca el ave para ahuyentarla.`,
    createdAt,
  };
}

export function createEvolutionEventNotice(
  crabName: string,
  nodeTitle: string,
  tier: number,
  id: string,
  createdAt = Date.now()
): SpecialEventNotice {
  return {
    id,
    kind: 'EVOLUTION',
    title: tier >= 3 ? `¡Ápice evolutivo! ${crabName}` : `Evolución N${tier}: ${crabName}`,
    detail: `Despertó ${nodeTitle}.`,
    actionTarget: 'EVOLUTION',
    createdAt,
  };
}

export function pushSpecialEventNotice(
  queue: SpecialEventNotice[],
  notice: SpecialEventNotice | null,
  maxItems = SPECIAL_EVENT_HISTORY_LIMIT
): SpecialEventNotice[] {
  if (!notice) return queue;
  const deduped = queue.filter((item) => item.id !== notice.id);
  const next = [...deduped, notice];
  return next.length > maxItems ? next.slice(next.length - maxItems) : next;
}

export function detectNewSpecialEvents(
  seenIds: Set<string>,
  nextEvents: SpecialEventNotice[],
  isInitialMount: boolean,
  nowMs = Date.now(),
  freshMountWindowMs = SPECIAL_EVENT_FRESH_MOUNT_MS
): SpecialEventNotice[] {
  const emitted: SpecialEventNotice[] = [];
  for (const ev of nextEvents) {
    if (seenIds.has(ev.id)) continue;
    seenIds.add(ev.id);
    if (isInitialMount && nowMs - ev.createdAt > freshMountWindowMs) {
      continue;
    }
    emitted.push(ev);
  }
  return emitted;
}
