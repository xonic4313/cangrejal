import type { CosmeticRarity, CrabAccessory, CrabAura, CrabSpecies, FoodKind, Personality, QuestKind } from './types';

export const RARITY_META: Record<
  CosmeticRarity,
  { label: string; colorHex: string; badgeBg: string; weight: number }
> = {
  COMUN: { label: 'Común', colorHex: '#CBD5E1', badgeBg: 'rgba(148, 163, 184, 0.16)', weight: 4.0 },
  RARO: { label: 'Raro', colorHex: '#67E8F9', badgeBg: 'rgba(56, 189, 248, 0.18)', weight: 2.5 },
  EPICO: { label: 'Épico', colorHex: '#C4B5FD', badgeBg: 'rgba(168, 85, 247, 0.22)', weight: 1.45 },
  LEGENDARIO: { label: 'Legendario', colorHex: '#FDE68A', badgeBg: 'rgba(245, 158, 11, 0.24)', weight: 0.85 },
};

export interface CrabGlazeOption {
  id: string;
  label: string;
  hex: string | null;
  rarity: CosmeticRarity;
}

export const CRAB_GLAZES: CrabGlazeOption[] = [
  { id: 'NATURAL', label: 'Natural', hex: null, rarity: 'COMUN' },
  { id: 'AQUA', label: 'Aguamarina', hex: '#67E8F9', rarity: 'COMUN' },
  { id: 'CORAL', label: 'Coral rosa', hex: '#F9A8D4', rarity: 'COMUN' },
  { id: 'JADE', label: 'Jade estelar', hex: '#6EE7B7', rarity: 'RARO' },
  { id: 'AMBER', label: 'Ámbar solar', hex: '#FDE68A', rarity: 'RARO' },
  { id: 'AMETHYST', label: 'Amatista', hex: '#C4B5FD', rarity: 'EPICO' },
  { id: 'SUNSET', label: 'Ocaso nacarado', hex: '#FDA4AF', rarity: 'LEGENDARIO' },
];

export function getGlazeIdByHex(hex: string | null): string {
  if (!hex) return 'NATURAL';
  return CRAB_GLAZES.find((g) => g.hex === hex)?.id ?? 'NATURAL';
}

export interface CrabAccessoryOption {
  id: CrabAccessory;
  label: string;
  desc: string;
  accentHex: string;
  rarity: CosmeticRarity;
}

export const CRAB_ACCESSORIES: CrabAccessoryOption[] = [
  { id: 'NONE', label: 'Sin ropa', desc: 'Aspecto natural', accentHex: '#94A3B8', rarity: 'COMUN' },
  { id: 'KELP_SCARF', label: 'Bufanda de alga', desc: 'Cinta suave de alga marina anudada al frente', accentHex: '#6EE7B7', rarity: 'COMUN' },
  { id: 'SEA_FLOWER', label: 'Flor de coral', desc: 'Pequeña anémona coralina en flor', accentHex: '#F9A8D4', rarity: 'COMUN' },
  { id: 'PIRATE_BANDANA', label: 'Pañuelo pirata', desc: 'Bandana carmesí con lazos costeros al viento', accentHex: '#F87171', rarity: 'RARO' },
  { id: 'MINI_LANTERN', label: 'Farolillo astral', desc: 'Brote luminoso flotante sobre el dorso', accentHex: '#67E8F9', rarity: 'RARO' },
  { id: 'STAR_CAPE', label: 'Estrella dorsal', desc: 'Estrella de mar nacarada sobre el escudo', accentHex: '#FDBA74', rarity: 'RARO' },
  { id: 'CAPTAIN_HAT', label: 'Gorro de capitán', desc: 'Visera azul marino con galón dorado de marea', accentHex: '#60A5FA', rarity: 'EPICO' },
  { id: 'MYSTIC_HORNS', label: 'Cuernos cristal', desc: 'Crestas translúcidas de prisma marino', accentHex: '#C4B5FD', rarity: 'EPICO' },
  { id: 'PEARL_CROWN', label: 'Corona de perla', desc: 'Diadema dorada con perla marina', accentHex: '#FDE68A', rarity: 'LEGENDARIO' },
  { id: 'SHELL_CLOAK', label: 'Capa de nácar', desc: 'Manto real irisado con broche de concha', accentHex: '#F9A8D4', rarity: 'LEGENDARIO' },
];

