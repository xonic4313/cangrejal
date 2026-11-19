export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type ToolId = 'OBSERVE' | 'DIG' | 'FEED' | 'MIST' | 'PLANT' | 'DECOR';

export type FoodKind = 'DETRITUS' | 'MANGROVE_LEAF' | 'CALCIUM';

export type DecorKind = 'CORAL' | 'DECOR_ROCK' | 'SEAGRASS';

export type CrabSpecies =
  | 'FIDDLER'
  | 'LAND_RED'
  | 'HERMIT'
  | 'GHOST'
  | 'MANGROVE_TREE'
  | 'BLUE_ESTUARY'
  | 'DECORATOR'
  | 'COCONUT';

export type LifeStage = 'JUVENIL' | 'SUBADULTO' | 'ADULTO' | 'REPRODUCTOR';

export type CrabBehavior =
  | 'FORAGING'
  | 'WAVING'
  | 'COURTING'
  | 'SCUTTLING_HIDE'
  | 'CLIMBING_ROOTS'
  | 'DIGGING'
  | 'BURROWED_REST'
  | 'BURROWED_MOLTING'
  | 'EMERGING'
  | 'NAPPING'
  | 'SPARRING'
  | 'CARRIED';

export type Personality = 'AUDAZ' | 'TIMIDO' | 'CURIOSO' | 'PEREZOSO' | 'JUGUETON' | 'GLOTON';

export type EmoteKind = 'HEART' | 'ZZZ' | 'ALERT' | 'THIRST' | 'HUNGRY' | 'NOTE' | 'ANGRY' | 'STAR' | 'SAD';

export type QuestKind =
  | 'FEED'
  | 'PET'
  | 'CARRY'
  | 'MOLT'
  | 'TREASURE'
  | 'CLEAN'
  | 'BREED'
  | 'SCARE'
  | 'BOND'
  | 'SHELL'
  | 'HAPPY';

export interface Quest {
  id: string;
  kind: QuestKind;
  title: string;
  target: number;
  progress: number;
  rewardNacar: number;
  rewardPearls: number;
  done: boolean;
  doneTimer: number;
}

export interface CrabStats {
  foodsEaten: number;
  timesPetted: number;
  escapes: number;
  distance: number;
  timesCarried: number;
}

export interface MoldPatch {
  id: string;
  x: number;
  y: number;
  radius: number;
  age: number;
}

