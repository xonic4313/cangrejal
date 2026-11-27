import { SPECIES_FAVORITE_FOODS } from './crabTraits';
import { CRAB_NAMES_ES, SPECIES_GUIDE } from './speciesInfo';
import type {
  CrabSpecies,
  ExpeditionBaitId,
  ExpeditionBiomeId,
  ExpeditionCandidate,
  ExpeditionState,
  FoodKind,
  HabitatTier,
  LifeStage,
  Personality,
} from './types';

export interface ExpeditionBiomeConfig {
  id: ExpeditionBiomeId;
  name: string;
  subtitle: string;
  description: string;
  cost: number;
  durationSec: number;
  minHabitatTier: HabitatTier;
  accentHex: string;
  speciesWeights: Array<{ species: CrabSpecies; weight: number }>;
}

export interface ExpeditionBaitConfig {
  id: ExpeditionBaitId;
  name: string;
  description: string;
  extraCost: number;
  bondBonus: number;
  calciumBonus: number;
  headstartBonus: number;
  preferredSpecies: CrabSpecies[];
}

export const EXPEDITION_RUSH_PEARL_COST = 4;
export const EXPEDITION_FIELD_NOTES_NACAR = 8;

export const EXPEDITION_BIOMES: Record<ExpeditionBiomeId, ExpeditionBiomeConfig> = {
  MARSH: {
    id: 'MARSH',
    name: 'Marisma Baja',
    subtitle: 'Fango intermareal y mangles bajos',
    description: 'Ideal para encontrar violinistas, ermitaños, cangrejos rojos y fantasmas juveniles en la orilla.',
    cost: 25,
    durationSec: 10,
    minHabitatTier: 1,
    accentHex: '#D95D39',
    speciesWeights: [
      { species: 'FIDDLER', weight: 32 },
      { species: 'LAND_RED', weight: 28 },
      { species: 'HERMIT', weight: 25 },
      { species: 'GHOST', weight: 15 },
    ],
  },
  DUNES: {
    id: 'DUNES',
    name: 'Dunas y Raíces',
    subtitle: 'Arena alta soleada y raíces aéreas',
    description: 'Zona rápida donde destacan Cangrejos Fantasma, trepadores de Manglar y Azules jóvenes.',
    cost: 45,
    durationSec: 14,
    minHabitatTier: 1,
    accentHex: '#E6D5B8',
    speciesWeights: [
      { species: 'GHOST', weight: 34 },
      { species: 'MANGROVE_TREE', weight: 32 },
      { species: 'BLUE_ESTUARY', weight: 20 },
      { species: 'HERMIT', weight: 14 },
    ],
  },
  REEF: {
    id: 'REEF',
    name: 'Arrecife Somero',
    subtitle: 'Pozas coralinas y esponjas vivas',
    description: 'Explora grietas de arrecife en busca del raro Cangrejo Decorador y colosos Azules.',
    cost: 75,
    durationSec: 16,
    minHabitatTier: 2,
    accentHex: '#2DD4BF',
    speciesWeights: [
      { species: 'DECORATOR', weight: 36 },
      { species: 'BLUE_ESTUARY', weight: 28 },
      { species: 'MANGROVE_TREE', weight: 22 },
      { species: 'GHOST', weight: 14 },
    ],
  },
  PALM_GROVE: {
    id: 'PALM_GROVE',
    name: 'Palmar Legendario',
    subtitle: 'Palmar costero tropical',
    description: 'El hábitat natural del imponente Cangrejo de los Cocos (Birgus latro) y especies raras.',
    cost: 120,
    durationSec: 20,
    minHabitatTier: 3,
    accentHex: '#A855F7',
    speciesWeights: [
      { species: 'COCONUT', weight: 34 },
      { species: 'DECORATOR', weight: 26 },
      { species: 'BLUE_ESTUARY', weight: 26 },
      { species: 'LAND_RED', weight: 14 },
    ],
  },
};

export const EXPEDITION_BIOME_LIST: ExpeditionBiomeConfig[] = [
  EXPEDITION_BIOMES.MARSH,
  EXPEDITION_BIOMES.DUNES,
  EXPEDITION_BIOMES.REEF,
  EXPEDITION_BIOMES.PALM_GROVE,
];