export interface CrabAuraOption {
  id: CrabAura;
  label: string;
  hex: string | null;
  sparkleHex: string | null;
  rarity: CosmeticRarity;
}

export const CRAB_AURAS: CrabAuraOption[] = [
  { id: 'NONE', label: 'Sin aura', hex: null, sparkleHex: null, rarity: 'COMUN' },
  { id: 'EMERALD_SEA', label: 'Destello jade', hex: '#6EE7B7', sparkleHex: '#D1FAE5', rarity: 'COMUN' },
  { id: 'CHERRY_TIDE', label: 'Brisa rosada', hex: '#FDA4AF', sparkleHex: '#FCE7F3', rarity: 'RARO' },
  { id: 'MOONLIGHT', label: 'Halo lunar', hex: '#BAE6FD', sparkleHex: '#E0F2FE', rarity: 'RARO' },
  { id: 'STARDUST', label: 'Polvo estelar', hex: '#FDE68A', sparkleHex: '#FEF9C3', rarity: 'EPICO' },
  { id: 'ABYSSAL', label: 'Abisal místico', hex: '#C084FC', sparkleHex: '#67E8F9', rarity: 'LEGENDARIO' },
];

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

export function getCrabMoodVoice(
  opts: {
    personality: Personality;
    bond: number;
    hunger: number;
    hydration: number;
    happiness: number;
    calcium: number;
    softShellTimer: number;
    waterDepth: number;
    behavior: string;
  },
  isTerrarium: boolean
): string {
  if (opts.behavior === 'CARRIED') {
    if (opts.personality === 'JUGUETON') return '¡Le encanta pasear en tu mano y mirar todo desde arriba!';
    if (opts.personality === 'TIMIDO' && opts.bond < 40) return 'Se encoge un poco; suéltalo con suavidad en la arena o el agua.';
    return 'Se deja llevar con calma entre tus dedos.';
  }
  if (opts.softShellTimer > 0) {
    return 'Su caparazón nuevo brilla tierno; agradece calma y un poco de calcio.';
  }
  if (opts.hunger < 30) {
    return opts.personality === 'GLOTON'
      ? '¡Busca con impaciencia algo rico para picar!'
      : 'Tiene hambre; agradecería un bocado cerca.';
  }
  if (opts.hydration < 30) {
    return 'Tiene las branquias secas; un rocío suave o un baño le vendrá genial.';
  }
  if (opts.waterDepth > 0) {
    return isTerrarium
      ? 'Flota tranquilo refrescando sus branquias en la poza.'
      : 'Disfruta del vaivén de la marea entre burbujas.';
  }
  if (opts.behavior === 'COURTING') {
    return 'Traza pasos rítmicos de cortejo con sus pinzas.';
  }
  if (opts.behavior === 'NAPPING') {
    return 'Descansa plácidamente al abrigo del sustrato.';
  }
  if (opts.bond >= 80) {
    return 'Te reconoce al instante y te sigue con absoluta confianza.';
  }
  if (opts.bond >= 60) {
    return 'Ya es tu amigo: si acercas el cursor se arrimará curioso.';
  }
  switch (opts.personality) {
    case 'AUDAZ':
      return 'Patrulla con paso firme y levanta la pinza al verte.';
    case 'TIMIDO':
      return opts.bond < 40
        ? 'Te observa desde lejos con sus pedúnculos; necesita paciencia.'
        : 'Ya no huye de ti y sale tranquilo a explorar.';
    case 'CURIOSO':
      return 'Investiga cada rincón y sigue los movimientos de tu mano.';
    case 'PEREZOSO':
      return 'Prefiere caminar sin prisas y tomar pequeñas siestas.';
    case 'JUGUETON':
      return 'Mueve las patas inquietas buscando chapotear o jugar.';
    case 'GLOTON':
      return 'Siempre rastreando el aroma de hojas frescas y algas.';
  }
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