export interface Footprint {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface CrabRosterEntry {
  id: string;
  name: string;
  species: CrabSpecies;
  stage: LifeStage;
  sex: 'M' | 'F';
  personality: Personality;
  bond: number;
  health: number;
  happiness: number;
  needs: ('HAMBRE' | 'SED' | 'SALUD' | 'ATRAPADO' | 'MUDA' | 'CONCHA' | 'HONGO')[];
  burrowed: boolean;
  isFavorite: boolean;
}

export interface GameCounters {
  inspected: number;
  petted: number;
  carried: number;
  fed: number;
  misted: number;
  cleaned: number;
  dug: number;
}

export type TidePhase = 'MAREA_BAJA' | 'SOL_ALTO' | 'MAREA_CRECIENTE' | 'MAREA_ALTA';

export type WeatherType = 'DESPEJADO' | 'TORMENTA_VERANO' | 'MAREA_EXCEPCIONAL' | 'OLA_CALOR';

export type SeasonType = 'PRIMAVERA' | 'VERANO' | 'OTONO' | 'INVIERNO';

export type MapLevel = 1 | 2 | 3 | 4;

export type HabitatTier = 1 | 2 | 3 | 4;

export type EvolutionBranch = 'NONE' | 'ARMORED' | 'AMPHIBIOUS' | 'AGILE';
export type EvolutionFocus = 'AUTO' | 'ARMORED' | 'AMPHIBIOUS' | 'AGILE';
export type EvolutionTier = 0 | 1 | 2;

export type ShopItemId =
  | 'EXPAND_MAP'
  | 'ADOPT_GHOST'
  | 'ADOPT_MANGROVE'
  | 'ADOPT_BLUE'
  | 'ADOPT_DECORATOR'
  | 'ADOPT_COCONUT'
  | 'UPGRADE_SHOVEL'
  | 'MIST_SPRINKLER'
  | 'CALCIUM_ROCK'
  | 'AUTO_COLLECTOR'
  | 'BOOST_FRENZY'
  | 'BOOST_MOLT'
  | 'TIME_SKIP';

export interface RewardBottle {
  id: string;
  x: number;
  y: number;
  bobOffset: number;
  age: number;
  kind: 'PEARL_CHEST' | 'FRENZY_ELIXIR';
}

export interface Crab {
  id: string;
  name: string;
  species: CrabSpecies;
  sex: 'M' | 'F';
  stage: LifeStage;
  ageDays: number;
  growthProgress: number;
  moltCount: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  legPhase: number;
  wavePhase: number;
  hunger: number;
  hydration: number;
  calcium: number;
  health: number;
  happiness: number;
  waterDepth: number;
  wasInWater: boolean;
  softShellTimer: number;
  moltProgress: number;
  behavior: CrabBehavior;
  behaviorTimer: number;
  burrowId: string | null;
  targetX: number;
  targetY: number;
  breedCooldown: number;
  careCooldown: number;
  hitFlash: number;
  evolutionBranch: EvolutionBranch;
  evolutionTier: EvolutionTier;
  courtshipPartnerId: string | null;
  courtshipProgress: number;
  courtshipOriginX: number;
  courtshipOriginY: number;
  courtshipRole: 'LEAD' | 'PARTNER' | null;
  personality: Personality;
  sizeVar: number;
  tint: number;
  patternSeed: number;
  bond: number;
  favoriteFood: FoodKind;
  heading: number;
  emote: EmoteKind | null;
  emoteTimer: number;
  bornDay: number;
  parents: string | null;
  stats: CrabStats;
  isFavorite: boolean;
  z: number;
  vz: number;
  pauseTimer: number;
  stress: number;
  shellFit: number;
  decorLoad: number;
  sparPartnerId: string | null;
  alertCooldown: number;
  stepAccum: number;
  stepSide: number;
}

export type BurrowKind = 'REST' | 'MOLT' | 'TRAPPED' | 'ABANDONED';

export interface Burrow {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: BurrowKind;
  species: CrabSpecies;
  crabId: string | null;
  pellets: number;
  chimneyHeight: number;
  hasExuvia: boolean;
  moisture: number;
  sealProgress: number;
  disturbedCount: number;
  age: number;
}

export type HiddenRewardKind = 'CALCIUM_SHELL' | 'BURIED_DETRITUS' | 'DAMP_SPRING' | 'LOST_JUVENILE' | 'PEARL_NACAR';

export interface HiddenSpot {
  id: string;
  x: number;
  y: number;
  kind: HiddenRewardKind;
  clueType: 'GLINT' | 'BUBBLES' | 'DIMPLE';
  revealed: boolean;
}

export interface FoodItem {
  id: string;
  x: number;
  y: number;
  kind: FoodKind;
  amount: number;
  age: number;
  byPlayer?: boolean;
}

export interface MangroveNode {
  id: string;
  x: number;
  y: number;
  maturity: number;
  swayOffset: number;
  leafDropTimer: number;
  shakeTimer?: number;
  harvestCooldown?: number;
}

export interface CalciumRock {
  id: string;
  x: number;
  y: number;
  radius: number;
  interactCooldown?: number;
  pulseTimer?: number;
}

export interface DecorItem {
  id: string;
  x: number;
  y: number;
  kind: DecorKind;
  variant: number;
  swayOffset: number;
  radius: number;
  interactCooldown?: number;
  pulseTimer?: number;
}

export type TideFindKind = 'CONCH' | 'STARFISH' | 'DRIFTWOOD' | 'PEARL_OYSTER';

export interface TideFind {
  id: string;
  x: number;
  y: number;
  kind: TideFindKind;
  bobOffset: number;
  age: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface SandPellet {
  x: number;
  y: number;
  r: number;
  tone: number;
  alpha: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
}

export interface FloatingNote {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type PredatorSpecies = 'HERON' | 'GULL';
export type PredatorState = 'CRUISING' | 'CIRCLING' | 'DIVING' | 'LEAVING';

export interface PredatorShadow {
  active: boolean;
  species: PredatorSpecies;
  state: PredatorState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
  cooldown: number;
  targetCrabId: string | null;
  stateTimer: number;
  diveAltitude: number;
}

export interface SelectedInspect {
  type: 'CRAB' | 'BURROW';
  id: string;
  title: string;
  subtitle: string;
  details: { label: string; value: string; ratio?: number; tone?: 'normal' | 'warn' | 'good' }[];
  note: string;
  canCare?: boolean;
  canDig?: boolean;
  evolutionLabel?: string;
  crab?: {
    name: string;
    species: CrabSpecies;
    personality: Personality;
    personalityLabel: string;
    personalityDesc: string;
    bond: number;
    bondLabel: string;
    bondPerk: string;
    favoriteFoodLabel: string;
    isFavorite: boolean;
    biography: string[];
    careCooldown: number;
  };
}

export type CrabLogCategory =
  | 'DESCUBRIMIENTO'
  | 'MUDA'
  | 'EVOLUCION'
  | 'APAREAMIENTO'
  | 'TESORO'
  | 'RESCATE'
  | 'DEPREDADOR'
  | 'ECOSISTEMA'
  | 'DESPEDIDA';

export interface CrabLogEntry {
  id: string;
  day: number;
  tidePhase: TidePhase;
  category: CrabLogCategory;
  title: string;
  detail: string;
  species?: CrabSpecies;
  timestamp: number;
}

export interface EvolutionStats {
  focus: EvolutionFocus;
  unlockedNodes: string[];
  branchCounts: Record<'ARMORED' | 'AMPHIBIOUS' | 'AGILE', { tier1: number; tier2: number }>;
  eligibleForBoost: number;
}

export interface HudSnapshot {
  day: number;
  tidePhase: TidePhase;
  tideLevel: number;
  timeOfDay: number;
  season: SeasonType;
  seasonDay: number;
  weather: WeatherType;
  weatherTimer: number;
  mapLevel: MapLevel;
  habitatTier: HabitatTier;
  prestigeCycles: number;
  canAdvanceHabitat: boolean;
  habitatAdvanceCost: number;
  nacarMultiplier: number;
  difficultyMultiplier: number;
  crabCount: number;
  burrowedCount: number;
  speciesPresent: number;
  unlockedSpecies: CrabSpecies[];
  discoveredSpecies: CrabSpecies[];
  pendingUnlockSpecies: CrabSpecies | null;
  ecosystemHealth: number;
  happinessAvg: number;
  soilOxygen: number;
  decorCount: number;
  nacar: number;
  pearls: number;
  nacarPerMin: number;
  frenzyTimer: number;
  frenzyCooldown: number;
  moltBoostTimer: number;
  moltBoostCooldown: number;
  hasAutoCollector: boolean;
  shovelLevel: number;
  hasSprinkler: boolean;
  calciumRocks: number;
  excavationsDone: number;
  moltsCompleted: number;
  rescuedCount: number;
  predatorWarning: boolean;
  predatorAlertText: string | null;
  shadeCoverage: number;
  evolutionStats: EvolutionStats;
  selectedInspect: SelectedInspect | null;
  crabLog: CrabLogEntry[];
  victoryReached: boolean;
  freeMode: boolean;
  gameOverReason: string | null;
  roster: CrabRosterEntry[];
  quests: Quest[];
  counters: GameCounters;
  moldCount: number;
  rottenCount: number;
  timeScale: number;
  maxPopulation: number;
  carryingName: string | null;
}

export interface ShopItemState {
  cost: number;
  currency: 'NACAR' | 'PERLAS';
  disabled: boolean;
  label: string;
}
