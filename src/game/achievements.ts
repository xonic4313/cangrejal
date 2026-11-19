import { SPECIES_GUIDE } from './speciesInfo';
import type {
  AchievementCategory,
  AchievementId,
  AchievementSnapshotItem,
  AchievementStats,
  AchievementsSnapshot,
  CrabSpecies,
} from './types';

export const ACHIEVEMENT_STORAGE_KEY = 'cangrejal_achievements_v1';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  category: AchievementCategory;
  target: number;
  unit?: string;
  rewardPearls: number;
  getValue: (stats: AchievementStats) => number;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'MOLT_1',
    title: 'Primer caparazón',
    description: 'Completa 1 ecdisis (muda) exitosa en el santuario.',
    category: 'MUDAS',
    target: 1,
    unit: 'mudas',
    rewardPearls: 3,
    getValue: (s) => s.totalMolts,
  },
  {
    id: 'MOLT_10',
    title: 'Maestro de la ecdisis',
    description: 'Alcanza un total de 10 mudas completadas.',
    category: 'MUDAS',
    target: 10,
    unit: 'mudas',
    rewardPearls: 6,
    getValue: (s) => s.totalMolts,
  },
  {
    id: 'MOLT_25',
    title: 'Ciclo quitinoso',
    description: 'Acumula 25 mudas exitosas a lo largo de tus colonias.',
    category: 'MUDAS',
    target: 25,
    unit: 'mudas',
    rewardPearls: 12,
    getValue: (s) => s.totalMolts,
  },
  {
    id: 'EVOLUTION_3',
    title: 'Impulso evolutivo',
    description: 'Desbloquea 3 nodos distintos en el árbol evolutivo.',
    category: 'MUDAS',
    target: 3,
    unit: 'nodos',
    rewardPearls: 8,
    getValue: (s) => s.evolutionNodesCount,
  },
  {
    id: 'RARE_SPECIES_1',
    title: 'Hallazgo raro',
    description: 'Descubre tu primera especie de rareza Rara o Legendaria.',
    category: 'ESPECIES',
    target: 1,
    unit: 'especies',
    rewardPearls: 6,
    getValue: (s) => s.rareSpeciesDiscovered,
  },
  {
    id: 'RARE_SPECIES_ALL',
    title: 'Coleccionista de rarezas',
    description: 'Descubre las 3 especies raras y legendarias (Decorador, Azul y de los Cocos).',
    category: 'ESPECIES',
    target: 3,
    unit: 'especies',
    rewardPearls: 12,
    getValue: (s) => s.rareSpeciesDiscovered,
  },
  {
    id: 'ALL_SPECIES',
    title: 'Arca carcinológica',
    description: 'Descubre las 8 especies reales del santuario costero.',
    category: 'ESPECIES',
    target: 8,
    unit: 'especies',
    rewardPearls: 15,
    getValue: (s) => s.totalSpeciesDiscovered,
  },
  {
    id: 'ECO_HEALTH_95',
    title: 'Equilibrio del manglar',
    description: 'Lleva la salud del ecosistema al 95% o más.',
    category: 'ECOSISTEMA',
    target: 95,
    unit: '%',
    rewardPearls: 5,
    getValue: (s) => s.maxEcosystemHealth,
  },
  {
    id: 'ECO_HEALTH_100',
    title: 'Salud ecológica máxima',
    description: 'Alcanza el 100% de salud máxima del ecosistema.',
    category: 'ECOSISTEMA',
    target: 100,
    unit: '%',
    rewardPearls: 12,
    getValue: (s) => s.maxEcosystemHealth,
  },
  {
    id: 'BEACH_MODE',
    title: 'Rumbo a la costa abierta',
    description: 'Visita el Modo Playa o alcanza el nivel ecológico 4 del santuario.',
    category: 'ECOSISTEMA',
    target: 4,
    unit: 'hábitat',
    rewardPearls: 15,
    getValue: (s) => s.maxHabitatTier,
  },
  {
    id: 'RESCUES_5',
    title: 'Rescatista de mareas',
    description: 'Rescata 5 cangrejos atrapados bajo arena seca o extraviados.',
    category: 'CUIDADO',
    target: 5,
    unit: 'rescates',
    rewardPearls: 5,
    getValue: (s) => s.totalRescues,
  },
  {
    id: 'EXCAVATIONS_15',
    title: 'Arqueólogo de la arena',
    description: 'Realiza 15 excavaciones en el sustrato con la pala.',
    category: 'CUIDADO',
    target: 15,
    unit: 'excav.',
    rewardPearls: 5,
    getValue: (s) => s.totalExcavations,
  },
  {
    id: 'BOND_100',
    title: 'Corazón inseparable',
    description: 'Alcanza el 100% de vínculo con al menos un cangrejo.',
    category: 'CUIDADO',
    target: 100,
    unit: '%',
    rewardPearls: 6,
    getValue: (s) => s.maxBond,
  },
];

