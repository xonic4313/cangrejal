import type { DailyMission, DailyMissionKind, DailyMissionsSnapshot } from './types';

export interface DailyMissionTemplate {
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  rewardNacar: number;
}

export const DAILY_MISSIONS_COUNT = 3;

export const DAILY_MISSION_TEMPLATES: Record<DailyMissionKind, DailyMissionTemplate> = {
  FEED_CRABS: {
    kind: 'FEED_CRABS',
    title: 'Alimenta 5 cangrejos',
    description: 'Deja comida en la arena con Alimentar [3] o dales un premio.',
    target: 5,
    rewardNacar: 16,
  },
  CLEAN_HABITATS: {
    kind: 'CLEAN_HABITATS',
    title: 'Limpia 2 hábitats',
    description: 'Retira hongos/restos o airea el sustrato y madrigueras con Excavar [2].',
    target: 2,
    rewardNacar: 15,
  },
  CARE_CRABS: {
    kind: 'CARE_CRABS',
    title: 'Cuida 3 cangrejos',
    description: 'Toca un cangrejo para limpiarle las branquias o acarícialo.',
    target: 3,
    rewardNacar: 14,
  },
  MIST_SUBSTRATE: {
    kind: 'MIST_SUBSTRATE',
    title: 'Rocía el hábitat 3 veces',
    description: 'Usa Rociar [4] para hidratar la arena y el musgo costero.',
    target: 3,
    rewardNacar: 12,
  },
  CARRY_WATER: {
    kind: 'CARRY_WATER',
    title: 'Lleva 2 cangrejos al agua',
    description: 'Arrastra un cangrejo con Observar [1] y suéltalo en la poza o marea.',
    target: 2,
    rewardNacar: 15,
  },
  DIG_SPOTS: {
    kind: 'DIG_SPOTS',
    title: 'Excava 3 puntos de arena',
    description: 'Usa Excavar [2] para desenterrar tesoros y oxigenar el suelo.',
    target: 3,
    rewardNacar: 14,
  },
};

const MISSION_KINDS: DailyMissionKind[] = [
  'FEED_CRABS',
  'CLEAN_HABITATS',
  'CARE_CRABS',
  'MIST_SUBSTRATE',
  'CARRY_WATER',
  'DIG_SPOTS',
];

export interface DailyMissionsState {
  day: number;
  missions: DailyMission[];
}

function createMissionFromKind(day: number, kind: DailyMissionKind, slotIndex: number): DailyMission {
  const tpl = DAILY_MISSION_TEMPLATES[kind];
  return {
    id: `dm-${day}-${slotIndex}-${kind}`,
    kind: tpl.kind,
    title: tpl.title,
    description: tpl.description,
    target: tpl.target,
    progress: 0,
    rewardNacar: tpl.rewardNacar,
    completed: false,
  };
}

export function pickDailyMissionKinds(day: number): DailyMissionKind[] {
  const safeDay = Math.max(1, Math.floor(day));
  // Day 1 always highlights the classic welcoming trio (Feed, Clean, Care)
  if (safeDay === 1) {
    return ['FEED_CRABS', 'CLEAN_HABITATS', 'CARE_CRABS'];
  }

  // Deterministic seeded permutation per day so every sunrise feels fresh
  const pool = [...MISSION_KINDS];
  let seed = (safeDay * 2654435761) >>> 0;
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, DAILY_MISSIONS_COUNT);
}

export function createDailyMissionsState(day: number): DailyMissionsState {
  const safeDay = Math.max(1, Math.floor(day));
  const kinds = pickDailyMissionKinds(safeDay);
  return {
    day: safeDay,
    missions: kinds.map((kind, idx) => createMissionFromKind(safeDay, kind, idx)),
  };
}

export function advanceDailyMission(
  state: DailyMissionsState,
  kind: DailyMissionKind,
  amount = 1
): { next: DailyMissionsState; completedMissions: DailyMission[]; rewardNacar: number } {
  const cleanAmount = Math.max(0, Math.floor(amount));
  if (cleanAmount === 0) {
    return { next: state, completedMissions: [], rewardNacar: 0 };
  }

  let changed = false;
  let rewardNacar = 0;
  const completedMissions: DailyMission[] = [];

  const missions = state.missions.map((m) => {
    if (m.kind !== kind || m.completed) return m;
    changed = true;
    const nextProgress = Math.min(m.target, m.progress + cleanAmount);
    const justCompleted = nextProgress >= m.target;
    const updated: DailyMission = {
      ...m,
      progress: nextProgress,
      completed: justCompleted,
    };
    if (justCompleted) {
      rewardNacar += updated.rewardNacar;
      completedMissions.push(updated);
    }
    return updated;
  });

  if (!changed) {
    return { next: state, completedMissions: [], rewardNacar: 0 };
  }

  return {
    next: {
      day: state.day,
      missions,
    },
    completedMissions,
    rewardNacar,
  };
}