export const EXPEDITION_BAITS: Record<ExpeditionBaitId, ExpeditionBaitConfig> = {
  NONE: {
    id: 'NONE',
    name: 'Sin cebo',
    description: 'Avistamiento natural sin coste adicional.',
    extraCost: 0,
    bondBonus: 4,
    calciumBonus: 0,
    headstartBonus: 0,
    preferredSpecies: [],
  },
  ALGAE: {
    id: 'ALGAE',
    name: 'Algas y coral',
    description: 'Atrae Decoradores, Manglares y Ermitaños · +12 vínculo inicial.',
    extraCost: 10,
    bondBonus: 12,
    calciumBonus: 6,
    headstartBonus: 0.1,
    preferredSpecies: ['DECORATOR', 'MANGROVE_TREE', 'HERMIT'],
  },
  FRUIT_CALCIUM: {
    id: 'FRUIT_CALCIUM',
    name: 'Fruta y calcio',
    description: 'Atrae Cocos, Azules y Fantasmas · +20 calcio y crecimiento adelantado.',
    extraCost: 15,
    bondBonus: 8,
    calciumBonus: 20,
    headstartBonus: 0.28,
    preferredSpecies: ['COCONUT', 'BLUE_ESTUARY', 'GHOST'],
  },
};

export const EXPEDITION_BAIT_LIST: ExpeditionBaitConfig[] = [
  EXPEDITION_BAITS.NONE,
  EXPEDITION_BAITS.ALGAE,
  EXPEDITION_BAITS.FRUIT_CALCIUM,
];

const PERSONALITIES: Personality[] = ['AUDAZ', 'TIMIDO', 'CURIOSO', 'PEREZOSO', 'JUGUETON', 'GLOTON'];

const SIGHTING_NOTES: Record<CrabSpecies, string[]> = {
  FIDDLER: [
    'Agitaba su pinza coral junto a un canal de marea baja.',
    'Excavaba bolitas limpias en el borde del fango húmedo.',
  ],
  LAND_RED: [
    'Protegía una entrada entre raíces de mangle rojo.',
    'Buscaba hojarasca fresca bajo la sombra costera.',
  ],
  HERMIT: [
    'Probaba una caracola vacía recién traída por la ola.',
    'Caminaba curioso entre restos de algas de la orilla.',
  ],
  GHOST: [
    'Corría veloz sobre la cresta de arena pálida al amanecer.',
    'Oteaba la duna con sus largos pedúnculos oculares.',
  ],
  MANGROVE_TREE: [
    'Se aferraba ágilmente a una rama aérea sobre el estero.',
    'Saltó con destreza entre brotes tiernos de mangle.',
  ],
  DECORATOR: [
    'Camuflado entre esponjas coloridas y ramitas de coral.',
    'Recortaba un fragmento de alga para su dorso vivo.',
  ],
  BLUE_ESTUARY: [
    'Patrullaba serenamente una galería profunda de arcilla.',
    'Dejó una exuvia iridiscente junto al estuario.',
  ],
  COCONUT: [
    'Rastreaba aroma de fruta madura al pie de una palmera.',
    'Imponente ejemplar de coraza calcificada descansando al alba.',
  ],
};

export function createInitialExpeditionState(): ExpeditionState {
  return {
    status: 'IDLE',
    kind: 'EXPEDITION',
    biomeId: 'MARSH',
    baitId: 'NONE',
    remainingSec: 0,
    totalSec: 0,
    candidates: [],
    completedCount: 0,
  };
}

export function getExpeditionTotalCost(biomeId: ExpeditionBiomeId, baitId: ExpeditionBaitId): number {
  return EXPEDITION_BIOMES[biomeId].cost + EXPEDITION_BAITS[baitId].extraCost;
}

function pickWeightedSpecies(
  pool: Array<{ species: CrabSpecies; weight: number }>,
  bait: ExpeditionBaitConfig,
  discoveredSpecies: ReadonlySet<CrabSpecies>,
  usedInBatch: ReadonlySet<CrabSpecies>,
  rng: () => number
): CrabSpecies {
  const adjusted = pool.map((entry) => {
    let w = entry.weight;
    if (bait.preferredSpecies.includes(entry.species)) w *= 1.85;
    if (!discoveredSpecies.has(entry.species)) w *= 1.35;
    if (usedInBatch.has(entry.species)) w *= 0.25;
    return { species: entry.species, weight: Math.max(1, w) };
  });

  const total = adjusted.reduce((acc, e) => acc + e.weight, 0);
  let roll = rng() * total;
  for (const e of adjusted) {
    roll -= e.weight;
    if (roll <= 0) return e.species;
  }
  return adjusted[0].species;
}

