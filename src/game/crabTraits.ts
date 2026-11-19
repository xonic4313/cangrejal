import type { CrabSpecies, FoodKind, Personality, QuestKind } from './types';

export interface PersonalityInfo {
  id: Personality;
  label: string;
  description: string;
  speedMult: number;
  hungerMult: number;
  fleeRadius: number;
  pauseChance: number;
  carryMood: number;
  accentHex: string;
}

export const PERSONALITY_INFO: Record<Personality, PersonalityInfo> = {
  AUDAZ: {
    id: 'AUDAZ',
    label: 'Audaz',
    description: 'Explora lejos, no teme al cursor y a veces desafía a otros machos.',
    speedMult: 1.08,
    hungerMult: 1.0,
    fleeRadius: 0,
    pauseChance: 0.18,
    carryMood: 4,
    accentHex: '#F97316',
  },
  TIMIDO: {
    id: 'TIMIDO',
    label: 'Tímido',
    description: 'Huye de movimientos bruscos y se refugia pronto. Con confianza se vuelve muy leal.',
    speedMult: 0.96,
    hungerMult: 0.95,
    fleeRadius: 70,
    pauseChance: 0.42,
    carryMood: -10,
    accentHex: '#A5B4FC',
  },
  CURIOSO: {
    id: 'CURIOSO',
    label: 'Curioso',
    description: 'Se acerca a tu cursor y a objetos nuevos; a veces desentierra tesoros.',
    speedMult: 1.0,
    hungerMult: 1.0,
    fleeRadius: 0,
    pauseChance: 0.3,
    carryMood: 2,
    accentHex: '#67E8F9',
  },
  PEREZOSO: {
    id: 'PEREZOSO',
    label: 'Perezoso',
    description: 'Camina lento, duerme siestas al aire libre y gasta menos energía.',
    speedMult: 0.78,
    hungerMult: 0.8,
    fleeRadius: 0,
    pauseChance: 0.55,
    carryMood: -2,
    accentHex: '#C4B5FD',
  },
  JUGUETON: {
    id: 'JUGUETON',
    label: 'Juguetón',
    description: 'Persigue a otros cangrejos, chapotea y le encanta que lo cargues.',
    speedMult: 1.12,
    hungerMult: 1.1,
    fleeRadius: 0,
    pauseChance: 0.15,
    carryMood: 10,
    accentHex: '#FDA4AF',
  },
  GLOTON: {
    id: 'GLOTON',
    label: 'Glotón',
    description: 'Siempre hambriento: detecta comida desde lejos y crece rápido si lo alimentas.',
    speedMult: 1.0,
    hungerMult: 1.3,
    fleeRadius: 0,
    pauseChance: 0.25,
    carryMood: 0,
    accentHex: '#BEF264',
  },
};

export const PERSONALITIES: Personality[] = ['AUDAZ', 'TIMIDO', 'CURIOSO', 'PEREZOSO', 'JUGUETON', 'GLOTON'];

export interface BondTier {
  min: number;
  label: string;
  perk: string;
}

export const BOND_TIERS: BondTier[] = [
  { min: 0, label: 'Desconocido', perk: 'Todavía no confía en ti.' },
  { min: 20, label: 'Curioso', perk: 'Se acerca cuando le dejas comida.' },
  { min: 40, label: 'Confiado', perk: 'Ya no huye de tu cursor ni se estresa al cargarlo.' },
  { min: 60, label: 'Amigo', perk: 'Te sigue si mantienes el cursor cerca (Observar).' },
  { min: 80, label: 'Inseparable', perk: '+25% nácar pasivo y felicidad más estable.' },
];

export function getBondTier(bond: number): BondTier {
  let tier = BOND_TIERS[0];
  for (const t of BOND_TIERS) {
    if (bond >= t.min) tier = t;
  }
  return tier;
}

export function getBondTierIndex(bond: number): number {
  let idx = 0;
  BOND_TIERS.forEach((t, i) => {
    if (bond >= t.min) idx = i;
  });
  return idx;
}

export const SPECIES_FAVORITE_FOODS: Record<CrabSpecies, FoodKind[]> = {
  FIDDLER: ['DETRITUS', 'DETRITUS', 'CALCIUM'],
  LAND_RED: ['MANGROVE_LEAF', 'MANGROVE_LEAF', 'CALCIUM'],
  HERMIT: ['MANGROVE_LEAF', 'CALCIUM', 'DETRITUS'],
  GHOST: ['DETRITUS', 'CALCIUM'],
  MANGROVE_TREE: ['MANGROVE_LEAF', 'MANGROVE_LEAF', 'DETRITUS'],
  BLUE_ESTUARY: ['MANGROVE_LEAF', 'CALCIUM'],
  DECORATOR: ['DETRITUS', 'CALCIUM'],
  COCONUT: ['MANGROVE_LEAF', 'CALCIUM', 'DETRITUS'],
};

export interface QuestTemplate {
  kind: QuestKind;
  title: (target: number) => string;
  baseTarget: number;
  rewardNacar: number;
  rewardPearls: number;
}

export const QUEST_TEMPLATES: Record<QuestKind, QuestTemplate> = {
  FEED: {
    kind: 'FEED',
    title: (n) => `Alimenta a ${n} cangrejos con tu comida`,
    baseTarget: 4,
    rewardNacar: 18,
    rewardPearls: 2,
  },
  PET: {
    kind: 'PET',
    title: (n) => `Limpia las branquias ${n} veces`,
    baseTarget: 3,
    rewardNacar: 14,
    rewardPearls: 2,
  },
  CARRY: {
    kind: 'CARRY',
    title: (n) => `Lleva ${n} cangrejos al agua (arrastrar)`,
    baseTarget: 2,
    rewardNacar: 14,
    rewardPearls: 2,
  },
  MOLT: {
    kind: 'MOLT',
    title: (n) => `Completa ${n} muda${n > 1 ? 's' : ''}`,
    baseTarget: 1,
    rewardNacar: 24,
    rewardPearls: 3,
  },
  TREASURE: {
    kind: 'TREASURE',
    title: (n) => `Desentierra ${n} tesoros ocultos`,
    baseTarget: 2,
    rewardNacar: 20,
    rewardPearls: 3,
  },
  CLEAN: {
    kind: 'CLEAN',
    title: (n) => `Limpia ${n} hongos o restos podridos`,
    baseTarget: 3,
    rewardNacar: 16,
    rewardPearls: 2,
  },
  BREED: {
    kind: 'BREED',
    title: () => 'Consigue el nacimiento de una cría',
    baseTarget: 1,
    rewardNacar: 30,
    rewardPearls: 4,
  },
  SCARE: {
    kind: 'SCARE',
    title: (n) => `Ahuyenta ${n} aves depredadoras`,
    baseTarget: 2,
    rewardNacar: 22,
    rewardPearls: 3,
  },
  BOND: {
    kind: 'BOND',
    title: () => 'Sube el vínculo de un cangrejo a un nuevo nivel',
    baseTarget: 1,
    rewardNacar: 20,
    rewardPearls: 3,
  },
  SHELL: {
    kind: 'SHELL',
    title: () => 'Entrega una caracola nueva a un ermitaño',
    baseTarget: 1,
    rewardNacar: 20,
    rewardPearls: 3,
  },
  HAPPY: {
    kind: 'HAPPY',
    title: (n) => `Mantén la felicidad media ≥ 70% durante ${n}s`,
    baseTarget: 40,
    rewardNacar: 22,
    rewardPearls: 3,
  },
};