export function rolloverDailyMissions(state: DailyMissionsState, newDay: number): DailyMissionsState {
  const safeDay = Math.max(1, Math.floor(newDay));
  if (state.day === safeDay && state.missions.length === DAILY_MISSIONS_COUNT) {
    return state;
  }
  return createDailyMissionsState(safeDay);
}

export function buildDailyMissionsSnapshot(state: DailyMissionsState): DailyMissionsSnapshot {
  const missions = state.missions.map((m) => ({ ...m }));
  const completedCount = missions.filter((m) => m.completed).length;
  return {
    day: state.day,
    missions,
    completedCount,
    totalCount: missions.length,
  };
}

export function sanitizeDailyMissionsState(raw: unknown, fallbackDay: number): DailyMissionsState {
  const safeDay = Math.max(1, Math.floor(fallbackDay));
  if (!raw || typeof raw !== 'object') {
    return createDailyMissionsState(safeDay);
  }
  const obj = raw as Partial<DailyMissionsState>;
  const savedDay = typeof obj.day === 'number' && Number.isFinite(obj.day) ? Math.max(1, Math.floor(obj.day)) : safeDay;
  if (savedDay !== safeDay || !Array.isArray(obj.missions) || obj.missions.length !== DAILY_MISSIONS_COUNT) {
    return createDailyMissionsState(safeDay);
  }

  const missions: DailyMission[] = [];
  for (let i = 0; i < obj.missions.length; i++) {
    const item = obj.missions[i];
    if (!item || typeof item !== 'object' || !(item.kind in DAILY_MISSION_TEMPLATES)) {
      return createDailyMissionsState(safeDay);
    }
    const tpl = DAILY_MISSION_TEMPLATES[item.kind];
    const progress =
      typeof item.progress === 'number' && Number.isFinite(item.progress)
        ? Math.max(0, Math.min(tpl.target, Math.floor(item.progress)))
        : 0;
    const completed = Boolean(item.completed) || progress >= tpl.target;
    missions.push({
      id: typeof item.id === 'string' && item.id ? item.id : `dm-${safeDay}-${i}-${tpl.kind}`,
      kind: tpl.kind,
      title: tpl.title,
      description: tpl.description,
      target: tpl.target,
      progress: completed ? tpl.target : progress,
      rewardNacar: tpl.rewardNacar,
      completed,
    });
  }

  return { day: safeDay, missions };
}

export interface DailyMissionProgressEvent {
  missionId: string;
  kind: DailyMissionKind;
  title: string;
  label: string;
  previousProgress: number;
  progress: number;
  target: number;
  rewardNacar: number;
  completed: boolean;
}

export function formatDailyMissionProgressTitle(
  mission: Pick<DailyMission, 'title' | 'progress' | 'target'>
): string {
  const ratio = `${mission.progress}/${mission.target}`;
  if (/\d+/.test(mission.title)) {
    return mission.title.replace(/\d+/, ratio);
  }
  return `${mission.title} (${ratio})`;
}

export function detectDailyMissionProgressEvents(
  prev: DailyMissionsSnapshot | null | undefined,
  next: DailyMissionsSnapshot
): DailyMissionProgressEvent[] {
  if (!prev || prev.day !== next.day) {
    return [];
  }

  const prevById = new Map(prev.missions.map((m) => [m.id, m]));
  const events: DailyMissionProgressEvent[] = [];

  for (const mission of next.missions) {
    const previous = prevById.get(mission.id);
    if (!previous) continue;
    if (mission.progress > previous.progress || (!previous.completed && mission.completed)) {
      events.push({
        missionId: mission.id,
        kind: mission.kind,
        title: mission.title,
        label: formatDailyMissionProgressTitle(mission),
        previousProgress: previous.progress,
        progress: mission.progress,
        target: mission.target,
        rewardNacar: mission.rewardNacar,
        completed: mission.completed,
      });
    }
  }

  return events;
}