function pickDistinctName(existingNames: ReadonlySet<string>, batchNames: ReadonlySet<string>, rng: () => number): string {
  const startIdx = Math.floor(rng() * CRAB_NAMES_ES.length);
  for (let i = 0; i < CRAB_NAMES_ES.length; i++) {
    const candidate = CRAB_NAMES_ES[(startIdx + i) % CRAB_NAMES_ES.length];
    if (!existingNames.has(candidate) && !batchNames.has(candidate)) {
      return candidate;
    }
  }
  const base = CRAB_NAMES_ES[startIdx];
  const suffixes = ['II', 'III', 'IV', 'V', 'Del Mar', 'Costa'];
  for (const s of suffixes) {
    const alt = `${base} ${s}`;
    if (!existingNames.has(alt) && !batchNames.has(alt)) return alt;
  }
  return `${base} ${Math.floor(rng() * 90 + 10)}`;
}

export function generateExpeditionCandidates(params: {
  biomeId: ExpeditionBiomeId;
  baitId: ExpeditionBaitId;
  discoveredSpecies: ReadonlySet<CrabSpecies>;
  existingNames: ReadonlySet<string>;
  count?: number;
  rng?: () => number;
}): ExpeditionCandidate[] {
  const {
    biomeId,
    baitId,
    discoveredSpecies,
    existingNames,
    count = 3,
    rng = Math.random,
  } = params;

  const biome = EXPEDITION_BIOMES[biomeId];
  const bait = EXPEDITION_BAITS[baitId];
  const usedSpecies = new Set<CrabSpecies>();
  const batchNames = new Set<string>();
  const candidates: ExpeditionCandidate[] = [];

  for (let i = 0; i < count; i++) {
    const species = pickWeightedSpecies(biome.speciesWeights, bait, discoveredSpecies, usedSpecies, rng);
    usedSpecies.add(species);

    const name = pickDistinctName(existingNames, batchNames, rng);
    batchNames.add(name);

    const sex: 'M' | 'F' = rng() > 0.5 ? 'M' : 'F';
    const stage: LifeStage = rng() < 0.48 ? 'JUVENIL' : 'SUBADULTO';
    const personality = PERSONALITIES[Math.floor(rng() * PERSONALITIES.length) % PERSONALITIES.length];
    const favPool: FoodKind[] = SPECIES_FAVORITE_FOODS[species];
    const favoriteFood = favPool[Math.floor(rng() * favPool.length) % favPool.length];
    const notesPool = SIGHTING_NOTES[species];
    const sightingNote = notesPool[Math.floor(rng() * notesPool.length) % notesPool.length];

    const bond = Math.min(40, bait.bondBonus + Math.round(rng() * 6));
    const calcium = Math.min(98, 66 + bait.calciumBonus + Math.round(rng() * 14));
    const growthProgress = Math.min(0.88, 0.22 + bait.headstartBonus + rng() * 0.22);

    candidates.push({
      id: `exp_${biomeId.toLowerCase()}_${i}_${Math.floor(rng() * 1e6)}`,
      name,
      species,
      sex,
      stage,
      personality,
      favoriteFood,
      bond,
      calcium,
      growthProgress,
      passiveNacar: SPECIES_GUIDE[species].passiveNacarPerCycle,
      sightingNote,
      isNewSpecies: !discoveredSpecies.has(species),
    });
  }

  return candidates;
}

export function generateCoastalSightingCandidates(params: {
  habitatTier: HabitatTier;
  mapLevel: number;
  discoveredSpecies: ReadonlySet<CrabSpecies>;
  existingNames: ReadonlySet<string>;
  rng?: () => number;
}): { biomeId: ExpeditionBiomeId; candidates: ExpeditionCandidate[] } {
  const { habitatTier, mapLevel, discoveredSpecies, existingNames, rng = Math.random } = params;
  const biomeId: ExpeditionBiomeId =
    habitatTier >= 3 && rng() < 0.35
      ? 'PALM_GROVE'
      : habitatTier >= 2 && rng() < 0.45
      ? 'REEF'
      : mapLevel >= 2 && rng() < 0.5
      ? 'DUNES'
      : 'MARSH';

  return {
    biomeId,
    candidates: generateExpeditionCandidates({
      biomeId,
      baitId: 'NONE',
      discoveredSpecies,
      existingNames,
      count: 3,
      rng,
    }),
  };
}