export const EMPTY_ACHIEVEMENT_STATS: AchievementStats = {
  totalMolts: 0,
  rareSpeciesDiscovered: 0,
  totalSpeciesDiscovered: 3,
  maxEcosystemHealth: 0,
  totalRescues: 0,
  totalExcavations: 0,
  maxBond: 0,
  evolutionNodesCount: 0,
  maxHabitatTier: 1,
};

export function countRareDiscovered(discovered: Iterable<CrabSpecies>): number {
  let count = 0;
  for (const sp of discovered) {
    const info = SPECIES_GUIDE[sp];
    if (info && (info.rarity === 'Rara' || info.rarity === 'Legendaria')) {
      count++;
    }
  }
  return count;
}

export interface StoredAchievementsData {
  stats: AchievementStats;
  unlocked: Record<string, number>;
}

export function loadStoredAchievements(): StoredAchievementsData {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
    if (!raw) {
      return { stats: { ...EMPTY_ACHIEVEMENT_STATS }, unlocked: {} };
    }
    const parsed = JSON.parse(raw) as Partial<StoredAchievementsData>;
    return {
      stats: {
        ...EMPTY_ACHIEVEMENT_STATS,
        ...(parsed?.stats ?? {}),
      },
      unlocked: parsed?.unlocked && typeof parsed.unlocked === 'object' ? { ...parsed.unlocked } : {},
    };
  } catch {
    return { stats: { ...EMPTY_ACHIEVEMENT_STATS }, unlocked: {} };
  }
}

export function saveStoredAchievements(data: StoredAchievementsData): void {
  try {
    window.localStorage.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildAchievementsSnapshot(
  stats: AchievementStats,
  unlocked: Record<string, number>,
  recentUnlock: AchievementsSnapshot['recentUnlock'] = null
): AchievementsSnapshot {
  const items: AchievementSnapshotItem[] = ACHIEVEMENTS_CATALOG.map((def) => {
    const unlockedAt = typeof unlocked[def.id] === 'number' ? unlocked[def.id] : null;
    const rawValue = Math.max(0, Math.floor(def.getValue(stats)));
    const current = unlockedAt !== null ? def.target : Math.min(def.target, rawValue);
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      category: def.category,
      current,
      target: def.target,
      unit: def.unit,
      rewardPearls: def.rewardPearls,
      unlocked: unlockedAt !== null,
      unlockedAt,
    };
  });

  const unlockedCount = items.filter((i) => i.unlocked).length;
  return {
    items,
    unlockedCount,
    totalCount: items.length,
    stats: { ...stats },
    recentUnlock,
  };
}

export function buildInitialAchievementsSnapshot(): AchievementsSnapshot {
  const stored = loadStoredAchievements();
  return buildAchievementsSnapshot(stored.stats, stored.unlocked, null);
}
