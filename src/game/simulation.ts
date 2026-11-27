import { soundEngine } from './audio';
import {
  ACHIEVEMENTS_CATALOG,
  EMPTY_ACHIEVEMENT_STATS,
  buildAchievementsSnapshot,
  countRareDiscovered,
  loadStoredAchievements,
  saveStoredAchievements,
} from './achievements';
import {
  computeArrivalVisualState,
  computeLocatePingVisual,
  getArrivalRingColor,
  selectArrivalSpot,
  shouldTriggerWildArrival,
} from './crabArrival';
import {
  type DailyMissionsState,
  advanceDailyMission,
  buildDailyMissionsSnapshot,
  createDailyMissionsState,
  rolloverDailyMissions,
  sanitizeDailyMissionsState,
} from './dailyMissions';
import {
  EVOLUTION_REORIENT_COST,
  getColonySynergyMultiplier,
  getColonySynergyPct,
  getEvolutionTierCost,
  pickMutationCandidate,
  type ActiveEvolutionBranch,
} from './evolutionTree';
import {
  EXPEDITION_BAITS,
  EXPEDITION_BIOMES,
  EXPEDITION_FIELD_NOTES_NACAR,
  EXPEDITION_RUSH_PEARL_COST,
  createInitialExpeditionState,
  generateCoastalSightingCandidates,
  generateExpeditionCandidates,
  getExpeditionTotalCost,
} from './expedition';
import {
  createBirthEventNotice,
  createCoastalSightingNotice,
  createEvolutionEventNotice,
  createPredatorEventNotice,
  createRescueBirthEventNotice,
  createWeatherEventNotice,
  pushSpecialEventNotice,
} from './specialEvents';
import {
  BOND_TIERS,
  CRAB_ACCESSORIES,
  CRAB_AURAS,
  CRAB_GLAZES,
  PERSONALITIES,
  PERSONALITY_INFO,
  QUEST_TEMPLATES,
  RARITY_META,
  SPECIES_FAVORITE_FOODS,
  getBondTier,
  getBondTierIndex,
  getCrabMoodVoice,
  getGlazeIdByHex,
} from './crabTraits';
import {
  SHOP_CATALOG,
  CRAB_NAMES_ES,
  DAYS_PER_SEASON,
  DECOR_LABELS,
  EVOLUTION_TREE,
  FOOD_LABELS,
  HABITAT_TIERS,
  MAP_LEVEL_INFO,
  SEASON_INFO,
  SEASON_ORDER,
  SPECIES_GUIDE,
  STAGE_LABELS,
  TERRARIUM_STYLES,
  TERRARIUM_STYLE_LIST,
  TERRARIUM_TIDE_LABELS,
  TERRARIUM_WEATHER_LABELS,
  TIDE_LABELS,
  WEATHER_LABELS,
} from './speciesInfo';
import type {
  AchievementId,
  AchievementStats,
  Burrow,
  CalciumRock,
  ChestItemCategory,
  ChestReward,
  CosmeticRarity,
  Crab,
  CrabAccessory,
  CrabArrivalSource,
  CrabAura,
  CrabLogCategory,
  CrabLogEntry,
  CrabRosterEntry,
  CrabSpecies,
  DailyMissionKind,
  DecorItem,
  DecorKind,
  EmoteKind,
  Footprint,
  GameCounters,
  HabitatMode,
  InventorySnapshot,
  MoldPatch,
  Quest,
  QuestKind,
  ShopItemState,
  SpecialEventNotice,
  EvolutionBranch,
  EvolutionFocus,
  EvolutionStats,
  EvolutionTier,
  ExpeditionBaitId,
  ExpeditionBiomeId,
  ExpeditionCandidate,
  ExpeditionState,
  FloatingNote,
  FoodItem,
  FoodKind,
  HabitatTier,
  HiddenSpot,
  HudSnapshot,
  LifeStage,
  MangroveNode,
  MapLevel,
  Particle,
  PredatorShadow,
  PredatorSpecies,
  RainStreak,
  RewardBottle,
  SandPellet,
  SeasonType,
  SelectedInspect,
  ShopItemId,
  StoredCrab,
  StoredCrabEntry,
  TerrariumStyleId,
  TideFind,
  TideFindKind,
  TidePhase,
  ToolId,
  WaterRipple,
  WeatherType,
} from './types';

const CRAB_LOG_STORAGE_KEY = 'cangrejal_crab_log_v1';
export const SAVE_STORAGE_KEY = 'cangrejal_save_v2';
const SAVE_VERSION = 2;
const PASSIVE_CYCLE_SEC = 10;

export function hasSavedGame(): boolean {
  try {
    return !!window.localStorage.getItem(SAVE_STORAGE_KEY);
  } catch {
    return false;
  }
}

export function clearSavedGame() {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const WORLD_W = 1280;
export const WORLD_H = 720;

const GRID_COLS = 32;
const GRID_ROWS = 18;
const CELL_W = WORLD_W / GRID_COLS;
const CELL_H = WORLD_H / GRID_ROWS;
const DAY_DURATION_SEC = 75;

interface MapBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface ZoneWorldState {
  elevation: number[];
  moisture: number[];
  oxygen: number[];
  biofilm: number[];
  craters: number[];
  mapLevel: MapLevel;
  crabs: Crab[];
  burrows: Burrow[];
  hiddenSpots: HiddenSpot[];
  foodItems: FoodItem[];
  tideFinds: TideFind[];
  mangroves: MangroveNode[];
  calciumRocks: CalciumRock[];
  decorItems: DecorItem[];
  moldPatches: MoldPatch[];
  pellets: SandPellet[];
  footprints: Footprint[];
}

const LEVEL_BOUNDS: Record<MapLevel, MapBounds> = {
  1: { minX: 280, maxX: 880, minY: 185, maxY: 548 },
  2: { minX: 195, maxX: 1095, minY: 112, maxY: 608 },
  3: { minX: 90, maxX: 1185, minY: 82, maxY: 635 },
  4: { minX: 54, maxX: 1226, minY: 62, maxY: 654 },
};

const BURROW_STYLE: Record<
  CrabSpecies,
  {
    moundFill: string;
    moundStroke: string;
    chimneyFill: string;
    pelletFill: string;
    burstColor: string;
    moundLabel: string;
  }
> = {
  FIDDLER: {
    moundFill: '#C2A374',
    moundStroke: '#6E5332',
    chimneyFill: '#9B7C53',
    pelletFill: '#D9C096',
    burstColor: '#D9C096',
    moundLabel: 'Montículo dorado con bolitas',
  },
  LAND_RED: {
    moundFill: '#8B5B44',
    moundStroke: '#4A2B1D',
    chimneyFill: '#6D4837',
    pelletFill: '#5E4032',
    burstColor: '#8B5B44',
    moundLabel: 'Chimenea de barro rojizo',
  },
  HERMIT: {
    moundFill: '#D4C5AA',
    moundStroke: '#806E53',
    chimneyFill: '#B6A589',
    pelletFill: '#F2ECE1',
    burstColor: '#E5D8C0',
    moundLabel: 'Borde de arena con conchilla',
  },
  GHOST: {
    moundFill: '#EADCC2',
    moundStroke: '#9E8B6A',
    chimneyFill: '#D9C8A9',
    pelletFill: '#F4EAD6',
    burstColor: '#EFE2C8',
    moundLabel: 'Abanico de arena pálida',
  },
  MANGROVE_TREE: {
    moundFill: '#5B6A47',
    moundStroke: '#2E3B21',
    chimneyFill: '#455436',
    pelletFill: '#7D8E5A',
    burstColor: '#697A50',
    moundLabel: 'Montículo de humus y hojarasca',
  },
  BLUE_ESTUARY: {
    moundFill: '#667985',
    moundStroke: '#364652',
    chimneyFill: '#51626E',
    pelletFill: '#8497A3',
    burstColor: '#768A96',
    moundLabel: 'Volcán de arcilla azulada',
  },
  DECORATOR: {
    moundFill: '#567D73',
    moundStroke: '#28453E',
    chimneyFill: '#3F635A',
    pelletFill: '#88B8AC',
    burstColor: '#5EEAD4',
    moundLabel: 'Camuflaje de esponjas y algas',
  },
  COCONUT: {
    moundFill: '#6A4C3E',
    moundStroke: '#3B251B',
    chimneyFill: '#54382B',
    pelletFill: '#9B755D',
    burstColor: '#A855F7',
    moundLabel: 'Guarida de fibras y raíces',
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function angleDelta(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function nextStage(stage: LifeStage): LifeStage | null {
  if (stage === 'JUVENIL') return 'SUBADULTO';
  if (stage === 'SUBADULTO') return 'ADULTO';
  if (stage === 'ADULTO') return 'REPRODUCTOR';
  return null;
}

function stageScale(stage: LifeStage): number {
  switch (stage) {
    case 'JUVENIL':
      return 0.68;
    case 'SUBADULTO':
      return 0.88;
    case 'ADULTO':
      return 1.1;
    case 'REPRODUCTOR':
      return 1.28;
  }
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const f = clamp(t, 0, 1);
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * f);
  const g = Math.round(g1 + (g2 - g1) * f);
  const b = Math.round(b1 + (b2 - b1) * f);
  return `rgb(${r}, ${g}, ${b})`;
}

function parseRgbaTuple(rgba: string): [number, number, number, number] {
  const nums = rgba.match(/[\d.]+/g);
  if (!nums || nums.length < 3) return [38, 122, 132, 0.7];
  return [
    Number(nums[0]),
    Number(nums[1]),
    Number(nums[2]),
    nums.length >= 4 ? Number(nums[3]) : 1,
  ];
}

function lerpRgbaStr(rgbaA: string, rgbaB: string, t: number): string {
  const f = clamp(t, 0, 1);
  const [r1, g1, b1, a1] = parseRgbaTuple(rgbaA);
  const [r2, g2, b2, a2] = parseRgbaTuple(rgbaB);
  const r = Math.round(r1 + (r2 - r1) * f);
  const g = Math.round(g1 + (g2 - g1) * f);
  const b = Math.round(b1 + (b2 - b1) * f);
  const a = (a1 + (a2 - a1) * f).toFixed(3);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export class CrabEcosystemEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private terrainCanvas: HTMLCanvasElement;
  private terrainCtx: CanvasRenderingContext2D;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = true;
  private renderEnabled = true;
  private lastRenderedAt = 0;

  private viewScale = 1;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  private dpr = 1;

  // Player tool & pointer state
  public activeTool: ToolId = 'OBSERVE';
  public activeFoodKind: FoodKind = 'DETRITUS';
  public activeDecorKind: DecorKind = 'CORAL';
  private pointerX = WORLD_W * 0.5;
  private pointerY = WORLD_H * 0.5;
  private pointerInside = false;
  private pointerDown = false;
  private dragMistTimer = 0;
  private splashSoundCooldown = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;

  // Terrain grid
  private elevation: Float32Array = new Float32Array(GRID_COLS * GRID_ROWS);
  private moisture: Float32Array = new Float32Array(GRID_COLS * GRID_ROWS);
  private oxygen: Float32Array = new Float32Array(GRID_COLS * GRID_ROWS);
  private biofilm: Float32Array = new Float32Array(GRID_COLS * GRID_ROWS);
  private craters: Float32Array = new Float32Array(GRID_COLS * GRID_ROWS);

  // World entities
  private crabs: Crab[] = [];
  private burrows: Burrow[] = [];
  private hiddenSpots: HiddenSpot[] = [];
  private foodItems: FoodItem[] = [];
  private tideFinds: TideFind[] = [];
  private tideFindSpawnTimer = 9;
  private rewardBottles: RewardBottle[] = [];
  private bottleSpawnTimer = 18;
  private mangroves: MangroveNode[] = [];
  private calciumRocks: CalciumRock[] = [];
  private decorItems: DecorItem[] = [];
  private waterRipples: WaterRipple[] = [];
  private sandTapRipples: { x: number; y: number; life: number; maxLife: number; color: string }[] = [];
  private marineFish: { x: number; y: number; vx: number; vy: number; phase: number; size: number }[] = [];
  private pellets: SandPellet[] = [];
  private particles: Particle[] = [];
  private rainStreaks: RainStreak[] = [];
  private notes: FloatingNote[] = [];
  private lastWakeX = 0;
  private lastWakeY = 0;
  private dragSplashCooldown = 0;
  private hoveredHint: { x: number; y: number; r: number; label: string; color: string } | null = null;
  private predator: PredatorShadow = {
    active: false,
    species: 'HERON',
    state: 'CRUISING',
    targetCrabId: null,
    x: -200,
    y: 220,
    vx: 155,
    vy: 35,
    wingPhase: 0,
    stateTimer: 0,
    diveAltitude: 1,
    cooldown: 28,
  };

  // Cycle, weather, map expansion & Play Store-style dual economy
  private day = 1;
  private timeOfDay = 0.08;
  private tideLevel = 0.16;
  private weather: WeatherType = 'DESPEJADO';
  private weatherTimer = 24;
  private lightningFlash = 0;
  private mapLevel: MapLevel = 1;
  private habitatTier: HabitatTier = 1;
  private prestigeCycles = 0;
  private evolutionFocus: EvolutionFocus = 'AUTO';
  private unlockedEvolutionNodes: Set<string> = new Set();
  private discoveredSpecies: Set<CrabSpecies> = new Set(['FIDDLER', 'LAND_RED', 'HERMIT']);
  private pendingUnlockSpecies: CrabSpecies | null = null;

  private nacar = 65;
  private pearls = 10;
  private passiveHarvestTimer = 0;
  private passiveNoteTick = 0;
  private frenzyTimer = 0;
  private frenzyCooldown = 0;
  private moltBoostTimer = 0;
  private moltBoostCooldown = 0;
  private hasAutoCollector = false;
  private autoCollectorTimer = 5;
  private shovelLevel = 1;
  private hasSprinkler = false;
  private sprinklerTimer = 0;

  private excavationsDone = 0;
  private moltsCompleted = 0;
  private rescuedCount = 0;
  private selectedId: string | null = null;
  private selectedType: 'CRAB' | 'BURROW' | null = null;
  private crabLog: CrabLogEntry[] = [];
  private victoryReached = false;
  private freeMode = false;
  private gameOverReason: string | null = null;
  private hudThrottle = 0;
  private nameCounter = 0;

  // Individuality, challenge & quality-of-life systems
  private footprints: Footprint[] = [];
  private moldPatches: MoldPatch[] = [];
  private moldCheckTimer = 6;
  private quests: Quest[] = [];
  private dailyMissionsState: DailyMissionsState = createDailyMissionsState(1);
  private happyStreak = 0;
  private counters: GameCounters = { inspected: 0, petted: 0, carried: 0, fed: 0, misted: 0, cleaned: 0, dug: 0 };
  public timeScale = 1;
  private carriedCrabId: string | null = null;
  private pendingGrab: { crabId: string; startX: number; startY: number; wasSelected: boolean } | null = null;
  private pointerVX = 0;
  private pointerVY = 0;
  private lastPointerT = 0;
  private locatePing: { x: number; y: number; life: number; maxLife: number } | null = null;
  private autosaveTimer = 20;

  // Active habitat view (Terrarium vs Open Beach) + persistent background zone
  private activeHabitat: HabitatMode = 'TERRARIUM';
  private inactiveZones: Partial<Record<HabitatMode, ZoneWorldState>> = {};

  // Chests, cosmetics & sanctuary inventory (crabs, clothes/skins, terrariums)
  private chestsAvailable = 2;
  private unlockedGlazes: Set<string> = new Set(['NATURAL']);
  private unlockedAccessories: Set<CrabAccessory> = new Set(['NONE']);
  private unlockedAuras: Set<CrabAura> = new Set(['NONE']);
  private unlockedTerrariums: Set<TerrariumStyleId> = new Set([
    'CLASSIC_WOOD',
    'SLATE_GROTTO',
    'BOTANIC_OAK',
    'MOON_REEF',
    'CORAL_PALACE',
  ]);
  private activeTerrariumStyle: TerrariumStyleId = 'CLASSIC_WOOD';
  private storedCrabs: StoredCrab[] = [];
  private pendingChestReward: ChestReward | null = null;
  private gameTime = 0;
  private wildArrivalTimer = 54;
  private expeditionState: ExpeditionState = createInitialExpeditionState();
  private achievementStats: AchievementStats = { ...EMPTY_ACHIEVEMENT_STATS };
  private unlockedAchievements: Record<string, number> = {};
  private recentAchievementUnlock: { id: AchievementId; title: string; rewardPearls: number } | null = null;
  private recentAchievementTimer = 0;
  private specialEvents: SpecialEventNotice[] = [];

  // Touch support (Android): long-press emulates the right-click "guide crab" action
  private isTouchDevice = false;
  private longPressTimer = 0;
  private longPressFired = false;
  private longPressStart = { x: 0, y: 0 };

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onVictory: (snapshot: HudSnapshot) => void;
  private onGameOver: (snapshot: HudSnapshot) => void;

  constructor(
    canvas: HTMLCanvasElement,
    callbacks: {
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onVictory: (snapshot: HudSnapshot) => void;
      onGameOver: (snapshot: HudSnapshot) => void;
    }
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D context available');
    this.ctx = context;

    this.terrainCanvas = document.createElement('canvas');
    this.terrainCanvas.width = WORLD_W;
    this.terrainCanvas.height = WORLD_H;
    const tCtx = this.terrainCanvas.getContext('2d');
    if (!tCtx) throw new Error('No terrain 2D context');
    this.terrainCtx = tCtx;

    this.onHudUpdate = callbacks.onHudUpdate;
    this.onVictory = callbacks.onVictory;
    this.onGameOver = callbacks.onGameOver;

    this.isTouchDevice =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

    this.loadStoredLog();
    this.loadAchievementsFromStorage();
    this.resetWorld(false);
    this.resize();
  }

  public setTouchDevice(isTouch: boolean) {
    this.isTouchDevice = isTouch;
  }

  private loadStoredLog() {
    try {
      const raw = window.localStorage.getItem(CRAB_LOG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.crabLog = parsed.slice(0, 120);
        }
      }
    } catch {
      this.crabLog = [];
    }
  }

  private saveStoredLog() {
    try {
      window.localStorage.setItem(CRAB_LOG_STORAGE_KEY, JSON.stringify(this.crabLog.slice(0, 120)));
    } catch {
      // Ignore storage quota errors
    }
  }

  public clearCrabLog() {
    this.crabLog = [];
    this.saveStoredLog();
    this.emitHud();
  }

  private recordLog(
    category: CrabLogCategory,
    title: string,
    detail: string,
    species?: CrabSpecies
  ) {
    const entry: CrabLogEntry = {
      id: uid('log'),
      day: this.day,
      tidePhase: this.getTidePhase(),
      category,
      title,
      detail,
      species,
      timestamp: Date.now(),
    };
    this.crabLog = [entry, ...this.crabLog].slice(0, 120);
    this.saveStoredLog();
  }

  private pushSpecialEvent(notice: SpecialEventNotice | null) {
    this.specialEvents = pushSpecialEventNotice(this.specialEvents, notice);
  }

  private loadAchievementsFromStorage() {
    const stored = loadStoredAchievements();
    this.achievementStats = stored.stats;
    this.unlockedAchievements = stored.unlocked;
  }

  private persistAchievements() {
    saveStoredAchievements({
      stats: this.achievementStats,
      unlocked: this.unlockedAchievements,
    });
  }

  private syncAchievementStats(includeLiveEcoHealth: boolean) {
    let changed = false;
    const bump = <K extends keyof AchievementStats>(key: K, val: number) => {
      const clean = Math.max(0, Math.round(val));
      if (clean > this.achievementStats[key]) {
        this.achievementStats[key] = clean;
        changed = true;
      }
    };

    bump('totalMolts', this.moltsCompleted);
    bump('rareSpeciesDiscovered', countRareDiscovered(this.discoveredSpecies));
    bump('totalSpeciesDiscovered', this.discoveredSpecies.size);
    bump('totalRescues', this.rescuedCount);
    bump('totalExcavations', this.excavationsDone);
    bump('evolutionNodesCount', this.unlockedEvolutionNodes.size);
    bump('maxHabitatTier', this.habitatTier);

    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const allCrabs = [...this.crabs, ...(this.inactiveZones[otherMode]?.crabs ?? [])];
    if (allCrabs.length > 0) {
      let bestBond = 0;
      for (const c of allCrabs) {
        if (c.bond > bestBond) bestBond = c.bond;
      }
      bump('maxBond', bestBond);
    }
    if (this.activeHabitat === 'BEACH') {
      bump('maxHabitatTier', 4);
    }

    if (includeLiveEcoHealth && this.gameTime > 0.5) {
      bump('maxEcosystemHealth', this.computeEcoHealth());
    }

    return changed;
  }

  private evaluateAchievements(allowUnlock = true) {
    const statsChanged = this.syncAchievementStats(allowUnlock);
    if (!allowUnlock) return;

    let unlockedAny = false;
    for (const def of ACHIEVEMENTS_CATALOG) {
      if (this.unlockedAchievements[def.id] !== undefined) continue;
      if (def.getValue(this.achievementStats) >= def.target) {
        this.unlockedAchievements[def.id] = Date.now();
        const pearlGain = this.grantPearls(def.rewardPearls);
        this.recentAchievementUnlock = {
          id: def.id,
          title: def.title,
          rewardPearls: pearlGain,
        };
        this.recentAchievementTimer = 5.5;
        soundEngine.playDiscovery();
        this.spawnNote(
          WORLD_W * 0.5,
          92,
          `¡Logro desbloqueado: ${def.title}! (+${pearlGain} Perlas)`,
          '#FDE68A'
        );
        this.recordLog(
          'LOGRO',
          `Logro: ${def.title}`,
          `${def.description} (+${pearlGain} Perlas).`
        );
        unlockedAny = true;
      }
    }

    if (statsChanged || unlockedAny) {
      this.persistAchievements();
      if (unlockedAny) this.emitHud();
    }
  }

  private allTerrariumIds(): Set<TerrariumStyleId> {
    return new Set(['CLASSIC_WOOD', 'SLATE_GROTTO', 'BOTANIC_OAK', 'MOON_REEF', 'CORAL_PALACE']);
  }

  public resetWorld(recordStart = true, preservePrestige = false) {
    if (!preservePrestige) {
      this.habitatTier = 1;
      this.prestigeCycles = 0;
      this.evolutionFocus = 'AUTO';
      this.unlockedEvolutionNodes.clear();
      this.discoveredSpecies = new Set(['FIDDLER', 'LAND_RED', 'HERMIT']);
      this.pendingUnlockSpecies = null;
      this.pearls = 10;
      this.hasAutoCollector = false;
      this.chestsAvailable = 2;
      this.unlockedGlazes = new Set(['NATURAL']);
      this.unlockedAccessories = new Set(['NONE']);
      this.unlockedAuras = new Set(['NONE']);
      this.unlockedTerrariums = this.allTerrariumIds();
      this.activeTerrariumStyle = 'CLASSIC_WOOD';
      this.storedCrabs = [];
      this.pendingChestReward = null;
    } else {
      this.unlockedTerrariums = this.allTerrariumIds();
      this.pendingChestReward = null;
    }

    this.day = 1;
    this.timeOfDay = 0.08;
    this.tideLevel = 0.16;
    this.weather = 'DESPEJADO';
    this.weatherTimer = 22;
    this.lightningFlash = 0;
    this.mapLevel = 1;

    this.nacar = 65 + (this.habitatTier - 1) * 20;
    this.passiveHarvestTimer = 0;
    this.passiveNoteTick = 0;
    this.frenzyTimer = 0;
    this.frenzyCooldown = 0;
    this.moltBoostTimer = 0;
    this.moltBoostCooldown = 0;
    this.autoCollectorTimer = 5;
    this.shovelLevel = 1;
    this.hasSprinkler = false;
    this.sprinklerTimer = 0;
    this.rewardBottles = [];
    this.bottleSpawnTimer = 16;

    this.excavationsDone = 0;
    this.moltsCompleted = 0;
    this.rescuedCount = 0;
    this.selectedId = null;
    this.selectedType = null;
    this.victoryReached = false;
    this.freeMode = false;
    this.gameOverReason = null;
    this.nameCounter = Math.floor(Math.random() * CRAB_NAMES_ES.length);

    this.quests = [];
    this.dailyMissionsState = createDailyMissionsState(this.day);
    this.happyStreak = 0;
    this.carriedCrabId = null;
    this.pendingGrab = null;
    this.locatePing = null;
    this.autosaveTimer = 20;
    if (!preservePrestige) {
      this.counters = { inspected: 0, petted: 0, carried: 0, fed: 0, misted: 0, cleaned: 0, dug: 0 };
    }

    this.waterRipples = [];
    this.sandTapRipples = [];
    this.marineFish = [];
    this.particles = [];
    this.rainStreaks = [];
    this.notes = [];
    this.splashSoundCooldown = 0;
    this.dragSplashCooldown = 0;
    this.hoveredHint = null;
    this.inactiveZones = {};
    this.wildArrivalTimer = 54;
    this.expeditionState = createInitialExpeditionState();
    this.specialEvents = [];

    for (let i = 0; i < 110; i++) {
      this.rainStreaks.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        len: randRange(14, 28),
        speed: randRange(520, 760),
      });
    }

    this.predator = {
      active: false,
      species: 'HERON',
      state: 'CRUISING',
      targetCrabId: null,
      x: -220,
      y: 220,
      vx: 165,
      vy: 30,
      wingPhase: 0,
      stateTimer: 0,
      diveAltitude: 1,
      cooldown: 28,
    };

    // Build both persistent zones: spacious Beach Mode + intimate Terrarium Mode
    this.populateZoneWorld('BEACH');
    this.inactiveZones.BEACH = this.captureZoneState();

    this.populateZoneWorld('TERRARIUM');
    this.syncMarineFishToMode();

    for (let i = 0; i < 3; i++) this.addQuest();

    if (recordStart) {
      const habInfo = HABITAT_TIERS[this.habitatTier];
      this.recordLog(
        'ECOSISTEMA',
        preservePrestige
          ? `Mudanza a ${habInfo.name} (Ciclo ${this.prestigeCycles + 1})`
          : `Inicio en ${habInfo.name}`,
        preservePrestige
          ? `Colonia trasladada con multiplicador permanente ×${this.getNacarMultiplier().toFixed(2)} de nácar. Alterna entre Terrario y Playa cuando quieras.`
          : '4 compañeros en tu Terrario inicial (máx. 5) y 6 cangrejos libres en la Playa (máx. 12). Muévelos entre ambos mundos cuando quieras.'
      );
    }

    this.resize();
    this.emitHud();
  }

  private populateZoneWorld(mode: HabitatMode) {
    this.activeHabitat = mode;
    this.mapLevel = 1;
    this.crabs = [];
    this.burrows = [];
    this.hiddenSpots = [];
    this.foodItems = [];
    this.tideFinds = [];
    this.tideFindSpawnTimer = 9;
    this.mangroves = [];
    this.calciumRocks = [];
    this.decorItems = [];
    this.moldPatches = [];
    this.pellets = [];
    this.footprints = [];

    this.initTerrain();
    this.paintBaseTerrain();

    const pool = this.getTerrariumPool();
    if (this.marineFish.length === 0) {
      for (let i = 0; i < 9; i++) {
        this.marineFish.push({
          x: mode === 'TERRARIUM'
            ? pool.cx + randRange(-pool.rx * 0.55, pool.rx * 0.55)
            : randRange(WORLD_W * 0.58, WORLD_W - 40),
          y: mode === 'TERRARIUM'
            ? pool.cy + randRange(-pool.ry * 0.5, pool.ry * 0.5)
            : randRange(WORLD_H * 0.42, WORLD_H - 36),
          vx: randRange(-26, 26),
          vy: randRange(-18, 18),
          phase: Math.random() * Math.PI * 2,
          size: randRange(4.2, 6.8),
        });
      }
    }

    const mangrovePositions =
      mode === 'TERRARIUM'
        ? [
            { x: 330, y: 245, mat: 0.9 },
            { x: 345, y: 425, mat: 0.85 },
          ]
        : [
            { x: 295, y: 230, mat: 0.95 },
            { x: 395, y: 205, mat: 0.88 },
            { x: 310, y: 420, mat: 0.9 },
          ];
    for (const mp of mangrovePositions) {
      this.mangroves.push({
        id: uid('mng'),
        x: mp.x,
        y: mp.y,
        maturity: mp.mat,
        swayOffset: Math.random() * Math.PI * 2,
        leafDropTimer: randRange(8, 18),
      });
    }

    this.decorItems.push(
      {
        id: uid('dcr'),
        x: mode === 'TERRARIUM' ? pool.cx - 12 : 705,
        y: mode === 'TERRARIUM' ? pool.cy - 4 : 445,
        kind: 'SEAGRASS',
        variant: 0,
        swayOffset: 0.7,
        radius: 20,
      },
      {
        id: uid('dcr'),
        x: mode === 'TERRARIUM' ? 535 : 565,
        y: mode === 'TERRARIUM' ? 470 : 485,
        kind: 'DECOR_ROCK',
        variant: 1,
        swayOffset: 1.9,
        radius: 18,
      }
    );

    this.spawnTideFind();
    this.spawnTideFind();

    if (mode === 'TERRARIUM') {
      // Intimate terrarium starter colony: 4 unique crabs (2 surface + 2 burrowed, cap 5)
      const starters: { species: CrabSpecies; sex: 'M' | 'F'; stage: LifeStage; x: number; y: number }[] = [
        { species: 'FIDDLER', sex: 'M', stage: 'ADULTO', x: 525, y: 318 },
        { species: 'HERMIT', sex: 'M', stage: 'SUBADULTO', x: 488, y: 472 },
      ];
      for (const s of starters) {
        this.crabs.push(this.createCrab(s.species, s.sex, s.stage, s.x, s.y));
      }

      const trappedCrab = this.createCrab('FIDDLER', 'F', 'SUBADULTO', 465, 240);
      trappedCrab.behavior = 'BURROWED_REST';
      trappedCrab.hydration = 46;
      const trappedBurrow: Burrow = {
        id: uid('brw'),
        x: 465,
        y: 240,
        radius: 17,
        kind: 'TRAPPED',
        species: 'FIDDLER',
        crabId: trappedCrab.id,
        pellets: 7,
        chimneyHeight: 0,
        hasExuvia: false,
        moisture: 0.18,
        sealProgress: 1,
        disturbedCount: 0,
        age: 12,
      };
      trappedCrab.burrowId = trappedBurrow.id;
      this.crabs.push(trappedCrab);
      this.burrows.push(trappedBurrow);

      const moltingCrab = this.createCrab('LAND_RED', 'M', 'SUBADULTO', 370, 355);
      moltingCrab.behavior = 'BURROWED_MOLTING';
      moltingCrab.moltProgress = 0.65;
      const moltBurrow: Burrow = {
        id: uid('brw'),
        x: 370,
        y: 355,
        radius: 20,
        kind: 'MOLT',
        species: 'LAND_RED',
        crabId: moltingCrab.id,
        pellets: 5,
        chimneyHeight: 11,
        hasExuvia: false,
        moisture: 0.65,
        sealProgress: 1,
        disturbedCount: 0,
        age: 18,
      };
      moltingCrab.burrowId = moltBurrow.id;
      this.crabs.push(moltingCrab);
      this.burrows.push(moltBurrow);
    } else {
      // Spacious Beach colony: 6 crabs (4 surface + 2 burrowed, cap 12+)
      const beachStarters: { species: CrabSpecies; sex: 'M' | 'F'; stage: LifeStage; x: number; y: number }[] = [
        { species: 'FIDDLER', sex: 'M', stage: 'ADULTO', x: 520, y: 315 },
        { species: 'FIDDLER', sex: 'F', stage: 'ADULTO', x: 590, y: 375 },
        { species: 'LAND_RED', sex: 'F', stage: 'ADULTO', x: 385, y: 290 },
        { species: 'HERMIT', sex: 'M', stage: 'SUBADULTO', x: 495, y: 495 },
      ];
      for (const s of beachStarters) {
        this.crabs.push(this.createCrab(s.species, s.sex, s.stage, s.x, s.y));
      }

      const trappedBeach = this.createCrab('LAND_RED', 'M', 'SUBADULTO', 440, 225);
      trappedBeach.behavior = 'BURROWED_REST';
      trappedBeach.hydration = 48;
      const trappedBeachBurrow: Burrow = {
        id: uid('brw'),
        x: 440,
        y: 225,
        radius: 18,
        kind: 'TRAPPED',
        species: 'LAND_RED',
        crabId: trappedBeach.id,
        pellets: 6,
        chimneyHeight: 9,
        hasExuvia: false,
        moisture: 0.2,
        sealProgress: 1,
        disturbedCount: 0,
        age: 10,
      };
      trappedBeach.burrowId = trappedBeachBurrow.id;
      this.crabs.push(trappedBeach);
      this.burrows.push(trappedBeachBurrow);

      const moltBeach = this.createCrab('HERMIT', 'F', 'SUBADULTO', 355, 360);
      moltBeach.behavior = 'BURROWED_MOLTING';
      moltBeach.moltProgress = 0.52;
      const moltBeachBurrow: Burrow = {
        id: uid('brw'),
        x: 355,
        y: 360,
        radius: 18,
        kind: 'MOLT',
        species: 'HERMIT',
        crabId: moltBeach.id,
        pellets: 4,
        chimneyHeight: 0,
        hasExuvia: false,
        moisture: 0.62,
        sealProgress: 1,
        disturbedCount: 0,
        age: 14,
      };
      moltBeach.burrowId = moltBeachBurrow.id;
      this.crabs.push(moltBeach);
      this.burrows.push(moltBeachBurrow);
    }

    this.foodItems.push(
      { id: uid('fd'), x: 560, y: 345, kind: 'DETRITUS', amount: 1, age: 0 },
      { id: uid('fd'), x: 375, y: 315, kind: 'MANGROVE_LEAF', amount: 1, age: 0 },
      { id: uid('fd'), x: 515, y: 475, kind: 'CALCIUM', amount: 1, age: 0 }
    );

    for (let i = 0; i < 6; i++) {
      this.spawnHiddenSpot();
    }

    const starterHermit = this.crabs.find((c) => c.species === 'HERMIT' && c.stage === 'SUBADULTO');
    if (starterHermit) starterHermit.shellFit = 0.42;
  }

  private captureZoneState(): ZoneWorldState {
    return {
      elevation: Array.from(this.elevation),
      moisture: Array.from(this.moisture),
      oxygen: Array.from(this.oxygen),
      biofilm: Array.from(this.biofilm),
      craters: Array.from(this.craters),
      mapLevel: this.mapLevel,
      crabs: this.crabs.map((c) => ({
        ...c,
        behavior: c.behavior === 'CARRIED' || c.behavior === 'SPARRING' ? 'FORAGING' : c.behavior,
        sparPartnerId: null,
        courtshipPartnerId: c.behavior === 'COURTING' ? c.courtshipPartnerId : null,
      })),
      burrows: this.burrows.map((b) => ({ ...b })),
      hiddenSpots: this.hiddenSpots.map((h) => ({ ...h })),
      foodItems: this.foodItems.map((f) => ({ ...f })),
      tideFinds: this.tideFinds.map((t) => ({ ...t })),
      mangroves: this.mangroves.map((m) => ({ ...m })),
      calciumRocks: this.calciumRocks.map((r) => ({ ...r })),
      decorItems: this.decorItems.map((d) => ({ ...d })),
      moldPatches: this.moldPatches.map((m) => ({ ...m })),
      pellets: this.pellets.map((p) => ({ ...p })),
      footprints: this.footprints.map((f) => ({ ...f })),
    };
  }

  private restoreZoneState(z: ZoneWorldState) {
    const restoreArr = (target: Float32Array, src: number[]) => {
      if (Array.isArray(src) && src.length === target.length) target.set(src);
    };
    restoreArr(this.elevation, z.elevation);
    restoreArr(this.moisture, z.moisture);
    restoreArr(this.oxygen, z.oxygen);
    restoreArr(this.biofilm, z.biofilm);
    restoreArr(this.craters, z.craters);
    this.mapLevel = z.mapLevel ?? 1;
    this.crabs = (z.crabs ?? []).map((cr) => ({
      ...cr,
      customGlaze: cr.customGlaze ?? null,
      customAccessory: cr.customAccessory ?? 'NONE',
      customAura: cr.customAura ?? 'NONE',
      submersion: cr.submersion ?? (cr.waterDepth > 0 ? clamp(0.35 + cr.waterDepth * 0.65, 0.35, 1) : 0),
      wetTimer: cr.wetTimer ?? (cr.waterDepth > 0 ? 4 : 0),
      swimPhase: cr.swimPhase ?? randRange(0, Math.PI * 2),
      waterPitch: cr.waterPitch ?? 0,
      entrySplashCd: 0,
    }));
    this.burrows = z.burrows ?? [];
    this.hiddenSpots = z.hiddenSpots ?? [];
    this.foodItems = z.foodItems ?? [];
    this.tideFinds = z.tideFinds ?? [];
    this.mangroves = z.mangroves ?? [];
    this.calciumRocks = z.calciumRocks ?? [];
    this.decorItems = z.decorItems ?? [];
    this.moldPatches = z.moldPatches ?? [];
    this.pellets = z.pellets ?? [];
    this.footprints = z.footprints ?? [];
    this.paintBaseTerrain();
    this.syncMarineFishToMode();
  }

  private syncMarineFishToMode() {
    const terrarium = this.isTerrariumMode();
    const pool = this.getTerrariumPool();
    for (const fish of this.marineFish) {
      fish.x = terrarium
        ? pool.cx + randRange(-pool.rx * 0.5, pool.rx * 0.5)
        : randRange(WORLD_W * 0.58, WORLD_W - 40);
      fish.y = terrarium
        ? pool.cy + randRange(-pool.ry * 0.5, pool.ry * 0.5)
        : randRange(WORLD_H * 0.42, WORLD_H - 36);
    }
  }

  public switchHabitatMode(target: HabitatMode): { ok: boolean; message: string } {
    if (this.activeHabitat === target) {
      this.resize();
      this.emitHud();
      return { ok: true, message: target === 'TERRARIUM' ? 'Ya estás en el Terrario.' : 'Ya estás en la Playa.' };
    }

    if (this.carriedCrabId) this.dropCarried();
    this.pendingGrab = null;
    this.selectedId = null;
    this.selectedType = null;
    this.hoveredHint = null;
    this.waterRipples = [];
    this.sandTapRipples = [];
    this.particles = [];
    this.notes = [];
    this.rewardBottles = [];
    this.predator.active = false;
    this.predator.targetCrabId = null;

    this.inactiveZones[this.activeHabitat] = this.captureZoneState();
    this.activeHabitat = target;

    const existing = this.inactiveZones[target];
    if (existing) {
      delete this.inactiveZones[target];
      this.restoreZoneState(existing);
    } else {
      this.populateZoneWorld(target);
    }

    if (target === 'BEACH') {
      this.achievementStats.maxHabitatTier = Math.max(this.achievementStats.maxHabitatTier, 4);
    }

    this.resize();
    soundEngine.playExpandMap();
    this.spawnNote(
      WORLD_W * 0.5,
      110,
      target === 'TERRARIUM'
        ? `Modo Terrario · ${this.crabs.length}/${this.getMaxPopulation()} cangrejos`
        : `Modo Playa · ${this.crabs.length}/${this.getMaxPopulation()} cangrejos`,
      target === 'TERRARIUM' ? '#FDE68A' : '#67E8F9'
    );
    this.evaluateAchievements(true);
    this.saveGame();
    this.emitHud();
    return {
      ok: true,
      message: target === 'TERRARIUM' ? 'Cambiaste al Terrario.' : 'Cambiaste a la Playa.',
    };
  }

  private isTerrariumMode(): boolean {
    return this.activeHabitat === 'TERRARIUM';
  }

  public getMaxPopulationFor(mode: HabitatMode, mapLv?: MapLevel): number {
    const lv =
      mapLv ??
      (mode === this.activeHabitat ? this.mapLevel : (this.inactiveZones[mode]?.mapLevel ?? 1));
    if (mode === 'TERRARIUM') {
      // Strictly compact Terrarium capacity: 5 -> 6 -> 7 -> 8
      return 4 + lv;
    }
    // Spacious Beach capacity: starts at 12 (Lv1), scales to 14 -> 16 -> 18 (+2 per tier)
    return 10 + lv * 2 + (this.habitatTier - 1) * 2;
  }

  private getTerrariumPool(): { cx: number; cy: number; rx: number; ry: number } {
    const b = this.getCurrentBounds();
    const rx = clamp((b.maxX - b.minX) * 0.2, 78, 185);
    const ry = clamp((b.maxY - b.minY) * 0.22, 58, 138);
    return {
      cx: b.maxX - rx - 22,
      cy: b.maxY - ry - 20,
      rx,
      ry,
    };
  }

  private getBoundsFor(mode: HabitatMode, level: MapLevel): MapBounds {
    const base = LEVEL_BOUNDS[level];
    if (level === 1) {
      if (mode === 'TERRARIUM') {
        return { minX: 295, maxX: 865, minY: 192, maxY: 542 };
      }
      return { minX: 235, maxX: 965, minY: 162, maxY: 572 };
    }
    if (mode === 'BEACH' && level === 4) {
      return { minX: 48, maxX: 1232, minY: 54, maxY: 672 };
    }
    return base;
  }

  private getCurrentBounds(): MapBounds {
    return this.getBoundsFor(this.activeHabitat, this.mapLevel);
  }

  public getNacarMultiplier(): number {
    const base = 1 + (this.habitatTier - 1) * 0.25 + this.prestigeCycles * 0.25;
    return this.frenzyTimer > 0 ? base * 2 : base;
  }

  public getDifficultyMultiplier(): number {
    return 1 + (this.habitatTier - 1) * 0.22 + this.prestigeCycles * 0.3;
  }

  public getHabitatAdvanceCost(): number {
    return Math.round(HABITAT_TIERS[this.habitatTier].advanceCost * (1 + this.prestigeCycles * 0.5));
  }

  public getScaledShopCost(baseCost: number): number {
    return Math.round(baseCost * (1 + (this.habitatTier - 1) * 0.22 + this.prestigeCycles * 0.35));
  }

  private getGrowthMultiplier(): number {
    const base = 1 + (this.habitatTier - 1) * 0.15 + this.prestigeCycles * 0.15;
    return this.moltBoostTimer > 0 ? base * 2.5 : base;
  }

  private grantNacar(baseAmount: number): number {
    const scaled = Math.max(1, Math.round(baseAmount * this.getNacarMultiplier()));
    this.nacar += scaled;
    return scaled;
  }

  private grantPearls(amount: number): number {
    const gain = Math.max(1, Math.round(amount));
    this.pearls += gain;
    return gain;
  }

  private computePassiveCycleNacar(): number {
    let sum = 0;
    const mult = this.getNacarMultiplier() * getColonySynergyMultiplier(this.unlockedEvolutionNodes.size);
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const allCrabs = [...this.crabs, ...(this.inactiveZones[otherMode]?.crabs ?? [])];
    for (const c of allCrabs) {
      if (c.health <= 12) continue;
      const guide = SPECIES_GUIDE[c.species];
      const happyMult = 0.65 + (c.happiness / 100) * 0.65;
      const evoMult = 1 + c.evolutionTier * 0.35;
      const stScale = stageScale(c.stage);
      const bondMult = c.bond >= 80 ? 1.25 : 1;
      sum += guide.passiveNacarPerCycle * happyMult * evoMult * stScale * bondMult * mult;
    }
    return sum;
  }

  private unlockSpecies(species: CrabSpecies) {
    if (this.discoveredSpecies.has(species)) return;
    this.discoveredSpecies.add(species);
    const info = SPECIES_GUIDE[species];
    const pearlGain = this.grantPearls(info.pearlReward);
    this.pendingUnlockSpecies = species;
    soundEngine.playMoltComplete();
    this.recordLog(
      'DESCUBRIMIENTO',
      `Especie desbloqueada: ${info.commonName}`,
      `${info.story} (+${pearlGain} Perlas por descubrimiento).`,
      species
    );
    this.evaluateAchievements(true);
    this.emitHud();
  }

  public dismissSpeciesUnlock() {
    this.pendingUnlockSpecies = null;
    this.emitHud();
  }

  private isWithinUnlockedBounds(x: number, y: number): boolean {
    const b = this.getCurrentBounds();
    return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY;
  }

  private nextCrabName(): string {
    const base = CRAB_NAMES_ES[this.nameCounter % CRAB_NAMES_ES.length];
    const cycle = Math.floor(this.nameCounter / CRAB_NAMES_ES.length);
    this.nameCounter++;
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const allCrabs = [...this.crabs, ...(this.inactiveZones[otherMode]?.crabs ?? [])];
    const taken = new Set(allCrabs.map((c) => c.name));
    if (cycle === 0 && !taken.has(base)) return base;
    const suffixes = ['II', 'III', 'IV', 'V', 'VI', 'VII'];
    for (const s of suffixes) {
      const candidate = `${base} ${s}`;
      if (!taken.has(candidate)) return candidate;
    }
    return `${base} ${this.nameCounter}`;
  }

  private createCrab(
    species: CrabSpecies,
    sex: 'M' | 'F',
    stage: LifeStage,
    x: number,
    y: number,
    parents: string | null = null
  ): Crab {
    const name = this.nextCrabName();
    const b = this.getCurrentBounds();
    const favPool = SPECIES_FAVORITE_FOODS[species];
    const heading = randRange(-Math.PI, Math.PI);
    const depth = this.getWaterDepth(x, y);
    return {
      id: uid('crb'),
      name,
      species,
      sex,
      stage,
      ageDays: stage === 'JUVENIL' ? 0.5 : stage === 'SUBADULTO' ? 2 : 4,
      growthProgress: randRange(0.15, 0.55),
      moltCount: stage === 'JUVENIL' ? 0 : 1,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: randRange(-Math.PI, Math.PI),
      legPhase: randRange(0, Math.PI * 2),
      wavePhase: randRange(0, Math.PI * 2),
      hunger: randRange(70, 94),
      hydration: randRange(72, 95),
      calcium: randRange(60, 88),
      health: 96,
      happiness: randRange(72, 86),
      waterDepth: depth,
      wasInWater: depth > 0,
      softShellTimer: 0,
      moltProgress: 0,
      behavior: 'FORAGING',
      behaviorTimer: randRange(2, 6),
      burrowId: null,
      targetX: clamp(x + randRange(-80, 80), b.minX + 20, b.maxX - 90),
      targetY: clamp(y + randRange(-70, 70), b.minY + 20, b.maxY - 35),
      breedCooldown: randRange(12, 24),
      careCooldown: 0,
      hitFlash: 0,
      evolutionBranch: 'NONE',
      evolutionTier: 0,
      courtshipPartnerId: null,
      courtshipProgress: 0,
      courtshipOriginX: x,
      courtshipOriginY: y,
      courtshipRole: null,
      personality: PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)],
      sizeVar: randRange(0.9, 1.12),
      tint: randRange(-1, 1),
      patternSeed: Math.random(),
      bond: parents ? 12 : 0,
      favoriteFood: favPool[Math.floor(Math.random() * favPool.length)],
      heading,
      emote: null,
      emoteTimer: 0,
      bornDay: this.day,
      parents,
      stats: { foodsEaten: 0, timesPetted: 0, escapes: 0, distance: 0, timesCarried: 0 },
      isFavorite: false,
      z: 0,
      vz: 0,
      pauseTimer: 0,
      stress: 0,
      shellFit: 1,
      decorLoad: 0,
      sparPartnerId: null,
      alertCooldown: randRange(4, 12),
      stepAccum: 0,
      stepSide: 1,
      customGlaze: null,
      customAccessory: 'NONE',
      customAura: 'NONE',
      submersion: depth > 0 ? clamp(0.35 + depth * 0.65, 0.35, 1) : 0,
      wetTimer: depth > 0 ? 4 : 0,
      swimPhase: randRange(0, Math.PI * 2),
      waterPitch: 0,
      entrySplashCd: 0,
    };
  }

  // ==================== INDIVIDUALITY HELPERS ====================
  private setEmote(c: Crab, kind: EmoteKind, duration = 1.8) {
    c.emote = kind;
    c.emoteTimer = duration;
  }

  private gainBond(c: Crab, amount: number) {
    const before = getBondTierIndex(c.bond);
    const mult = c.personality === 'TIMIDO' ? 0.75 : c.personality === 'JUGUETON' ? 1.2 : 1;
    c.bond = clamp(c.bond + (amount > 0 ? amount * mult : amount), 0, 100);
    const after = getBondTierIndex(c.bond);
    if (after > before) {
      const tier = BOND_TIERS[after];
      this.setEmote(c, 'HEART', 2.6);
      this.spawnNote(c.x, c.y - 40, `${c.name}: vínculo «${tier.label}» · ${tier.perk}`, '#FDA4AF');
      this.recordLog(
        'ECOSISTEMA',
        `Vínculo con ${c.name}: ${tier.label}`,
        `${c.name} (${PERSONALITY_INFO[c.personality].label.toLowerCase()}) confía más en ti. ${tier.perk}`,
        c.species
      );
      soundEngine.playCourtshipChime();
      this.progressQuest('BOND', 1);
    }
  }

  private isBurrowedBehavior(c: Crab): boolean {
    return c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING';
  }

  private addQuest() {
    const activeKinds = new Set(this.quests.map((q) => q.kind));
    const pool: QuestKind[] = ['FEED', 'PET', 'CARRY', 'MOLT', 'TREASURE', 'CLEAN', 'BREED', 'BOND', 'HAPPY'];
    if (!this.isTerrariumMode()) pool.push('SCARE', 'SCARE');
    if (this.crabs.some((c) => c.species === 'HERMIT')) pool.push('SHELL');
    const options = pool.filter((k) => !activeKinds.has(k));
    if (options.length === 0) return;
    const kind = options[Math.floor(Math.random() * options.length)];
    const tpl = QUEST_TEMPLATES[kind];
    const scale = 1 + (this.habitatTier - 1) * 0.35 + this.prestigeCycles * 0.25;
    const target =
      kind === 'HAPPY'
        ? Math.round(tpl.baseTarget * (1 + (this.habitatTier - 1) * 0.25))
        : tpl.baseTarget === 1
        ? 1
        : Math.max(1, Math.round(tpl.baseTarget * scale));
    this.quests.push({
      id: uid('qst'),
      kind,
      title: tpl.title(target),
      target,
      progress: 0,
      rewardNacar: Math.round(tpl.rewardNacar * scale),
      rewardPearls: tpl.rewardPearls,
      done: false,
      doneTimer: 0,
    });
  }

  private progressQuest(kind: QuestKind, amount: number) {
    for (const q of this.quests) {
      if (q.kind !== kind || q.done) continue;
      q.progress = Math.min(q.target, q.progress + amount);
      if (q.progress >= q.target) {
        q.done = true;
        q.doneTimer = 3.5;
        const nac = this.grantNacar(q.rewardNacar);
        const prl = this.grantPearls(q.rewardPearls);
        soundEngine.playExpandMap();
        this.spawnNote(WORLD_W * 0.5, 140, `¡Encargo cumplido! ${q.title} (+${nac} nácar · +${prl} Perlas)`, '#FDE68A');
        this.recordLog('ECOSISTEMA', `Encargo cumplido: ${q.title}`, `Recompensa: +${nac} nácar y +${prl} Perlas.`);
      }
    }
  }

  private updateQuests(dt: number) {
    if (this.crabs.length > 0 && this.computeHappinessAvg() >= 70) {
      this.happyStreak += dt;
      if (this.happyStreak >= 1) {
        const whole = Math.floor(this.happyStreak);
        this.happyStreak -= whole;
        this.progressQuest('HAPPY', whole);
      }
    } else {
      this.happyStreak = 0;
      for (const q of this.quests) {
        if (q.kind === 'HAPPY' && !q.done) q.progress = 0;
      }
    }
    for (let i = this.quests.length - 1; i >= 0; i--) {
      const q = this.quests[i];
      if (!q.done) continue;
      q.doneTimer -= dt;
      if (q.doneTimer <= 0) {
        this.quests.splice(i, 1);
        this.addQuest();
      }
    }
  }

  private progressDailyMission(kind: DailyMissionKind, amount = 1) {
    const res = advanceDailyMission(this.dailyMissionsState, kind, amount);
    this.dailyMissionsState = res.next;
    if (res.rewardNacar > 0) {
      const gain = this.grantNacar(res.rewardNacar);
      soundEngine.playExpandMap();
      for (const m of res.completedMissions) {
        this.spawnNote(WORLD_W * 0.5, 168, `¡Misión diaria: ${m.title}! +${gain} nácar`, '#67E8F9');
        this.recordLog('ECOSISTEMA', `Misión diaria cumplida: ${m.title}`, `Recompensa: +${gain} nácar.`);
      }
    }
  }

  private initTerrain() {
    const terrarium = this.isTerrariumMode();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        const nx = c / (GRID_COLS - 1);
        const ny = r / (GRID_ROWS - 1);

        if (terrarium) {
          const mound = Math.sin(nx * 3.8) * 0.06 + Math.cos(ny * 3.2) * 0.05;
          const elev = clamp(0.76 - nx * 0.24 - ny * 0.08 + mound, 0.36, 0.96);
          this.elevation[idx] = elev;
          const peatZone = nx < 0.44 ? 0.22 : 0;
          this.moisture[idx] = clamp(0.42 + peatZone + (1 - elev) * 0.28, 0.25, 0.92);
          this.oxygen[idx] = clamp(0.5 + (Math.random() - 0.5) * 0.14, 0.3, 0.88);
          this.biofilm[idx] = clamp(this.moisture[idx] * 0.52, 0.15, 0.78);
        } else {
          const shoreCurve = Math.sin(ny * 3.1) * 0.08 + Math.cos(nx * 2.4) * 0.05;
          const elev = clamp(1.06 - (nx * 0.72 + ny * 0.42) + shoreCurve, 0.04, 1.0);
          this.elevation[idx] = elev;

          const tideProx = clamp(1 - elev * 1.15, 0, 1);
          const mangroveShade = nx < 0.32 && ny < 0.72 ? 0.34 : 0;
          this.moisture[idx] = clamp(0.34 + tideProx * 0.52 + mangroveShade, 0.16, 0.98);
          this.oxygen[idx] = clamp(0.45 + (Math.random() - 0.5) * 0.14, 0.25, 0.85);
          this.biofilm[idx] = clamp(this.moisture[idx] * 0.55 * (elev > 0.25 ? 1 : 0.3), 0.1, 0.75);
        }
        this.craters[idx] = 0;
      }
    }
  }

  private getSeason(): SeasonType {
    const idx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
    return SEASON_ORDER[idx];
  }

  private getSeasonDay(): number {
    return ((this.day - 1) % DAYS_PER_SEASON) + 1;
  }

  private getSeasonBlend(): { current: SeasonType; next: SeasonType; t: number } {
    const idx = Math.floor((this.day - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
    const current = SEASON_ORDER[idx];
    const next = SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
    const dayOffset = (this.day - 1) % DAYS_PER_SEASON;
    const progress = (dayOffset + this.timeOfDay) / DAYS_PER_SEASON;
    if (progress <= 0.72) {
      return { current, next, t: 0 };
    }
    const raw = clamp((progress - 0.72) / 0.28, 0, 1);
    const smooth = raw * raw * (3 - 2 * raw);
    return { current, next, t: smooth };
  }

  private paintBaseTerrain() {
    const tCtx = this.terrainCtx;
    tCtx.clearRect(0, 0, WORLD_W, WORLD_H);

    if (this.isTerrariumMode()) {
      const season = this.getSeason();
      const palettes: Record<1 | 2 | 3, [string, string, string]> = {
        1: ['#5A4431', '#8E714F', '#C7AE83'],
        2: ['#4E4940', '#7B7261', '#B6AA92'],
        3: ['#433C2B', '#6B6345', '#A99C72'],
      };
      const basePal = palettes[Math.min(3, this.habitatTier) as 1 | 2 | 3];
      const seaPal = SEASON_INFO[season].terrainPalette;
      const leftSoil = lerpHex(basePal[0], seaPal[0], 0.32);
      const midSoil = lerpHex(basePal[1], seaPal[1], 0.35);
      const rightSand = lerpHex(basePal[2], seaPal[2], 0.38);

      const bgGrad = tCtx.createLinearGradient(0, 0, WORLD_W, WORLD_H * 0.85);
      bgGrad.addColorStop(0, leftSoil);
      bgGrad.addColorStop(0.45, midSoil);
      bgGrad.addColorStop(1, rightSand);
      tCtx.fillStyle = bgGrad;
      tCtx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Terrarium substrate grain: peat moss flecks, fine silica sand & small gravel
      for (let i = 0; i < 3200; i++) {
        const x = Math.random() * WORLD_W;
        const y = Math.random() * WORLD_H;
        const nx = x / WORLD_W;
        const r = randRange(0.9, 2.5);
        if (nx < 0.45) {
          tCtx.fillStyle =
            Math.random() > 0.78
              ? 'rgba(74, 114, 62, 0.24)'
              : Math.random() > 0.5
              ? 'rgba(46, 32, 20, 0.24)'
              : 'rgba(138, 110, 78, 0.18)';
        } else {
          tCtx.fillStyle =
            Math.random() > 0.5
              ? 'rgba(246, 234, 208, 0.22)'
              : 'rgba(128, 108, 82, 0.18)';
        }
        tCtx.beginPath();
        tCtx.arc(x, y, r, 0, Math.PI * 2);
        tCtx.fill();
      }

      // Scattered mossy patches & smooth pebbles in terrarium substrate
      for (let i = 0; i < 28; i++) {
        const mx = randRange(80, WORLD_W * 0.58);
        const my = randRange(80, WORLD_H - 90);
        tCtx.fillStyle = 'rgba(72, 118, 66, 0.14)';
        tCtx.beginPath();
        tCtx.ellipse(mx, my, randRange(16, 36), randRange(10, 22), randRange(0, Math.PI), 0, Math.PI * 2);
        tCtx.fill();
      }
      return;
    }

    const palettes: Record<HabitatTier, [string, string, string, string]> = {
      1: ['#6E5C46', '#9F8A6C', '#D8C39E', '#B3A182'],
      2: ['#4E5358', '#777978', '#B8AF9A', '#87877D'],
      3: ['#493F2D', '#6D6547', '#AE9F77', '#7F785D'],
      4: ['#5A4938', '#8E785D', '#CDB58E', '#9E8D6F'],
    };
    const season = this.getSeason();
    const habPal = palettes[this.habitatTier];
    const seaPal = SEASON_INFO[season].terrainPalette;
    const c0 = lerpHex(habPal[0], seaPal[0], 0.56);
    const c1 = lerpHex(habPal[1], seaPal[1], 0.56);
    const c2 = lerpHex(habPal[2], seaPal[2], 0.56);
    const c3 = lerpHex(habPal[3], seaPal[3], 0.56);

    const bgGrad = tCtx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
    bgGrad.addColorStop(0, c0);
    bgGrad.addColorStop(0.28, c1);
    bgGrad.addColorStop(0.62, c2);
    bgGrad.addColorStop(1, c3);
    tCtx.fillStyle = bgGrad;
    tCtx.fillRect(0, 0, WORLD_W, WORLD_H);

    for (let i = 0; i < 3600; i++) {
      const x = Math.random() * WORLD_W;
      const y = Math.random() * WORLD_H;
      const elev = this.sampleElevation(x, y);
      const r = randRange(0.8, 2.6);
      if (elev > 0.7) {
        if (season === 'OTONO') {
          tCtx.fillStyle = Math.random() > 0.5 ? 'rgba(92, 52, 28, 0.22)' : 'rgba(168, 108, 62, 0.18)';
        } else if (season === 'INVIERNO') {
          tCtx.fillStyle = Math.random() > 0.5 ? 'rgba(46, 56, 64, 0.22)' : 'rgba(130, 146, 158, 0.18)';
        } else {
          tCtx.fillStyle = Math.random() > 0.5 ? 'rgba(42, 31, 21, 0.22)' : 'rgba(130, 108, 82, 0.18)';
        }
      } else if (elev > 0.36) {
        tCtx.fillStyle =
          season === 'INVIERNO'
            ? Math.random() > 0.45
              ? 'rgba(218, 226, 232, 0.20)'
              : 'rgba(98, 108, 118, 0.18)'
            : Math.random() > 0.45
            ? 'rgba(248, 236, 212, 0.22)'
            : 'rgba(116, 94, 68, 0.18)';
      } else {
        tCtx.fillStyle = 'rgba(72, 66, 52, 0.2)';
      }
      tCtx.beginPath();
      tCtx.arc(x, y, r, 0, Math.PI * 2);
      tCtx.fill();
    }

    tCtx.strokeStyle = 'rgba(105, 86, 62, 0.14)';
    tCtx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const baseX = randRange(WORLD_W * 0.35, WORLD_W * 0.92);
      const baseY = randRange(WORLD_H * 0.2, WORLD_H * 0.92);
      tCtx.beginPath();
      tCtx.moveTo(baseX - 38, baseY + 14);
      tCtx.quadraticCurveTo(baseX, baseY - 6, baseX + 42, baseY - 18);
      tCtx.stroke();
    }
  }

  private gridIndexAt(x: number, y: number): number {
    const c = clamp(Math.floor(x / CELL_W), 0, GRID_COLS - 1);
    const r = clamp(Math.floor(y / CELL_H), 0, GRID_ROWS - 1);
    return r * GRID_COLS + c;
  }

  private sampleElevation(x: number, y: number): number {
    return this.elevation[this.gridIndexAt(x, y)];
  }

  private getWaterDepth(x: number, y: number): number {
    if (this.isTerrariumMode()) {
      const pool = this.getTerrariumPool();
      const nd = Math.hypot((x - pool.cx) / pool.rx, (y - pool.cy) / pool.ry);
      if (nd >= 1) return 0;
      const surge = this.weather === 'MAREA_EXCEPCIONAL' ? 0.14 : 0;
      return clamp((1 - nd * nd) * (0.48 + this.tideLevel * 0.16 + surge), 0, 0.78);
    }
    const elev = this.sampleElevation(x, y);
    const waterLine = 0.14 + this.tideLevel * 0.32;
    if (elev >= waterLine) return 0;
    return clamp((waterLine - elev) / 0.32, 0, 1);
  }

  private getWaterFlow(x: number, y: number): { fx: number; fy: number } {
    const t = performance.now() * 0.0014;
    if (this.isTerrariumMode()) {
      const pool = this.getTerrariumPool();
      const dx = x - pool.cx;
      const dy = y - pool.cy;
      return {
        fx: -dy * 0.16 + Math.sin(t * 2 + x * 0.02) * 5,
        fy: dx * 0.16 + Math.cos(t * 1.7 + y * 0.02) * 4,
      };
    }
    const wave = Math.sin(t * 1.9 + x * 0.012 + y * 0.016);
    const cross = Math.cos(t * 1.35 + y * 0.02);
    // Gentle shoreward-seaward oscillatory surge plus slight coastal drift
    return {
      fx: -18 * wave + 7 * cross,
      fy: -12 * wave - 5 * cross,
    };
  }

  private isSubmerged(x: number, y: number): boolean {
    return this.getWaterDepth(x, y) > 0;
  }

  private isValidLand(x: number, y: number): boolean {
    return this.isWithinUnlockedBounds(x, y) && !this.isSubmerged(x, y);
  }

  private isShallowShoreline(x: number, y: number): boolean {
    if (!this.isWithinUnlockedBounds(x, y)) return false;
    const depth = this.getWaterDepth(x, y);
    return depth > 0.04 && depth < 0.34;
  }

  private getMangroveShadeRadius(m: MangroveNode): number {
    return 72 + m.maturity * 34;
  }

  private isInMangroveShade(x: number, y: number): boolean {
    for (const m of this.mangroves) {
      const r = this.getMangroveShadeRadius(m);
      if (dist(x, y, m.x + 8, m.y + 8) <= r) {
        return true;
      }
    }
    return false;
  }

  private findNearestMangroveShade(x: number, y: number): { x: number; y: number; dist: number } | null {
    let best: { x: number; y: number; dist: number } | null = null;
    for (const m of this.mangroves) {
      const sx = m.x + 8;
      const sy = m.y + 8;
      if (!this.isValidLand(sx, sy)) continue;
      const d = dist(x, y, sx, sy);
      if (!best || d < best.dist) {
        best = { x: sx, y: sy, dist: d };
      }
    }
    return best;
  }

  private computeShadeCoverage(): number {
    let landCells = 0;
    let shadedCells = 0;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cx = (c + 0.5) * CELL_W;
        const cy = (r + 0.5) * CELL_H;
        if (!this.isValidLand(cx, cy)) continue;
        landCells++;
        if (this.isInMangroveShade(cx, cy)) {
          shadedCells++;
        }
      }
    }
    if (landCells === 0) return 0;
    return Math.round((shadedCells / landCells) * 100);
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    soundEngine.setAmbienceActive(!paused);
    if (!paused) {
      this.lastTimestamp = performance.now();
    }
  }

  /** The title artwork covers the entire canvas; drawing the ecosystem there wastes battery. */
  public setRenderEnabled(enabled: boolean) {
    this.renderEnabled = enabled;
    if (enabled) this.lastRenderedAt = 0;
  }

  public setFreeMode(enabled: boolean) {
    this.freeMode = enabled;
    this.emitHud();
  }

  public start() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        for (let s = 0; s < this.timeScale && !this.paused; s++) {
          this.update(dt);
        }
        soundEngine.updateAmbience(dt, {
          weather: this.weather,
          tidePhase: this.getTidePhase(),
          tideLevel: this.tideLevel,
          timeOfDay: this.timeOfDay,
          isTerrarium: this.isTerrariumMode(),
        });
      }
      if (this.locatePing) {
        this.locatePing.life -= dt;
        if (this.locatePing.life <= 0) this.locatePing = null;
      }
      // Keep menus responsive but avoid running the expensive renderer at 60/120 fps while paused.
      if (this.renderEnabled && (!this.paused || now - this.lastRenderedAt >= 100)) {
        this.render();
        this.lastRenderedAt = now;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    soundEngine.setAmbienceActive(false);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const cssW = rect ? rect.width : window.innerWidth;
    const cssH = rect ? rect.height : window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.max(1, Math.floor(cssW * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(cssH * this.dpr));

    const b = this.getCurrentBounds();
    const boundsW = Math.max(200, b.maxX - b.minX);
    const boundsH = Math.max(180, b.maxY - b.minY);
    const boundsCenterX = (b.minX + b.maxX) * 0.5;
    const boundsCenterY = (b.minY + b.maxY) * 0.5 + (this.isTerrariumMode() ? 10 : 0);

    const scaleX = cssW / WORLD_W;
    const scaleY = cssH / WORLD_H;
    const coverScale = Math.max(scaleX, scaleY);

    const isNarrow = cssW < 640;
    const isShort = cssH <= 500;
    const isTablet = !isNarrow && cssW < 1024;
    const padX = isNarrow ? 14 : isShort ? 20 : 36;
    const topReserve = isNarrow ? 108 : isShort ? 70 : isTablet ? 82 : 66;
    const bottomReserve = isNarrow ? 88 : isShort ? 66 : isTablet ? 74 : 66;
    const usableW = Math.max(180, cssW - padX);
    const usableH = Math.max(150, cssH - topReserve - bottomReserve);
    const fitBoundsScale = Math.min(usableW / (boundsW + 24), usableH / (boundsH + 34));

    // On portrait, narrow, or compact landscape phones, ensure the entire active habitat fits cleanly
    if (isNarrow || isShort || coverScale * boundsW > cssW * 0.96 || coverScale * boundsH > cssH * 0.88) {
      this.viewScale = Math.min(coverScale, fitBoundsScale);
      if (fitBoundsScale > coverScale && isNarrow) {
        this.viewScale = fitBoundsScale;
      }
      const playableCenterY = topReserve + usableH * 0.5;
      this.viewOffsetX = cssW * 0.5 - boundsCenterX * this.viewScale;
      this.viewOffsetY = playableCenterY - boundsCenterY * this.viewScale;
    } else {
      this.viewScale = coverScale;
      this.viewOffsetX = (cssW - WORLD_W * this.viewScale) * 0.5;
      this.viewOffsetY = (cssH - WORLD_H * this.viewScale) * 0.5;
    }
  }

  private getHitToleranceMultiplier(): number {
    if (!this.isTouchDevice && this.viewScale >= 0.85) return 1;
    const scaleComp = 0.88 / Math.max(0.28, this.viewScale);
    const touchBoost = this.isTouchDevice ? 1.18 : 1;
    return clamp(Math.max(1, scaleComp * touchBoost), 1, 2.4);
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: clamp((sx - this.viewOffsetX) / this.viewScale, 0, WORLD_W),
      y: clamp((sy - this.viewOffsetY) / this.viewScale, 0, WORLD_H),
    };
  }

  public handlePointerMove(clientX: number, clientY: number) {
    const p = this.screenToWorld(clientX, clientY);
    const now = performance.now();
    const dtMs = Math.max(8, now - this.lastPointerT);
    if (this.pointerInside && dtMs < 200) {
      const k = 0.35;
      this.pointerVX = this.pointerVX * (1 - k) + ((p.x - this.pointerX) / dtMs) * 1000 * k;
      this.pointerVY = this.pointerVY * (1 - k) + ((p.y - this.pointerY) / dtMs) * 1000 * k;
    }
    this.lastPointerT = now;
    this.pointerX = p.x;
    this.pointerY = p.y;
    this.pointerInside = true;

    // Cancel long-press intent once the finger travels enough (it becomes a drag/carry)
    if (this.isTouchDevice && this.pointerDown && !this.longPressFired && dist(p.x, p.y, this.longPressStart.x, this.longPressStart.y) > 12) {
      this.longPressFired = true;
    }

    // Promote a press on a crab into a carry once the pointer travels far enough
    if (!this.paused && this.pendingGrab && this.pointerDown && !this.carriedCrabId) {
      if (dist(p.x, p.y, this.pendingGrab.startX, this.pendingGrab.startY) > (this.isTouchDevice ? 12 : 9)) {
        const crab = this.crabs.find((c) => c.id === this.pendingGrab!.crabId);
        if (crab && !this.isBurrowedBehavior(crab)) {
          this.beginCarry(crab);
        }
        this.pendingGrab = null;
        this.longPressFired = true;
      }
    }

    if (!this.paused && this.isWithinUnlockedBounds(p.x, p.y)) {
      const depth = this.getWaterDepth(p.x, p.y);
      if (depth > 0) {
        if (dist(p.x, p.y, this.lastWakeX, this.lastWakeY) > 16) {
          this.spawnWaterRipple(p.x, p.y, 18, 0.44);
          this.lastWakeX = p.x;
          this.lastWakeY = p.y;
          for (const fish of this.marineFish) {
            const fd = dist(p.x, p.y, fish.x, fish.y);
            if (fd < 95 && fd > 1) {
              fish.vx += ((fish.x - p.x) / fd) * 55;
              fish.vy += ((fish.y - p.y) / fd) * 55;
            }
          }
        }
        if (this.pointerDown && this.activeTool === 'OBSERVE' && this.dragSplashCooldown <= 0) {
          this.dragSplashCooldown = 0.2;
          this.spawnWaterSplash(p.x, p.y, 4);
          for (const c of this.crabs) {
            if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && dist(p.x, p.y, c.x, c.y) < 75) {
              c.hydration = clamp(c.hydration + 4, 0, 100);
            }
          }
          if (this.splashSoundCooldown <= 0) {
            soundEngine.playWaterSplash();
            this.splashSoundCooldown = 0.35;
          }
        }
      }
      this.updateHoveredHint();
    } else {
      this.hoveredHint = null;
    }
  }

  public handlePointerLeave() {
    this.pointerInside = false;
    this.hoveredHint = null;
    if (this.carriedCrabId) this.dropCarried();
    this.pointerDown = false;
    this.pendingGrab = null;
    this.longPressFired = true;
  }

  public handlePointerUp() {
    this.pointerDown = false;
    this.longPressFired = true;
    if (this.carriedCrabId) {
      this.dropCarried();
      this.emitHud();
      return;
    }
    const pg = this.pendingGrab;
    this.pendingGrab = null;
    if (pg && pg.wasSelected && !this.paused) {
      const crab = this.crabs.find((c) => c.id === pg.crabId);
      if (crab) this.careForCrab(crab);
      this.emitHud();
    }
  }

  private beginCarry(c: Crab) {
    this.cancelCourtship(c);
    if (c.sparPartnerId) this.endSpar(c);
    this.carriedCrabId = c.id;
    c.behavior = 'CARRIED';
    c.vx = 0;
    c.vy = 0;
    c.vz = 0;
    c.z = 0;
    this.selectedId = c.id;
    this.selectedType = 'CRAB';
    if (c.bond >= 35 || c.personality === 'JUGUETON') {
      this.setEmote(c, 'HEART', 1.4);
    } else {
      this.setEmote(c, 'NOTE', 1.2);
    }
    soundEngine.playDropFood();
  }

  private dropCarried() {
    const c = this.crabs.find((cr) => cr.id === this.carriedCrabId);
    this.carriedCrabId = null;
    if (!c) return;
    const b = this.getCurrentBounds();
    c.x = clamp(c.x, b.minX + 14, b.maxX - 14);
    c.y = clamp(c.y, b.minY + 14, b.maxY - 14);
    // Fling velocity from the pointer motion; crab drops gently and settles
    const fling = Math.min(1, 220 / Math.max(1, Math.hypot(this.pointerVX, this.pointerVY)));
    c.vx = this.pointerVX * 0.28 * fling;
    c.vy = this.pointerVY * 0.28 * fling;
    c.vz = 0;
    c.behavior = 'FORAGING';
    c.behaviorTimer = randRange(2.0, 3.6);
    c.pauseTimer = 0.7;
    c.targetX = c.x;
    c.targetY = c.y;
    c.stats.timesCarried++;
    this.counters.carried++;

    const mood = Math.max(0, PERSONALITY_INFO[c.personality].carryMood + (c.bond >= 30 ? 6 : 2));
    c.happiness = clamp(c.happiness + mood, 0, 100);
    c.stress = clamp(c.stress - 12, 0, 100);
    this.gainBond(c, 2);

    const dropDepth = this.getWaterDepth(c.x, c.y);
    if (dropDepth > 0) {
      c.vx *= 0.45;
      c.vy *= 0.45;
      c.waterDepth = dropDepth;
      c.wasInWater = true;
      c.submersion = clamp(0.45 + dropDepth * 0.55, 0.45, 1);
      c.wetTimer = 6.5;
      c.waterPitch = 0.34;
      this.spawnWaterRipple(c.x, c.y, 40, 0.9);
      this.spawnWaterRipple(c.x, c.y, 24, 0.65);
      this.spawnWaterSplash(c.x, c.y, 12);
      soundEngine.playWaterSplash();
      c.hydration = clamp(c.hydration + 24, 0, 100);
      this.progressQuest('CARRY', 1);
      this.progressDailyMission('CARRY_WATER', 1);
      this.spawnNote(c.x, c.y - 30, `¡${c.name} chapotea! +Humedad`, '#93C5FD');
    } else {
      soundEngine.playDropFood();
      this.spawnSandBurst(c.x, c.y + 4, 5, '#D9C098');
    }
  }

  private careForCrab(crab: Crab) {
    if (this.isBurrowedBehavior(crab) || crab.behavior === 'CARRIED') return;
    if (crab.careCooldown > 0) {
      if (crab.careCooldown <= 7.5) {
        crab.happiness = clamp(crab.happiness + 4, 0, 100);
        crab.stress = 0;
        crab.careCooldown = Math.max(crab.careCooldown, 7.5);
        crab.stats.timesPetted++;
        this.progressDailyMission('CARE_CRABS', 1);
        soundEngine.playDropFood();
        this.setEmote(crab, 'HEART', 1.6);
        this.gainBond(crab, 2);
        this.spawnNote(crab.x, crab.y - 24, `♥ Caricia a ${crab.name}`, '#FDA4AF');
        this.spawnSandBurst(crab.x, crab.y, 4, '#FDA4AF');
      } else {
        this.setEmote(crab, 'HEART', 1.2);
        this.spawnNote(crab.x, crab.y - 24, `${crab.name} está a gusto contigo ♥`, '#FDA4AF');
      }
      return;
    }
    crab.hydration = clamp(crab.hydration + 18, 0, 100);
    crab.health = clamp(crab.health + 10, 0, 100);
    crab.happiness = clamp(crab.happiness + 14, 0, 100);
    crab.stress = 0;
    crab.careCooldown = 10;
    crab.stats.timesPetted++;
    this.counters.petted++;
    this.progressDailyMission('CARE_CRABS', 1);
    const gain = this.grantNacar(3);
    soundEngine.playDiscovery();
    this.setEmote(crab, 'HEART', 2.0);
    this.gainBond(crab, 7);
    this.progressQuest('PET', 1);
    this.spawnNote(crab.x, crab.y - 26, `${crab.name} cuidado (+${gain} nácar · +vínculo)`, '#86EFAC');
    this.spawnSandBurst(crab.x, crab.y, 7, '#FDA4AF');
  }

  public selectCrab(id: string) {
    const c = this.crabs.find((cr) => cr.id === id);
    if (!c) return;
    if (this.isBurrowedBehavior(c) && c.burrowId) {
      this.selectedId = c.burrowId;
      this.selectedType = 'BURROW';
    } else {
      this.selectedId = c.id;
      this.selectedType = 'CRAB';
    }
    this.locatePing = { x: c.x, y: c.y, life: 1.6, maxLife: 1.6 };
    this.emitHud();
  }

  public renameCrab(id: string, name: string) {
    const c = this.crabs.find((cr) => cr.id === id);
    const clean = name.trim().slice(0, 18);
    if (!c || !clean) return;
    const old = c.name;
    c.name = clean;
    this.recordLog('ECOSISTEMA', `Nuevo nombre: ${clean}`, `${old} ahora se llama ${clean}.`, c.species);
    this.emitHud();
  }

  public toggleFavorite(id: string) {
    const c = this.crabs.find((cr) => cr.id === id);
    if (!c) return;
    c.isFavorite = !c.isFavorite;
    if (c.isFavorite) this.setEmote(c, 'STAR', 1.8);
    this.emitHud();
  }

  public setTimeScale(scale: number) {
    this.timeScale = clamp(Math.round(scale), 1, 3);
    this.emitHud();
  }

  public setWeather(weather: WeatherType) {
    this.weather = weather;
    this.weatherTimer = 24;
    this.pushSpecialEvent(createWeatherEventNotice(weather, this.isTerrariumMode(), uid('sev')));
    this.emitHud();
  }

  public clearSelection() {
    this.selectedId = null;
    this.selectedType = null;
    this.emitHud();
  }

  public careSelectedCrab() {
    if (this.paused || this.selectedType !== 'CRAB' || !this.selectedId) return;
    const crab = this.crabs.find((c) => c.id === this.selectedId);
    if (!crab) return;
    this.careForCrab(crab);
    this.emitHud();
  }

  public offerFavoriteTreatToSelected(): { ok: boolean; message: string } {
    if (this.paused || this.selectedType !== 'CRAB' || !this.selectedId) {
      return { ok: false, message: 'No hay cangrejo seleccionado.' };
    }
    const crab = this.crabs.find((c) => c.id === this.selectedId);
    if (!crab || this.isBurrowedBehavior(crab)) {
      return { ok: false, message: 'El cangrejo está bajo tierra.' };
    }
    const info = FOOD_LABELS[crab.favoriteFood];
    if (this.nacar < info.cost) {
      soundEngine.playWarnTap();
      this.spawnNote(crab.x, crab.y - 24, `Necesitas ${info.cost} nácar`, '#FCA5A5');
      return { ok: false, message: `Necesitas ${info.cost} nácar.` };
    }
    this.nacar -= info.cost;
    const b = this.getCurrentBounds();
    const fx = clamp(crab.x + Math.cos(crab.heading) * 18, b.minX + 18, b.maxX - 18);
    const fy = clamp(crab.y + Math.sin(crab.heading) * 18, b.minY + 18, b.maxY - 18);
    this.foodItems.push({
      id: uid('fd'),
      x: fx,
      y: fy,
      kind: crab.favoriteFood,
      amount: 1,
      age: 0,
      byPlayer: true,
    });
    if (crab.behavior === 'NAPPING' || crab.behavior === 'WAVING') {
      crab.behavior = 'FORAGING';
    }
    crab.targetX = fx;
    crab.targetY = fy;
    crab.pauseTimer = 0;
    crab.happiness = clamp(crab.happiness + 10, 0, 100);
    this.counters.fed++;
    this.progressDailyMission('FEED_CRABS', 1);
    soundEngine.playDropFood();
    this.setEmote(crab, 'STAR', 2.0);
    this.gainBond(crab, 4);
    this.spawnSandBurst(fx, fy, 6, '#FDE68A');
    this.spawnNote(crab.x, crab.y - 28, `¡${info.label} para ${crab.name}! ♥`, '#FDE68A');
    this.emitHud();
    return { ok: true, message: `${crab.name} disfrutará su comida favorita.` };
  }

  public callSelectedCrab() {
    if (this.paused || this.selectedType !== 'CRAB' || !this.selectedId) return;
    const crab = this.crabs.find((c) => c.id === this.selectedId);
    if (!crab) return;
    this.locatePing = { x: crab.x, y: crab.y, life: 1.8, maxLife: 1.8 };
    this.sandTapRipples.push({ x: crab.x, y: crab.y, life: 0, maxLife: 0.75, color: '#FDE68A' });
    soundEngine.playDropFood();
    if (!this.isBurrowedBehavior(crab) && crab.behavior !== 'CARRIED') {
      if (crab.behavior === 'NAPPING') crab.behavior = 'FORAGING';
      crab.pauseTimer = 0;
      crab.wavePhase = 0;
      if (crab.species === 'FIDDLER' && crab.sex === 'M' && crab.behavior === 'FORAGING') {
        crab.behavior = 'WAVING';
        crab.behaviorTimer = 2.0;
      }
      this.setEmote(crab, crab.bond >= 40 ? 'HEART' : 'NOTE', 1.8);
      this.spawnNote(crab.x, crab.y - 26, `¡Aquí está ${crab.name}!`, '#FDE68A');
    }
    this.emitHud();
  }

  public customizeCrab(
    id: string,
    patch: { glaze?: string | null; accessory?: CrabAccessory; aura?: CrabAura }
  ): { ok: boolean; message: string } {
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const inActive = this.crabs.find((c) => c.id === id);
    const crab = inActive ?? this.inactiveZones[otherMode]?.crabs.find((c) => c.id === id);
    if (!crab) return { ok: false, message: 'Cangrejo no encontrado.' };

    if (patch.glaze !== undefined) {
      const glazeId = getGlazeIdByHex(patch.glaze);
      if (!this.unlockedGlazes.has(glazeId)) {
        soundEngine.playWarnTap();
        return { ok: false, message: 'Desbloquea este matiz abriendo cofres de estilo.' };
      }
      crab.customGlaze = patch.glaze;
    }
    if (patch.accessory !== undefined) {
      if (!this.unlockedAccessories.has(patch.accessory)) {
        soundEngine.playWarnTap();
        return { ok: false, message: 'Desbloquea esta prenda abriendo cofres de estilo.' };
      }
      crab.customAccessory = patch.accessory;
    }
    if (patch.aura !== undefined) {
      if (!this.unlockedAuras.has(patch.aura)) {
        soundEngine.playWarnTap();
        return { ok: false, message: 'Desbloquea esta aura abriendo cofres de estilo.' };
      }
      crab.customAura = patch.aura;
    }

    const sparkleColor =
      CRAB_AURAS.find((a) => a.id === crab.customAura)?.hex ?? crab.customGlaze ?? '#FDE68A';
    soundEngine.playCourtshipChime();
    this.setEmote(crab, 'STAR', 1.8);
    if (inActive && !this.isBurrowedBehavior(crab)) {
      this.spawnSandBurst(crab.x, crab.y, 10, sparkleColor);
    }
    this.saveGame();
    this.emitHud();
    return { ok: true, message: `Estilo actualizado en ${crab.name}.` };
  }

  public openSkinChest(payment: 'FREE' | 'NACAR' | 'PERLAS' = 'FREE'): {
    ok: boolean;
    message: string;
    reward?: ChestReward;
  } {
    const CHEST_NACAR_COST = 55;
    const CHEST_PEARLS_COST = 5;

    if (payment === 'FREE') {
      if (this.chestsAvailable <= 0) {
        soundEngine.playWarnTap();
        return { ok: false, message: 'No te quedan cofres gratis.' };
      }
      this.chestsAvailable--;
    } else if (payment === 'NACAR') {
      if (this.nacar < CHEST_NACAR_COST) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${CHEST_NACAR_COST} nácar para abrir un cofre.` };
      }
      this.nacar -= CHEST_NACAR_COST;
    } else {
      if (this.pearls < CHEST_PEARLS_COST) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${CHEST_PEARLS_COST} Perlas para abrir un cofre.` };
      }
      this.pearls -= CHEST_PEARLS_COST;
    }

    interface PoolCandidate {
      category: Exclude<ChestItemCategory, 'JACKPOT' | 'TERRARIUM'>;
      itemId: string;
      title: string;
      subtitle: string;
      rarity: CosmeticRarity;
      accentHex: string;
    }

    const lockedPool: PoolCandidate[] = [];

    for (const g of CRAB_GLAZES) {
      if (g.id !== 'NATURAL' && !this.unlockedGlazes.has(g.id)) {
        lockedPool.push({
          category: 'GLAZE',
          itemId: g.id,
          title: g.label,
          subtitle: 'Matiz nacarado para cangrejos',
          rarity: g.rarity,
          accentHex: g.hex ?? '#FDE68A',
        });
      }
    }
    for (const acc of CRAB_ACCESSORIES) {
      if (acc.id !== 'NONE' && !this.unlockedAccessories.has(acc.id)) {
        lockedPool.push({
          category: 'ACCESSORY',
          itemId: acc.id,
          title: acc.label,
          subtitle: acc.desc,
          rarity: acc.rarity,
          accentHex: acc.accentHex,
        });
      }
    }
    for (const aura of CRAB_AURAS) {
      if (aura.id !== 'NONE' && !this.unlockedAuras.has(aura.id)) {
        lockedPool.push({
          category: 'AURA',
          itemId: aura.id,
          title: aura.label,
          subtitle: 'Aura mística para cangrejos',
          rarity: aura.rarity,
          accentHex: aura.hex ?? '#67E8F9',
        });
      }
    }

    let reward: ChestReward;
    if (lockedPool.length === 0) {
      const bonusNacar = this.grantNacar(18);
      const bonusPearls = this.grantPearls(4);
      reward = {
        id: uid('rew'),
        category: 'JACKPOT',
        itemId: 'ALL_UNLOCKED',
        title: 'Tesoro del Santuario',
        subtitle: '¡Ya tienes todas las pieles, ropas y auras! Recibes un botín dorado.',
        rarity: 'LEGENDARIO',
        accentHex: '#FDE68A',
        isDuplicate: true,
        bonusPearls,
        bonusNacar,
      };
      this.recordLog('TESORO', 'Cofre dorado completo', `Todas las pieles ya estaban desbloqueadas (+${bonusNacar} nácar, +${bonusPearls} Perlas).`);
    } else {
      const totalWeight = lockedPool.reduce((acc, item) => acc + RARITY_META[item.rarity].weight, 0);
      let roll = Math.random() * totalWeight;
      let chosen = lockedPool[0];
      for (const item of lockedPool) {
        roll -= RARITY_META[item.rarity].weight;
        if (roll <= 0) {
          chosen = item;
          break;
        }
      }

      if (chosen.category === 'GLAZE') this.unlockedGlazes.add(chosen.itemId);
      else if (chosen.category === 'ACCESSORY') this.unlockedAccessories.add(chosen.itemId as CrabAccessory);
      else if (chosen.category === 'AURA') this.unlockedAuras.add(chosen.itemId as CrabAura);

      const bonusNacar = this.grantNacar(4);
      reward = {
        id: uid('rew'),
        category: chosen.category,
        itemId: chosen.itemId,
        title: chosen.title,
        subtitle: chosen.subtitle,
        rarity: chosen.rarity,
        accentHex: chosen.accentHex,
        isDuplicate: false,
        bonusPearls: 0,
        bonusNacar,
      };
      this.recordLog(
        'TESORO',
        `Cofre abierto: ${chosen.title}`,
        `Nuevo objeto (${RARITY_META[chosen.rarity].label}) añadido a tu Inventario.`
      );
    }

    this.pendingChestReward = reward;
    soundEngine.playChestOpen();
    this.saveGame();
    this.emitHud();
    return { ok: true, message: `¡Obtuviste ${reward.title}!`, reward };
  }

  public dismissChestReward() {
    this.pendingChestReward = null;
    this.emitHud();
  }

  public applyChestRewardNow(): { ok: boolean; message: string } {
    const reward = this.pendingChestReward;
    if (!reward) return { ok: false, message: 'No hay recompensa pendiente.' };

    if (reward.category === 'TERRARIUM') {
      const res = this.selectTerrariumStyle(reward.itemId as TerrariumStyleId);
      this.pendingChestReward = null;
      this.emitHud();
      return res;
    }

    if (reward.category === 'GLAZE' || reward.category === 'ACCESSORY' || reward.category === 'AURA') {
      const targetCrab =
        (this.selectedType === 'CRAB' && this.selectedId
          ? this.crabs.find((c) => c.id === this.selectedId)
          : undefined) ?? this.crabs[0];
      if (!targetCrab) {
        this.pendingChestReward = null;
        this.emitHud();
        return { ok: false, message: 'No hay cangrejo disponible para equipar.' };
      }
      this.selectedType = 'CRAB';
      this.selectedId = targetCrab.id;
      if (reward.category === 'GLAZE') {
        const hex = CRAB_GLAZES.find((g) => g.id === reward.itemId)?.hex ?? null;
        this.customizeCrab(targetCrab.id, { glaze: hex });
      } else if (reward.category === 'ACCESSORY') {
        this.customizeCrab(targetCrab.id, { accessory: reward.itemId as CrabAccessory });
      } else if (reward.category === 'AURA') {
        this.customizeCrab(targetCrab.id, { aura: reward.itemId as CrabAura });
      }
      this.pendingChestReward = null;
      this.emitHud();
      return { ok: true, message: `Equipado en ${targetCrab.name}.` };
    }

    this.pendingChestReward = null;
    this.emitHud();
    return { ok: true, message: 'Recompensa recogida.' };
  }

  public transferCrabToHabitat(crabId: string, destination: HabitatMode): { ok: boolean; message: string } {
    const source: HabitatMode = destination === 'BEACH' ? 'TERRARIUM' : 'BEACH';
    const destLabel = destination === 'TERRARIUM' ? 'Terrario' : 'Playa';
    const sourceLabel = source === 'TERRARIUM' ? 'Terrario' : 'Playa';

    const sourceIsActive = this.activeHabitat === source;
    const sourceCrabs = sourceIsActive ? this.crabs : this.inactiveZones[source]?.crabs;
    const destCrabs = this.activeHabitat === destination ? this.crabs : this.inactiveZones[destination]?.crabs;

    if (!sourceCrabs || !destCrabs) {
      return { ok: false, message: 'Zona de hábitat no disponible todavía.' };
    }

    const idx = sourceCrabs.findIndex((c) => c.id === crabId);
    if (idx === -1) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Ese cangrejo ya no está en ${sourceLabel}.` };
    }

    const crab = sourceCrabs[idx];
    if (crab.behavior === 'BURROWED_MOLTING') {
      soundEngine.playWarnTap();
      return { ok: false, message: `${crab.name} está mudando bajo tierra; espera a que salga.` };
    }
    if (sourceCrabs.length <= 1) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Deja al menos 1 cangrejo en ${sourceLabel}.` };
    }

    const destMax = this.getMaxPopulationFor(destination);
    if (destCrabs.length >= destMax) {
      soundEngine.playWarnTap();
      return {
        ok: false,
        message: `${destLabel} lleno (${destCrabs.length}/${destMax}). Expande el recinto o traslada otro primero.`,
      };
    }

    // Cleanly detach burrow, courtship, spar, carry & selection references in source zone
    if (sourceIsActive) {
      if (crab.burrowId) {
        const br = this.burrows.find((b) => b.id === crab.burrowId);
        if (br) {
          br.crabId = null;
          if (br.kind === 'TRAPPED' || br.kind === 'REST') br.kind = 'ABANDONED';
        }
        crab.burrowId = null;
      }
      if (crab.sparPartnerId) this.endSpar(crab);
      if (crab.courtshipPartnerId) this.cancelCourtship(crab);
      if (this.carriedCrabId === crab.id) this.carriedCrabId = null;
      if (this.selectedType === 'CRAB' && this.selectedId === crab.id) {
        this.selectedType = null;
        this.selectedId = null;
      }
    } else {
      const z = this.inactiveZones[source]!;
      if (crab.burrowId) {
        const br = z.burrows.find((b) => b.id === crab.burrowId);
        if (br) {
          br.crabId = null;
          if (br.kind === 'TRAPPED' || br.kind === 'REST') br.kind = 'ABANDONED';
        }
        crab.burrowId = null;
      }
      if (crab.courtshipPartnerId) {
        const partner = z.crabs.find((o) => o.id === crab.courtshipPartnerId);
        if (partner) {
          partner.courtshipPartnerId = null;
          partner.courtshipRole = null;
          partner.courtshipProgress = 0;
          if (partner.behavior === 'COURTING') partner.behavior = 'FORAGING';
        }
      }
    }

    sourceCrabs.splice(idx, 1);

    let spawnX = 480;
    let spawnY = 360;
    if (this.activeHabitat !== destination) {
      const destLv = this.inactiveZones[destination]?.mapLevel ?? 1;
      const destB = this.getBoundsFor(destination, destLv);
      spawnX = randRange(destB.minX + 42, destB.maxX - 110);
      spawnY = randRange(destB.minY + 42, destB.maxY - 48);
    }

    const arrived: Crab = {
      ...crab,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      behavior: 'FORAGING',
      behaviorTimer: 2.5,
      burrowId: null,
      sparPartnerId: null,
      courtshipPartnerId: null,
      courtshipRole: null,
      courtshipProgress: 0,
      hydration: Math.max(55, crab.hydration),
      health: Math.max(50, crab.health),
      targetX: spawnX,
      targetY: spawnY,
      emote: 'HEART',
      emoteTimer: 2.2,
      submersion: 0,
      waterPitch: 0,
    };

    if (this.activeHabitat === destination) {
      this.spawnCrabArrival(arrived, 'TRANSFER');
      destCrabs.push(arrived);
      this.selectedType = 'CRAB';
      this.selectedId = arrived.id;
      this.locatePing = { x: arrived.x, y: arrived.y, life: 1.6, maxLife: 1.6 };
      this.spawnNote(arrived.x, arrived.y - 24, `¡${arrived.name} llegó a ${destLabel}!`, '#86EFAC');
    } else {
      arrived.behavior = 'EMERGING';
      arrived.behaviorTimer = 1.1;
      arrived.arrivalSource = 'TRANSFER';
      arrived.arrivalDuration = 1.0;
      arrived.arrivalTimer = 1.0;
      arrived.arrivalDelay = 0;
      destCrabs.push(arrived);
      this.spawnNote(crab.x, crab.y - 20, `${crab.name} enviado a ${destLabel}`, '#67E8F9');
    }

    soundEngine.playCourtshipChime();
    this.saveGame();
    this.emitHud();
    return { ok: true, message: `${arrived.name} trasladado a ${destLabel}.` };
  }

  public storeCrabInInventory(crabId: string): { ok: boolean; message: string } {
    const dest: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    return this.transferCrabToHabitat(crabId, dest);
  }

  public deployCrabFromInventory(crabId: string): { ok: boolean; message: string } {
    return this.transferCrabToHabitat(crabId, this.activeHabitat);
  }

  public selectTerrariumStyle(styleId: TerrariumStyleId, switchToTerrarium = true): { ok: boolean; message: string } {
    this.unlockedTerrariums.add(styleId);
    this.activeTerrariumStyle = styleId;
    const info = TERRARIUM_STYLES[styleId];
    if (switchToTerrarium && this.activeHabitat !== 'TERRARIUM') {
      this.switchHabitatMode('TERRARIUM');
    }
    soundEngine.playExpandMap();
    this.spawnNote(WORLD_W * 0.5, 115, `Terrario activo: ${info.name}`, info.accentHex);
    this.saveGame();
    this.emitHud();
    return { ok: true, message: `Terrario cambiado a ${info.name}.` };
  }

  public digSelectedBurrow() {
    if (this.paused || this.selectedType !== 'BURROW' || !this.selectedId) return;
    const b = this.burrows.find((br) => br.id === this.selectedId);
    if (!b) return;
    this.performDig(b.x, b.y);
    this.emitHud();
  }

  public handleSecondaryPointerDown(clientX: number, clientY: number) {
    soundEngine.unlock();
    if (this.paused) return;
    const p = this.screenToWorld(clientX, clientY);
    this.guideAt(p.x, p.y);
  }

  private guideAt(x: number, y: number) {
    this.pointerX = x;
    this.pointerY = y;
    if (!this.isWithinUnlockedBounds(x, y)) {
      this.spawnNote(x, y - 12, 'Zona bloqueada · Expande el mapa en la Tienda', '#FDE68A');
      soundEngine.playWarnTap();
      return;
    }
    this.guideCrabTo(x, y);
    this.emitHud();
  }

  public handlePointerDown(clientX: number, clientY: number, pointerType?: string) {
    soundEngine.unlock();
    if (this.paused) return;
    if (pointerType === 'touch') this.isTouchDevice = true;
    this.pointerDown = true;
    this.longPressFired = false;
    this.longPressTimer = 0;
    const p = this.screenToWorld(clientX, clientY);
    this.longPressStart = { x: p.x, y: p.y };
    this.pointerX = p.x;
    this.pointerY = p.y;

    if (!this.isWithinUnlockedBounds(p.x, p.y)) {
      this.spawnNote(p.x, p.y - 12, 'Zona bloqueada · Expande el mapa en la Tienda', '#FDE68A');
      soundEngine.playWarnTap();
      return;
    }

    const hitMult = this.getHitToleranceMultiplier();

    // Active click-to-scare counterplay against aerial predators
    if (this.predator.active && this.predator.state !== 'LEAVING') {
      const birdVisualY = this.predator.y - this.predator.diveAltitude * 78;
      const hitBird =
        dist(p.x, p.y, this.predator.x, birdVisualY) < 62 * hitMult ||
        dist(p.x, p.y, this.predator.x, this.predator.y) < 52 * hitMult;
      const targetCrab = this.predator.targetCrabId
        ? this.crabs.find((c) => c.id === this.predator.targetCrabId)
        : null;
      const hitTargetZone =
        targetCrab &&
        this.activeTool !== 'PLANT' &&
        (this.predator.state === 'CIRCLING' || this.predator.state === 'DIVING') &&
        dist(p.x, p.y, targetCrab.x, targetCrab.y) < 42 * hitMult;

      if (hitBird || hitTargetZone) {
        const wasHunting = this.predator.state === 'CIRCLING' || this.predator.state === 'DIVING';
        const birdLabel = this.predator.species === 'GULL' ? 'Gaviota' : 'Garza';
        this.predator.state = 'LEAVING';
        this.predator.targetCrabId = null;
        this.predator.vx = this.predator.x < WORLD_W * 0.5 ? -290 : 290;
        this.predator.vy = -55;
        const gain = this.grantNacar(6);
        const pearlGain = wasHunting ? this.grantPearls(3) : 0;
        this.progressQuest('SCARE', 1);
        soundEngine.playPredatorScare();
        this.spawnSandBurst(this.predator.x, birdVisualY, 10, '#F8FAFC');
        this.spawnNote(
          p.x,
          p.y - 24,
          pearlGain > 0
            ? `¡${birdLabel} ahuyentada! +${gain} nácar · +${pearlGain} Perlas`
            : `¡${birdLabel} ahuyentada! +${gain} nácar`,
          '#86EFAC'
        );
        if (wasHunting && targetCrab) {
          this.recordLog(
            'DEPREDADOR',
            `${birdLabel} ahuyentada`,
            `Espantaste al ave costera antes de que alcanzara a ${targetCrab.name} (+${gain} nácar, +${pearlGain} Perlas).`,
            targetCrab.species
          );
        }
        this.emitHud();
        return;
      }
    }

    // Collect floating Play Store-style reward bottles/chests
    for (let i = 0; i < this.rewardBottles.length; i++) {
      if (dist(p.x, p.y, this.rewardBottles[i].x, this.rewardBottles[i].y) < 32 * hitMult) {
        this.collectRewardBottle(i);
        this.updateHoveredHint();
        this.emitHud();
        return;
      }
    }

    // Collect shoreline tide finds with any active tool
    for (let i = 0; i < this.tideFinds.length; i++) {
      if (dist(p.x, p.y, this.tideFinds[i].x, this.tideFinds[i].y) < 28) {
        this.collectTideFind(i);
        this.updateHoveredHint();
        this.emitHud();
        return;
      }
    }

    // Clean rotten food or scrape mold with Observe / Dig
    if (this.activeTool === 'OBSERVE' || this.activeTool === 'DIG') {
      if (this.tryCleanAt(p.x, p.y, this.activeTool === 'DIG')) {
        this.updateHoveredHint();
        this.emitHud();
        return;
      }
    }

    switch (this.activeTool) {
      case 'OBSERVE':
        this.performInspect(p.x, p.y);
        break;
      case 'DIG':
        this.performDig(p.x, p.y);
        break;
      case 'FEED':
        this.performFeed(p.x, p.y);
        break;
      case 'MIST':
        this.performMist(p.x, p.y);
        break;
      case 'PLANT':
        this.performPlant(p.x, p.y);
        break;
      case 'DECOR':
        this.performDecor(p.x, p.y);
        break;
    }
    this.updateHoveredHint();
    this.emitHud();
  }

  // ==================== EVOLUTION & HABITAT PRESTIGE ====================
  public setEvolutionFocus(focus: EvolutionFocus) {
    this.evolutionFocus = focus;
    this.emitHud();
  }

  public boostMutation(
    preferredCrabId?: string,
    targetBranch?: ActiveEvolutionBranch,
    allowReorient = false
  ): { ok: boolean; message: string } {
    const picked = pickMutationCandidate(
      this.crabs.map((c) => ({
        id: c.id,
        name: c.name,
        evolutionBranch: c.evolutionBranch,
        evolutionTier: c.evolutionTier,
        moltCount: c.moltCount,
        growthProgress: c.growthProgress,
      })),
      preferredCrabId,
      targetBranch,
      (id) => {
        const cr = this.crabs.find((item) => item.id === id);
        return cr ? this.resolveEvolutionBranch(cr) : 'ARMORED';
      },
      allowReorient
    );

    if (!picked) {
      return { ok: false, message: 'Todos los cangrejos ya alcanzaron la mutación ápice (N3).' };
    }

    const cost = picked.isReorient ? EVOLUTION_REORIENT_COST : getEvolutionTierCost(picked.nextTier);
    if (this.nacar < cost) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Necesitas ${cost} nácar para ${picked.isReorient ? 'reorientar la rama' : `despertar Nivel ${picked.nextTier}`}.` };
    }

    const target = this.crabs.find((c) => c.id === picked.crabId);
    if (!target) {
      return { ok: false, message: 'No se encontró un cangrejo elegible.' };
    }

    this.nacar -= cost;
    const branch = picked.branch;
    const tier = picked.nextTier;
    target.evolutionBranch = branch;
    target.evolutionTier = tier;
    target.moltCount = Math.max(target.moltCount, tier === 1 ? 2 : tier === 2 ? 4 : 6);

    for (let t = 1; t <= tier; t++) {
      this.unlockedEvolutionNodes.add(`${branch}_${t}`);
    }

    const nodeInfo = EVOLUTION_TREE[branch].nodes[tier - 1];
    target.health = tier >= 2 ? 100 : clamp(target.health + 20, 0, 100);
    target.calcium = tier >= 2 ? 100 : clamp(target.calcium + 22, 0, 100);

    soundEngine.playMoltComplete();
    this.spawnSandBurst(target.x, target.y, tier === 3 ? 18 : 13, nodeInfo.accentHex);

    if (picked.isReorient) {
      this.spawnNote(target.x, target.y - 28, `¡Rama reorientada! ${target.name}: ${nodeInfo.title}`, nodeInfo.accentHex);
      this.recordLog(
        'EVOLUCION',
        `Reorientación: ${target.name} (${nodeInfo.title})`,
        `${SPECIES_GUIDE[target.species].commonName} reorientó su linaje hacia ${nodeInfo.title}: ${nodeInfo.survivalEffect}`,
        target.species
      );
      this.evaluateAchievements(true);
      this.emitHud();
      return { ok: true, message: `${target.name} reorientó su evolución a ${nodeInfo.title}.` };
    }

    const prefix = tier === 3 ? '¡Ápice evolutivo!' : tier === 2 ? '¡Evolución avanzada!' : '¡Mutación inducida!';
    this.spawnNote(target.x, target.y - 28, `${prefix} ${target.name}: ${nodeInfo.title}`, nodeInfo.accentHex);
    this.pushSpecialEvent(createEvolutionEventNotice(target.name, nodeInfo.title, tier, uid('sev')));
    this.recordLog(
      'EVOLUCION',
      `${tier === 3 ? 'Ápice evolutivo' : 'Mutación'}: ${target.name} (${nodeInfo.title})`,
      `${SPECIES_GUIDE[target.species].commonName} alcanzó Nivel ${tier} (${nodeInfo.title}): ${nodeInfo.survivalEffect}`,
      target.species
    );
    this.evaluateAchievements(true);
    this.emitHud();
    return { ok: true, message: `${target.name} alcanzó ${nodeInfo.title} (Nivel ${tier}).` };
  }

  public advanceHabitat(): { ok: boolean; message: string } {
    if (this.mapLevel < 4) {
      soundEngine.playWarnTap();
      return { ok: false, message: 'Primero expande el recinto actual hasta el Nivel 4.' };
    }
    const advCost = this.getHabitatAdvanceCost();
    if (this.nacar < advCost) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Necesitas ${advCost} nácar para mudarte de hábitat.` };
    }

    this.nacar -= advCost;
    if (this.habitatTier < 4) {
      this.habitatTier = (this.habitatTier + 1) as HabitatTier;
    } else {
      this.prestigeCycles++;
    }
    this.unlockedTerrariums = this.allTerrariumIds();
    this.chestsAvailable++;
    const pearlBonus = this.grantPearls(15);

    soundEngine.playExpandMap();
    this.resetWorld(true, true);
    this.evaluateAchievements(true);
    const nextInfo = HABITAT_TIERS[this.habitatTier];
    this.spawnNote(
      WORLD_W * 0.5,
      115,
      `¡Nuevo hábitat: ${nextInfo.name}! Bono ×${this.getNacarMultiplier().toFixed(2)} · +${pearlBonus} Perlas · +1 Cofre`,
      '#FDE68A'
    );
    return { ok: true, message: `Traslado completado a ${nextInfo.name} (+${pearlBonus} Perlas y +1 Cofre).` };
  }

  private resolveEvolutionBranch(crab: Crab): Exclude<EvolutionBranch, 'NONE'> {
    if (this.evolutionFocus !== 'AUTO') {
      return this.evolutionFocus;
    }
    if (crab.species === 'BLUE_ESTUARY' || crab.species === 'LAND_RED' || crab.species === 'COCONUT') return 'ARMORED';
    if (crab.species === 'HERMIT' || crab.species === 'DECORATOR' || crab.waterDepth > 0.1) return 'AMPHIBIOUS';
    return 'AGILE';
  }

  // ==================== SHOP & PROGRESSION ACTIONS ====================
  public buyShopItem(itemId: ShopItemId): { ok: boolean; message: string } {
    if (itemId === 'EXPAND_MAP') {
      if (this.mapLevel >= 4) {
        return { ok: false, message: 'El recinto actual ya está al máximo; puedes mudarte a un nuevo hábitat.' };
      }
      const nextLv = (this.mapLevel + 1) as MapLevel;
      const cost = this.getScaledShopCost(MAP_LEVEL_INFO[nextLv].upgradeCost);
      if (this.nacar < cost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${cost} nácar para expandir.` };
      }
      this.nacar -= cost;
      this.mapLevel = nextLv;
      this.applyMapExpansionEffects(nextLv);
      this.resize();
      soundEngine.playExpandMap();
      this.emitHud();
      return { ok: true, message: `${MAP_LEVEL_INFO[nextLv].name} desbloqueado.` };
    }

    if (itemId === 'BOOST_FRENZY') {
      if (this.frenzyTimer > 0) {
        return { ok: false, message: `Frenesí de Nácar ya activo (${Math.ceil(this.frenzyTimer)}s).` };
      }
      if (this.frenzyCooldown <= 0) {
        this.frenzyTimer = 45;
        this.frenzyCooldown = 90;
        soundEngine.playMoltComplete();
        this.spawnNote(WORLD_W * 0.5, 112, '¡Frenesí ×2 activado gratis por 45s!', '#FDE68A');
        this.emitHud();
        return { ok: true, message: 'Frenesí de Nácar ×2 activado (45s).' };
      }
      const pearlCost = 8;
      if (this.pearls < pearlCost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Espera ${Math.ceil(this.frenzyCooldown)}s o usa ${pearlCost} Perlas.` };
      }
      this.pearls -= pearlCost;
      this.frenzyTimer = 45;
      this.frenzyCooldown = 90;
      soundEngine.playPurchase();
      this.spawnNote(WORLD_W * 0.5, 112, '¡Frenesí ×2 recargado con Perlas (45s)!', '#FDE68A');
      this.emitHud();
      return { ok: true, message: 'Frenesí de Nácar ×2 activado.' };
    }

    if (itemId === 'BOOST_MOLT') {
      if (this.moltBoostTimer > 0) {
        return { ok: false, message: `Pulso de Ecdisis ya activo (${Math.ceil(this.moltBoostTimer)}s).` };
      }
      if (this.moltBoostCooldown <= 0) {
        this.moltBoostTimer = 45;
        this.moltBoostCooldown = 110;
        soundEngine.playMoltComplete();
        this.spawnNote(WORLD_W * 0.5, 112, '¡Pulso de Ecdisis ×2.5 activado gratis (45s)!', '#67E8F9');
        this.emitHud();
        return { ok: true, message: 'Pulso de Ecdisis ×2.5 activado (45s).' };
      }
      const pearlCost = 10;
      if (this.pearls < pearlCost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Espera ${Math.ceil(this.moltBoostCooldown)}s o usa ${pearlCost} Perlas.` };
      }
      this.pearls -= pearlCost;
      this.moltBoostTimer = 45;
      this.moltBoostCooldown = 110;
      soundEngine.playPurchase();
      this.spawnNote(WORLD_W * 0.5, 112, '¡Pulso de Ecdisis ×2.5 recargado con Perlas!', '#67E8F9');
      this.emitHud();
      return { ok: true, message: 'Pulso de Ecdisis ×2.5 activado.' };
    }

    if (itemId === 'TIME_SKIP') {
      const pearlCost = 12;
      if (this.pearls < pearlCost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${pearlCost} Perlas para el Salto Temporal.` };
      }
      this.pearls -= pearlCost;
      const cycleNacar = this.computePassiveCycleNacar();
      const skipNacar = Math.max(24, Math.round((cycleNacar / PASSIVE_CYCLE_SEC) * 120));
      this.nacar += skipNacar;
      for (const c of this.crabs) {
        if (nextStage(c.stage) !== null || c.evolutionTier < 3) {
          c.growthProgress = clamp(c.growthProgress + 0.42, 0, 1.04);
        }
        if (c.behavior === 'BURROWED_MOLTING') {
          c.moltProgress = clamp(c.moltProgress + 0.55, 0, 0.99);
        }
      }
      soundEngine.playDiscovery();
      this.spawnNote(WORLD_W * 0.5, 112, `¡Salto Temporal +120s! +${skipNacar} nácar y crecimiento`, '#F9A8D4');
      this.emitHud();
      return { ok: true, message: `Adelanto de 120s completado (+${skipNacar} nácar).` };
    }

    if (itemId === 'AUTO_COLLECTOR') {
      if (this.hasAutoCollector) {
        return { ok: false, message: 'La Pinza Recolectora Automática ya está instalada.' };
      }
      const pearlCost = 24;
      if (this.pearls < pearlCost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${pearlCost} Perlas.` };
      }
      this.pearls -= pearlCost;
      this.hasAutoCollector = true;
      soundEngine.playPurchase();
      this.spawnNote(WORLD_W * 0.5, 112, '¡Pinza Recolectora Automática activada!', '#67E8F9');
      this.emitHud();
      return { ok: true, message: 'Pinza Recolectora Automática instalada.' };
    }

    if (itemId === 'UPGRADE_SHOVEL') {
      if (this.shovelLevel >= 3) {
        return { ok: false, message: 'Tu pala ya está al nivel máximo.' };
      }
      const cost = this.getScaledShopCost(this.shovelLevel === 1 ? 65 : 115);
      if (this.nacar < cost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${cost} nácar.` };
      }
      this.nacar -= cost;
      this.shovelLevel++;
      soundEngine.playPurchase();
      this.spawnNote(WORLD_W * 0.5, 110, `Pala nivel ${this.shovelLevel}: detecta vibraciones bajo la arena`, '#FDE68A');
      this.emitHud();
      return { ok: true, message: 'Pala mejorada.' };
    }

    if (itemId === 'MIST_SPRINKLER') {
      if (this.hasSprinkler) {
        return { ok: false, message: 'Ya instalaste el aspersor de bruma.' };
      }
      const cost = this.getScaledShopCost(85);
      if (this.nacar < cost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${cost} nácar.` };
      }
      this.nacar -= cost;
      this.hasSprinkler = true;
      soundEngine.playPurchase();
      this.spawnNote(WORLD_W * 0.5, 110, 'Aspersor de bruma instalado', '#93C5FD');
      this.emitHud();
      return { ok: true, message: 'Aspersor activado.' };
    }

    if (itemId === 'CALCIUM_ROCK') {
      const cost = this.getScaledShopCost(55);
      if (this.nacar < cost) {
        soundEngine.playWarnTap();
        return { ok: false, message: `Necesitas ${cost} nácar.` };
      }
      const b = this.getCurrentBounds();
      let placed = false;
      for (let attempt = 0; attempt < 25; attempt++) {
        const rx = randRange(b.minX + 60, b.maxX - 180);
        const ry = randRange(b.minY + 50, b.maxY - 60);
        if (this.isValidLand(rx, ry) && this.calciumRocks.every((r) => dist(rx, ry, r.x, r.y) > 95)) {
          this.calciumRocks.push({ id: uid('rk'), x: rx, y: ry, radius: 22 });
          placed = true;
          this.spawnNote(rx, ry - 20, 'Roca calcárea colocada', '#F5F5F4');
          break;
        }
      }
      if (!placed) {
        return { ok: false, message: 'No hay espacio libre en tierra firme.' };
      }
      this.nacar -= cost;
      soundEngine.playPurchase();
      this.emitHud();
      return { ok: true, message: 'Roca calcárea añadida.' };
    }

    return { ok: false, message: 'Artículo no reconocido.' };
  }

  private applyMapExpansionEffects(level: MapLevel) {
    // Relocation to Beach Mode or map expansion refreshes terrain/pool layout
    if (level === 2) {
      this.spawnSpeciesPair('GHOST', 980, 210);
      for (let i = 0; i < 4; i++) this.spawnHiddenSpot();
      this.spawnNote(WORLD_W * 0.55, 115, 'Zona de Arena Alta abierta · Llegan Cangrejos Fantasma', '#FDE68A');
      this.recordLog(
        'ECOSISTEMA',
        'Expansión: Zona de Arena Alta (Nivel 2)',
        'Se abre el sector nordeste con nuevos hallazgos enterrados y una pareja de Cangrejos Fantasma.',
        'GHOST'
      );
    } else if (level === 3) {
      this.mangroves.push(
        { id: uid('mng'), x: 145, y: 140, maturity: 0.96, swayOffset: 0.4, leafDropTimer: 8 },
        { id: uid('mng'), x: 148, y: 315, maturity: 0.88, swayOffset: 1.9, leafDropTimer: 11 }
      );
      this.spawnSpeciesPair('MANGROVE_TREE', 180, 220);
      if (this.habitatTier >= 2 && !this.discoveredSpecies.has('DECORATOR') && this.crabs.length + 2 <= this.getMaxPopulation()) {
        this.spawnSpeciesPair('DECORATOR', 740, 420);
      }
      for (let i = 0; i < 4; i++) this.spawnHiddenSpot();
      this.spawnNote(WORLD_W * 0.45, 115, 'Rincón de Manglar abierto · Llegan Cangrejos de Manglar', '#86EFAC');
      this.recordLog(
        'ECOSISTEMA',
        'Expansión: Rincón de Manglar (Nivel 3)',
        'Se desbloquea el sector de raíces aéreas y llegan dos Cangrejos de Manglar.',
        'MANGROVE_TREE'
      );
    } else if (level === 4) {
      this.spawnSpeciesPair('BLUE_ESTUARY', 220, 520);
      if (this.habitatTier >= 3 && !this.discoveredSpecies.has('COCONUT') && this.crabs.length + 2 <= this.getMaxPopulation()) {
        this.spawnSpeciesPair('COCONUT', 320, 480);
      }
      for (let i = 0; i < 5; i++) this.spawnHiddenSpot();
      this.spawnNote(
        WORLD_W * 0.5,
        115,
        'Recinto al máximo · Cangrejos Azules y mudanza de hábitat desbloqueada',
        '#93C5FD'
      );
      this.recordLog(
        'ECOSISTEMA',
        'Expansión: Recinto al Máximo (Nivel 4)',
        'Todo el espacio del hábitat actual quedó abierto con Cangrejos Azules y opción de mudanza en la Tienda.',
        'BLUE_ESTUARY'
      );
    }
    if (this.isTerrariumMode()) {
      const pool = this.getTerrariumPool();
      for (const fish of this.marineFish) {
        fish.x = pool.cx + randRange(-pool.rx * 0.5, pool.rx * 0.5);
        fish.y = pool.cy + randRange(-pool.ry * 0.5, pool.ry * 0.5);
      }
    }
  }

  private triggerArrivalEffects(c: Crab) {
    const depth = this.getWaterDepth(c.x, c.y);
    const ringColor = getArrivalRingColor(c.arrivalSource ?? 'PURCHASE');
    if (depth > 0.03) {
      c.wetTimer = 5.5;
      this.spawnWaterRipple(c.x, c.y + 3, 28, 0.88);
      this.spawnWaterRipple(c.x, c.y + 3, 16, 0.62);
      this.spawnWaterSplash(c.x, c.y + 2, 8);
      if (this.splashSoundCooldown <= 0) {
        soundEngine.playWaterSplash();
        this.splashSoundCooldown = 0.25;
      }
    } else {
      this.spawnSandBurst(c.x, c.y + 4, c.arrivalSource === 'HATCH' ? 8 : 11, ringColor);
    }
  }

  private spawnCrabArrival(
    crab: Crab,
    source: CrabArrivalSource,
    options?: {
      preferredPoint?: { x: number; y: number };
      preferWaterEdge?: boolean;
      delay?: number;
      exactOrigin?: boolean;
    }
  ) {
    const b = this.getCurrentBounds();
    const existingPoints = [
      ...this.crabs.filter((c) => c.id !== crab.id).map((c) => ({ x: c.x, y: c.y })),
      ...this.burrows.map((br) => ({ x: br.x, y: br.y })),
    ];
    const spot = selectArrivalSpot({
      bounds: b,
      existingPoints,
      isValidLand: (x, y) => this.isValidLand(x, y),
      isShallowShore: (x, y) => this.isShallowShoreline(x, y),
      preferredPoint: options?.preferredPoint ?? (options?.exactOrigin ? { x: crab.x, y: crab.y } : undefined),
      preferWaterEdge: options?.preferWaterEdge,
    });

    if (!options?.exactOrigin) {
      crab.x = spot.spawnX;
      crab.y = spot.spawnY;
    }
    crab.targetX = spot.targetX;
    crab.targetY = spot.targetY;

    const delay = options?.delay ?? 0;
    const duration = source === 'WILD_TIDE' ? 1.15 : source === 'HATCH' ? 0.85 : 1.05;
    const depth = this.getWaterDepth(crab.x, crab.y);
    crab.waterDepth = depth;
    crab.wasInWater = depth > 0;
    crab.submersion = depth > 0 ? clamp(0.35 + depth * 0.65, 0.35, 1) : 0;
    if (depth > 0) crab.wetTimer = 5.5;

    const motion = Math.atan2(crab.targetY - crab.y, crab.targetX - crab.x);
    crab.facing = motion + Math.PI * 0.5;
    crab.heading = crab.species === 'HERMIT' || crab.species === 'COCONUT' ? crab.facing : motion;
    crab.behavior = 'EMERGING';
    crab.behaviorTimer = 1.35;
    crab.arrivalSource = source;
    crab.arrivalDuration = duration;
    crab.arrivalTimer = duration;
    crab.arrivalDelay = delay;

    if (delay <= 0) {
      this.triggerArrivalEffects(crab);
    }
  }

  private spawnOverflowCrabInInactiveZone(
    species: CrabSpecies,
    sex: 'M' | 'F',
    otherMode: HabitatMode
  ) {
    const otherZone = this.inactiveZones[otherMode];
    if (!otherZone) return;
    const bounds = this.getBoundsFor(otherMode, otherZone.mapLevel);
    const existing = [
      ...otherZone.crabs.map((c) => ({ x: c.x, y: c.y })),
      ...otherZone.burrows.map((br) => ({ x: br.x, y: br.y })),
    ];

    const isOtherValidLand = (x: number, y: number): boolean => {
      if (x < bounds.minX + 18 || x > bounds.maxX - 18 || y < bounds.minY + 18 || y > bounds.maxY - 18) {
        return false;
      }
      if (otherMode === 'TERRARIUM') {
        const rx = clamp((bounds.maxX - bounds.minX) * 0.2, 78, 185);
        const ry = clamp((bounds.maxY - bounds.minY) * 0.22, 58, 138);
        const cx = bounds.maxX - rx - 22;
        const cy = bounds.maxY - ry - 20;
        return Math.hypot((x - cx) / rx, (y - cy) / ry) >= 1;
      }
      const c = clamp(Math.floor(x / CELL_W), 0, GRID_COLS - 1);
      const r = clamp(Math.floor(y / CELL_H), 0, GRID_ROWS - 1);
      const elev = otherZone.elevation[r * GRID_COLS + c] ?? 0.5;
      return elev >= 0.44;
    };

    const spot = selectArrivalSpot({
      bounds,
      existingPoints: existing,
      isValidLand: isOtherValidLand,
    });
    const crab = this.createCrab(species, sex, 'SUBADULTO', spot.spawnX, spot.spawnY);
    crab.targetX = spot.targetX;
    crab.targetY = spot.targetY;
    crab.behavior = 'EMERGING';
    crab.behaviorTimer = 1.35;
    crab.arrivalSource = 'PURCHASE';
    crab.arrivalDuration = 1.05;
    crab.arrivalTimer = 1.05;
    crab.arrivalDelay = 0;
    otherZone.crabs.push(crab);
  }

  private spawnSpeciesPair(
    species: CrabSpecies,
    prefX?: number,
    prefY?: number,
    activeCount = 2,
    otherCount = 0
  ) {
    const sexes: readonly ('M' | 'F')[] = ['M', 'F'];
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    let firstActiveCrab: Crab | null = null;
    const preferredPoint = prefX !== undefined && prefY !== undefined ? { x: prefX, y: prefY } : undefined;

    for (let i = 0; i < activeCount; i++) {
      const sex = sexes[i % 2];
      const crab = this.createCrab(species, sex, 'SUBADULTO', prefX ?? 480, prefY ?? 360);
      this.spawnCrabArrival(crab, 'PURCHASE', {
        preferredPoint,
        delay: i * 0.34,
      });
      this.crabs.push(crab);
      if (!firstActiveCrab) firstActiveCrab = crab;
    }

    for (let i = 0; i < otherCount; i++) {
      const sex = sexes[(activeCount + i) % 2];
      this.spawnOverflowCrabInInactiveZone(species, sex, otherMode);
    }

    if (firstActiveCrab) {
      this.locatePing = { x: firstActiveCrab.x, y: firstActiveCrab.y, life: 1.8, maxLife: 1.8 };
      this.spawnNote(
        firstActiveCrab.x,
        firstActiveCrab.y - 26,
        activeCount === 2
          ? `¡Llegaron 2 ${SPECIES_GUIDE[species].commonName}!`
          : `¡Llegó ${firstActiveCrab.name} (${SPECIES_GUIDE[species].commonName})!`,
        '#FDE68A'
      );
    }
    this.unlockSpecies(species);
  }

  // ==================== COASTAL EXPEDITIONS & SIGHTINGS ====================
  private getAllExistingCrabNames(): Set<string> {
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const otherCrabs = this.inactiveZones[otherMode]?.crabs ?? [];
    return new Set([...this.crabs, ...otherCrabs].map((c) => c.name));
  }

  public startExpedition(biomeId: ExpeditionBiomeId, baitId: ExpeditionBaitId): { ok: boolean; message: string } {
    if (this.expeditionState.status === 'IN_PROGRESS') {
      return { ok: false, message: 'Ya hay una expedición costera en curso.' };
    }
    if (this.expeditionState.status === 'READY' && this.expeditionState.candidates.length > 0) {
      return { ok: false, message: 'Primero revisa o acoge los avistamientos pendientes.' };
    }
    const biome = EXPEDITION_BIOMES[biomeId];
    if (this.habitatTier < biome.minHabitatTier) {
      soundEngine.playWarnTap();
      return {
        ok: false,
        message: `${biome.name} requiere ${HABITAT_TIERS[biome.minHabitatTier].name} (Hábitat ${biome.minHabitatTier}).`,
      };
    }
    const totalCost = getExpeditionTotalCost(biomeId, baitId);
    if (this.nacar < totalCost) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Necesitas ${totalCost} nácar para lanzar esta expedición.` };
    }
    this.nacar -= totalCost;
    this.expeditionState = {
      status: 'IN_PROGRESS',
      kind: 'EXPEDITION',
      biomeId,
      baitId,
      remainingSec: biome.durationSec,
      totalSec: biome.durationSec,
      candidates: [],
      completedCount: this.expeditionState.completedCount,
    };
    soundEngine.playPurchase();
    this.spawnNote(WORLD_W * 0.5, 110, `Expedición enviada a ${biome.name} (${biome.durationSec}s)`, '#67E8F9');
    this.emitHud();
    return { ok: true, message: `Explorando ${biome.name} con ${EXPEDITION_BAITS[baitId].name.toLowerCase()}.` };
  }

  public rushExpedition(): { ok: boolean; message: string } {
    if (this.expeditionState.status !== 'IN_PROGRESS') {
      return { ok: false, message: 'No hay ninguna expedición activa para acelerar.' };
    }
    if (this.pearls < EXPEDITION_RUSH_PEARL_COST) {
      soundEngine.playWarnTap();
      return { ok: false, message: `Necesitas ${EXPEDITION_RUSH_PEARL_COST} Perlas para regresar al instante.` };
    }
    this.pearls -= EXPEDITION_RUSH_PEARL_COST;
    this.completeActiveExpedition();
    return { ok: true, message: '¡Avistamientos listos para elegir!' };
  }

  private completeActiveExpedition() {
    const { biomeId, baitId } = this.expeditionState;
    const candidates = generateExpeditionCandidates({
      biomeId,
      baitId,
      discoveredSpecies: this.discoveredSpecies,
      existingNames: this.getAllExistingCrabNames(),
      count: 3,
    });
    this.expeditionState = {
      ...this.expeditionState,
      status: 'READY',
      remainingSec: 0,
      candidates,
      completedCount: this.expeditionState.completedCount + 1,
    };
    soundEngine.playDiscovery();
    const biome = EXPEDITION_BIOMES[biomeId];
    this.spawnNote(WORLD_W * 0.5, 112, `¡Regresó la expedición de ${biome.name}! 3 avistamientos listos`, '#FDE68A');
    this.pushSpecialEvent(createCoastalSightingNotice(biome.name, candidates.length, true, uid('sev')));
    this.emitHud();
  }

  public claimExpeditionCandidate(
    candidateId: string,
    destination: HabitatMode
  ): { ok: boolean; message: string } {
    if (this.expeditionState.status !== 'READY') {
      return { ok: false, message: 'No hay avistamientos disponibles.' };
    }
    const candidate = this.expeditionState.candidates.find((c) => c.id === candidateId);
    if (!candidate) {
      return { ok: false, message: 'No se encontró ese cangrejo avistado.' };
    }

    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const destCount =
      destination === this.activeHabitat ? this.crabs.length : this.inactiveZones[otherMode]?.crabs.length ?? 0;
    const destMax = this.getMaxPopulationFor(destination);
    if (destCount >= destMax) {
      soundEngine.playWarnTap();
      const destLabel = destination === 'TERRARIUM' ? 'Terrario' : 'Playa';
      return {
        ok: false,
        message: `${destLabel} está lleno (${destCount}/${destMax}). Elige el otro hábitat o amplía el recinto.`,
      };
    }

    const newcomer = this.createCrab(candidate.species, candidate.sex, candidate.stage, 500, 360);
    newcomer.name = candidate.name;
    newcomer.personality = candidate.personality;
    newcomer.favoriteFood = candidate.favoriteFood;
    newcomer.bond = candidate.bond;
    newcomer.calcium = candidate.calcium;
    newcomer.growthProgress = candidate.growthProgress;

    const source: CrabArrivalSource =
      this.expeditionState.kind === 'COASTAL_SIGHTING' ? 'WILD_TIDE' : 'EXPEDITION';

    if (destination === this.activeHabitat) {
      this.spawnCrabArrival(newcomer, source, { preferWaterEdge: true });
      this.setEmote(newcomer, 'HEART', 2.4);
      this.crabs.push(newcomer);
      this.locatePing = { x: newcomer.x, y: newcomer.y, life: 2.0, maxLife: 2.0 };
      this.spawnNote(
        newcomer.x,
        newcomer.y - 28,
        `¡Bienvenido ${newcomer.name}! (${SPECIES_GUIDE[candidate.species].commonName})`,
        '#FDE68A'
      );
    } else {
      const otherZone = this.inactiveZones[otherMode];
      if (!otherZone) {
        return { ok: false, message: 'Hábitat de destino no disponible.' };
      }
      const bounds = this.getBoundsFor(otherMode, otherZone.mapLevel);
      const existing = [
        ...otherZone.crabs.map((c) => ({ x: c.x, y: c.y })),
        ...otherZone.burrows.map((br) => ({ x: br.x, y: br.y })),
      ];
      const spot = selectArrivalSpot({
        bounds,
        existingPoints: existing,
        isValidLand: (x, y) => x >= bounds.minX + 20 && x <= bounds.maxX - 20 && y >= bounds.minY + 20 && y <= bounds.maxY - 20,
      });
      newcomer.x = spot.spawnX;
      newcomer.y = spot.spawnY;
      newcomer.targetX = spot.targetX;
      newcomer.targetY = spot.targetY;
      newcomer.behavior = 'EMERGING';
      newcomer.behaviorTimer = 1.35;
      newcomer.arrivalSource = source;
      newcomer.arrivalDuration = 1.05;
      newcomer.arrivalTimer = 1.05;
      newcomer.arrivalDelay = 0;
      otherZone.crabs.push(newcomer);
    }

    const wasNew = !this.discoveredSpecies.has(candidate.species);
    this.unlockSpecies(candidate.species);
    const notesBonus = this.grantNacar(EXPEDITION_FIELD_NOTES_NACAR);

    const destLabel = destination === 'TERRARIUM' ? 'Terrario' : 'Playa';
    const commonName = SPECIES_GUIDE[candidate.species].commonName;
    this.recordLog(
      'DESCUBRIMIENTO',
      `Acogido en ${destLabel}: ${newcomer.name}`,
      `${commonName} (${STAGE_LABELS[newcomer.stage]}) se unió desde ${EXPEDITION_BIOMES[this.expeditionState.biomeId].name} (+${notesBonus} nácar en notas de campo).`,
      candidate.species
    );

    this.expeditionState = {
      ...this.expeditionState,
      status: 'IDLE',
      kind: 'EXPEDITION',
      remainingSec: 0,
      totalSec: 0,
      candidates: [],
    };
    soundEngine.playPurchase();
    this.emitHud();
    return {
      ok: true,
      message: `${newcomer.name} llegó a ${destLabel} (+${notesBonus} nácar${wasNew ? ' · ¡Nueva especie!' : ''}).`,
    };
  }

  public dismissExpeditionCandidates(): { ok: boolean; message: string } {
    if (this.expeditionState.status !== 'READY') {
      return { ok: false, message: 'No hay avistamientos para liberar.' };
    }
    const notesBonus = this.grantNacar(EXPEDITION_FIELD_NOTES_NACAR);
    this.expeditionState = {
      ...this.expeditionState,
      status: 'IDLE',
      kind: 'EXPEDITION',
      remainingSec: 0,
      totalSec: 0,
      candidates: [],
    };
    soundEngine.playWaterSplash();
    this.emitHud();
    return { ok: true, message: `Avistamientos registrados en la costa (+${notesBonus} nácar).` };
  }

  private updateExpedition(dt: number) {
    if (this.expeditionState.status !== 'IN_PROGRESS') return;
    this.expeditionState.remainingSec = Math.max(0, this.expeditionState.remainingSec - dt);
    if (this.expeditionState.remainingSec <= 0) {
      this.completeActiveExpedition();
    }
  }

  private triggerWildTidalArrival() {
    if (this.expeditionState.status !== 'IDLE') return;
    const sighting = generateCoastalSightingCandidates({
      habitatTier: this.habitatTier,
      mapLevel: this.mapLevel,
      discoveredSpecies: this.discoveredSpecies,
      existingNames: this.getAllExistingCrabNames(),
    });
    this.expeditionState = {
      ...this.expeditionState,
      status: 'READY',
      kind: 'COASTAL_SIGHTING',
      biomeId: sighting.biomeId,
      baitId: 'NONE',
      remainingSec: 0,
      totalSec: 0,
      candidates: sighting.candidates,
    };
    soundEngine.playDiscovery();
    this.spawnNote(
      WORLD_W * 0.5,
      110,
      '¡Avistamiento en la orilla! Abre Expediciones [X] para elegir un cangrejo',
      '#67E8F9'
    );
    this.pushSpecialEvent(
      createCoastalSightingNotice(EXPEDITION_BIOMES[sighting.biomeId].name, sighting.candidates.length, false, uid('sev'))
    );
    this.recordLog(
      'ECOSISTEMA',
      'Avistamiento en la orilla',
      `La salud del hábitat atrajo ${sighting.candidates.length} ejemplares cerca de ${EXPEDITION_BIOMES[sighting.biomeId].name}. Revísalos en Expediciones.`,
      sighting.candidates[0]?.species
    );
    this.emitHud();
  }

  // ==================== TOOLS & DIRECT ENVIRONMENT INTERACTION ====================
  private performInspect(x: number, y: number) {
    const hitMult = this.getHitToleranceMultiplier();
    let closestCrab: Crab | null = null;
    let bestCrabDist = 34 * hitMult;
    for (const c of this.crabs) {
      if (c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING') continue;
      const d = dist(x, y, c.x, c.y);
      if (d < bestCrabDist) {
        bestCrabDist = d;
        closestCrab = c;
      }
    }

    if (closestCrab) {
      const alreadySelected = this.selectedType === 'CRAB' && this.selectedId === closestCrab.id;
      this.selectedId = closestCrab.id;
      this.selectedType = 'CRAB';
      // Care is resolved on release so that press-and-drag carries instead of petting
      this.pendingGrab = { crabId: closestCrab.id, startX: x, startY: y, wasSelected: alreadySelected };

      if (closestCrab.sparPartnerId) {
        this.endSpar(closestCrab);
      }

      if (!alreadySelected) {
        this.counters.inspected++;
        if (closestCrab.species === 'FIDDLER' && closestCrab.sex === 'M' && closestCrab.behavior === 'FORAGING') {
          closestCrab.behavior = 'WAVING';
          closestCrab.behaviorTimer = 2.4;
        }
        if (closestCrab.behavior === 'NAPPING') {
          closestCrab.behavior = 'FORAGING';
          closestCrab.behaviorTimer = 2.4;
        }
        if (closestCrab.z === 0) closestCrab.vz = 58;
        closestCrab.pauseTimer = 0.7;
        closestCrab.heading = Math.atan2(y - closestCrab.y, x - closestCrab.x) + Math.PI * 0.5;
        this.setEmote(closestCrab, closestCrab.bond >= 30 ? 'HEART' : 'NOTE', 1.4);
        soundEngine.playDropFood();
      }
      return;
    }

    let closestBurrow: Burrow | null = null;
    let bestBurrowDist = 36 * hitMult;
    for (const b of this.burrows) {
      const d = dist(x, y, b.x, b.y);
      if (d < bestBurrowDist) {
        bestBurrowDist = d;
        closestBurrow = b;
      }
    }

    if (closestBurrow) {
      this.selectedId = closestBurrow.id;
      this.selectedType = 'BURROW';
      this.spawnSandBurst(closestBurrow.x, closestBurrow.y, 4, BURROW_STYLE[closestBurrow.species].burstColor);
      return;
    }

    // Check mangroves (shake canopy for fresh leaves & particles)
    let closestMangrove: MangroveNode | null = null;
    let bestMangroveDist = 42 * hitMult;
    for (const m of this.mangroves) {
      const d = dist(x, y, m.x, m.y - 16);
      const dBase = dist(x, y, m.x, m.y);
      const best = Math.min(d, dBase);
      if (best < bestMangroveDist) {
        bestMangroveDist = best;
        closestMangrove = m;
      }
    }
    if (closestMangrove) {
      this.interactWithMangrove(closestMangrove);
      return;
    }

    // Check natural decor (corals, seagrass, coastal rocks)
    let closestDecor: DecorItem | null = null;
    let bestDecorDist = 30;
    for (const dItem of this.decorItems) {
      const d = dist(x, y, dItem.x, dItem.y);
      if (d < bestDecorDist) {
        bestDecorDist = d;
        closestDecor = dItem;
      }
    }
    if (closestDecor) {
      this.interactWithDecor(closestDecor);
      return;
    }

    // Check calcium rocks (scrape shell powder)
    let closestRock: CalciumRock | null = null;
    let bestRockDist = 30;
    for (const rk of this.calciumRocks) {
      const d = dist(x, y, rk.x, rk.y);
      if (d < bestRockDist) {
        bestRockDist = d;
        closestRock = rk;
      }
    }
    if (closestRock) {
      this.interactWithCalciumRock(closestRock);
      return;
    }

    // Check tidal water surface (splash & hydrate nearby crabs)
    if (this.getWaterDepth(x, y) > 0) {
      this.splashWaterAt(x, y);
      return;
    }

    // Open sand/mud tap
    this.tapSandAt(x, y);
  }

  private interactWithMangrove(m: MangroveNode) {
    m.shakeTimer = 0.65;
    soundEngine.playPlant();
    const season = this.getSeason();
    const particleColors =
      season === 'OTONO'
        ? ['#D97706', '#B45309', '#F59E0B']
        : season === 'PRIMAVERA'
        ? ['#4ADE80', '#DCFCE7', '#86EFAC']
        : ['#4ADE80', '#2D6A4F', '#86EFAC'];

    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: m.x + randRange(-26, 26),
        y: m.y - randRange(16, 42),
        vx: randRange(-38, 38),
        vy: randRange(-15, 22),
        size: randRange(2.4, 4.2),
        color: particleColors[i % particleColors.length],
        alpha: 0.92,
        life: 0,
        maxLife: randRange(0.55, 1.15),
        gravity: 48,
      });
    }

    if ((m.harvestCooldown ?? 0) <= 0) {
      m.harvestCooldown = 16;
      const b = this.getCurrentBounds();
      let dropped = false;
      for (let attempt = 0; attempt < 10; attempt++) {
        const lx = clamp(m.x + randRange(-48, 52), b.minX + 16, b.maxX - 35);
        const ly = clamp(m.y + randRange(8, 46), b.minY + 16, b.maxY - 22);
        if (this.isValidLand(lx, ly) && this.foodItems.length < 28) {
          const dropKind: FoodKind =
            season === 'PRIMAVERA' && Math.random() < 0.4 ? 'DETRITUS' : 'MANGROVE_LEAF';
          this.foodItems.push({
            id: uid('fd'),
            x: lx,
            y: ly,
            kind: dropKind,
            amount: 1,
            age: 0,
          });
          dropped = true;
          break;
        }
      }
      const gain = this.grantNacar(2);
      this.spawnNote(
        m.x,
        m.y - 46,
        dropped ? `¡Mangle sacudido! Alimento fresco (+${gain} nácar)` : `¡Mangle sacudido! +${gain} nácar`,
        '#86EFAC'
      );
    } else {
      this.spawnNote(m.x, m.y - 44, 'Follaje mecido', '#BBF7D0');
    }
  }

  private interactWithDecor(d: DecorItem) {
    d.pulseTimer = 0.85;
    const info = DECOR_LABELS[d.kind];
    if (d.kind === 'CORAL' || d.kind === 'SEAGRASS') {
      soundEngine.playWaterSplash();
      if (this.getWaterDepth(d.x, d.y) > 0) {
        this.spawnWaterRipple(d.x, d.y, 32, 0.72);
      }
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: d.x + randRange(-14, 14),
          y: d.y + randRange(-8, 6),
          vx: randRange(-12, 12),
          vy: randRange(-55, -24),
          size: randRange(2.0, 3.8),
          color: i % 2 === 0 ? '#E0F2FE' : '#67E8F9',
          alpha: 0.9,
          life: 0,
          maxLife: randRange(0.45, 0.85),
          gravity: -18,
        });
      }
    } else {
      soundEngine.playDropFood();
      this.spawnSandBurst(d.x, d.y, 8, '#D6D3D1');
    }

    if ((d.interactCooldown ?? 0) <= 0) {
      d.interactCooldown = 12;
      let cheered = 0;
      let attracted = 0;
      for (const c of this.crabs) {
        if (c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING') continue;
        if (dist(d.x, d.y, c.x, c.y) < 145) {
          c.happiness = clamp(c.happiness + (d.kind === 'DECOR_ROCK' ? 8 : 10), 0, 100);
          if (d.kind === 'DECOR_ROCK') {
            c.hunger = clamp(c.hunger + 6, 0, 100);
          } else {
            c.hydration = clamp(c.hydration + 6, 0, 100);
          }
          cheered++;
          if (attracted < 2 && c.behavior === 'FORAGING') {
            c.targetX = clamp(d.x + randRange(-26, 26), 24, WORLD_W - 24);
            c.targetY = clamp(d.y + randRange(-22, 22), 24, WORLD_H - 24);
            attracted++;
          }
        }
      }
      if (d.kind === 'DECOR_ROCK' && this.foodItems.length < 26 && this.isValidLand(d.x + 18, d.y + 8)) {
        this.foodItems.push({
          id: uid('fd'),
          x: d.x + randRange(-16, 18),
          y: d.y + randRange(6, 18),
          kind: 'DETRITUS',
          amount: 1,
          age: 0,
        });
      }
      const gain = this.grantNacar(2);
      this.spawnNote(
        d.x,
        d.y - 26,
        d.kind === 'DECOR_ROCK'
          ? `¡Roca volteada! Anfípodos frescos (+${gain} nácar)`
          : cheered > 0
          ? `¡${info.label} burbujeante! +Felicidad (${cheered}) · +${gain} nácar`
          : `¡${info.label} oxigenado! +${gain} nácar`,
        '#67E8F9'
      );
    } else {
      this.spawnNote(d.x, d.y - 22, info.label, '#E0F2FE');
    }
  }

  private interactWithCalciumRock(rk: CalciumRock) {
    rk.pulseTimer = 0.7;
    this.spawnSandBurst(rk.x, rk.y, 10, '#F5F5F4');
    if ((rk.interactCooldown ?? 0) <= 0) {
      rk.interactCooldown = 18;
      soundEngine.playDiscovery();
      for (const c of this.crabs) {
        if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && dist(rk.x, rk.y, c.x, c.y) < 135) {
          c.calcium = clamp(c.calcium + 16, 0, 100);
        }
      }
      if (this.foodItems.length < 26) {
        const b = this.getCurrentBounds();
        this.foodItems.push({
          id: uid('fd'),
          x: clamp(rk.x + randRange(-24, 24), b.minX + 16, b.maxX - 24),
          y: clamp(rk.y + randRange(12, 26), b.minY + 16, b.maxY - 24),
          kind: 'CALCIUM',
          amount: 1,
          age: 0,
        });
      }
      const gain = this.grantNacar(3);
      this.spawnNote(rk.x, rk.y - 26, `¡Polvo calcáreo raspado! +Calcio y +${gain} nácar`, '#FEF08A');
    } else {
      soundEngine.playDropFood();
      this.spawnNote(rk.x, rk.y - 22, 'Roca calcárea', '#F5F5F4');
    }
  }

  private splashWaterAt(x: number, y: number) {
    this.spawnWaterRipple(x, y, 38, 0.85);
    this.spawnWaterRipple(x, y, 22, 0.6);
    this.spawnWaterSplash(x, y, 10);
    if (this.splashSoundCooldown <= 0) {
      soundEngine.playWaterSplash();
      this.splashSoundCooldown = 0.24;
    }
    this.boostMoistureRadius(x, y, 75, 0.14);

    let refreshed = 0;
    for (const c of this.crabs) {
      if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && dist(x, y, c.x, c.y) < 115) {
        c.hydration = clamp(c.hydration + 10, 0, 100);
        c.happiness = clamp(c.happiness + 4, 0, 100);
        refreshed++;
      }
    }
    for (const fish of this.marineFish) {
      const fd = dist(x, y, fish.x, fish.y);
      if (fd < 140 && fd > 1) {
        fish.vx += ((fish.x - x) / fd) * 105;
        fish.vy += ((fish.y - y) / fd) * 105;
      }
    }
    if (refreshed > 0) {
      this.spawnNote(x, y - 22, `¡Chapoteo refrescante! (${refreshed})`, '#93C5FD');
    }
  }

  private tapSandAt(x: number, y: number) {
    this.sandTapRipples.push({ x, y, life: 0, maxLife: 0.55, color: '#FDE68A' });
    let reacted = 0;
    for (const c of this.crabs) {
      if (c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING') continue;
      const d = dist(x, y, c.x, c.y);
      if (d < 135) {
        c.facing = Math.atan2(y - c.y, x - c.x) + Math.PI * 0.5;
        if (c.species === 'FIDDLER' && c.sex === 'M' && c.behavior === 'FORAGING') {
          c.behavior = 'WAVING';
          c.behaviorTimer = 1.6;
        } else if (c.behavior === 'FORAGING' && d > 28) {
          c.targetX = x + randRange(-18, 18);
          c.targetY = y + randRange(-18, 18);
        }
        reacted++;
      }
    }
    if (this.selectedId && reacted === 0) {
      this.selectedId = null;
      this.selectedType = null;
    }
  }

  private guideCrabTo(x: number, y: number) {
    const isFree = (c: Crab) =>
      c.behavior === 'FORAGING' || c.behavior === 'WAVING' || c.behavior === 'EMERGING';
    let targetCrab: Crab | null = null;
    if (this.selectedType === 'CRAB' && this.selectedId) {
      const sel = this.crabs.find((c) => c.id === this.selectedId);
      if (sel && isFree(sel)) targetCrab = sel;
    }
    if (!targetCrab) {
      let bestDist = Infinity;
      for (const c of this.crabs) {
        if (!isFree(c)) continue;
        const d = dist(x, y, c.x, c.y);
        if (d < bestDist) {
          bestDist = d;
          targetCrab = c;
        }
      }
    }
    if (!targetCrab) {
      soundEngine.playWarnTap();
      this.spawnNote(x, y - 16, 'No hay cangrejos libres en superficie', '#FCA5A5');
      return;
    }

    const depth = this.getWaterDepth(x, y);
    const maxSafeDepth =
      targetCrab.species === 'BLUE_ESTUARY' || targetCrab.evolutionBranch === 'AMPHIBIOUS'
        ? 0.9
        : targetCrab.species === 'HERMIT'
        ? 0.45
        : 0.3;
    if (depth > maxSafeDepth) {
      soundEngine.playWarnTap();
      this.spawnNote(x, y - 16, `Agua muy profunda para ${targetCrab.name}`, '#93C5FD');
      return;
    }

    this.selectedId = targetCrab.id;
    this.selectedType = 'CRAB';
    targetCrab.behavior = 'FORAGING';
    targetCrab.targetX = x;
    targetCrab.targetY = y;
    targetCrab.behaviorTimer = 5.5;
    this.sandTapRipples.push({ x, y, life: 0, maxLife: 0.7, color: '#86EFAC' });
    if (depth > 0) this.spawnWaterRipple(x, y, 22, 0.65);
    soundEngine.playDropFood();
    this.spawnNote(x, y - 20, `Llamando a ${targetCrab.name}`, '#86EFAC');
  }

  private collectTideFind(index: number) {
    const tf = this.tideFinds[index];
    this.tideFinds.splice(index, 1);
    soundEngine.playDiscovery();
    if (this.getWaterDepth(tf.x, tf.y) > 0) {
      this.spawnWaterRipple(tf.x, tf.y, 30, 0.8);
      this.spawnWaterSplash(tf.x, tf.y, 8);
    } else {
      this.spawnSandBurst(tf.x, tf.y, 10, '#FDE68A');
    }

    if (tf.kind === 'CONCH' && this.giveShellToHermit(tf.x, tf.y)) {
      return;
    }

    if (tf.kind === 'CONCH') {
      const gain = this.grantNacar(12);
      if (this.foodItems.length < 28) {
        this.foodItems.push({ id: uid('fd'), x: tf.x, y: tf.y, kind: 'CALCIUM', amount: 1, age: 0 });
      }
      this.spawnNote(
        tf.x,
        tf.y - 24,
        this.isTerrariumMode() ? `¡Caracola de poza! +${gain} nácar` : `¡Caracola de orilla! +${gain} nácar`,
        '#FDE68A'
      );
    } else if (tf.kind === 'STARFISH') {
      const gain = this.grantNacar(10);
      for (const c of this.crabs) {
        if (dist(tf.x, tf.y, c.x, c.y) < 165) {
          c.happiness = clamp(c.happiness + 14, 0, 100);
        }
      }
      this.spawnNote(tf.x, tf.y - 24, `¡Estrella de mar! +Felicidad y +${gain} nácar`, '#FDA4AF');
    } else if (tf.kind === 'DRIFTWOOD') {
      const gain = this.grantNacar(8);
      if (this.foodItems.length < 28) {
        this.foodItems.push({ id: uid('fd'), x: tf.x, y: tf.y, kind: 'DETRITUS', amount: 1, age: 0 });
      }
      this.spawnNote(tf.x, tf.y - 24, `¡Madera húmeda! +Detritus y +${gain} nácar`, '#A7F3D0');
    } else {
      const gain = this.grantNacar(22);
      this.spawnNote(tf.x, tf.y - 24, `¡Ostra perlífera! +${gain} nácar`, '#F9A8D4');
      this.recordLog(
        'TESORO',
        this.isTerrariumMode() ? 'Ostra perlífera de la poza' : 'Ostra perlífera de la marea',
        this.isTerrariumMode()
          ? `Recogiste una ostra perlífera junto a la poza del terrario (+${gain} nácar).`
          : `Recogiste una ostra perlífera fresca en la orilla (+${gain} nácar).`
      );
    }
  }

  private giveShellToHermit(x: number, y: number): boolean {
    let best: Crab | null = null;
    let bestScore = Infinity;
    for (const c of this.crabs) {
      if (c.species !== 'HERMIT' || c.shellFit >= 0.75 || this.isBurrowedBehavior(c) || c.behavior === 'CARRIED') continue;
      const score = c.shellFit * 400 + dist(x, y, c.x, c.y);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (!best) return false;
    const hermit = best;
    // The hermit scuttles over to inspect and swap into the new conch
    hermit.shellFit = 1;
    hermit.happiness = clamp(hermit.happiness + 25, 0, 100);
    hermit.stress = 0;
    hermit.targetX = x;
    hermit.targetY = y;
    this.setEmote(hermit, 'STAR', 2.4);
    this.gainBond(hermit, 10);
    const gain = this.grantNacar(16);
    soundEngine.playMoltComplete();
    this.spawnSandBurst(hermit.x, hermit.y, 10, '#F5E6C8');
    this.spawnNote(hermit.x, hermit.y - 30, `¡${hermit.name} estrena caracola! (+${gain} nácar · +vínculo)`, '#FDE68A');
    this.recordLog(
      'ECOSISTEMA',
      `Mudanza de concha: ${hermit.name}`,
      `Le entregaste una caracola más amplia a ${hermit.name}; su abdomen blando ya no está apretado (+${gain} nácar).`,
      'HERMIT'
    );
    this.progressQuest('SHELL', 1);
    return true;
  }

  private spawnTideFind() {
    if (this.tideFinds.length >= 4) return;
    const b = this.getCurrentBounds();
    const kinds: TideFindKind[] = ['CONCH', 'STARFISH', 'DRIFTWOOD', 'PEARL_OYSTER'];
    const weights = [0.38, 0.28, 0.22, 0.12];
    let roll = Math.random();
    let kind: TideFindKind = 'CONCH';
    for (let i = 0; i < kinds.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        kind = kinds[i];
        break;
      }
    }

    const terrarium = this.isTerrariumMode();
    const pool = this.getTerrariumPool();

    for (let attempt = 0; attempt < 28; attempt++) {
      const x = terrarium
        ? clamp(pool.cx + randRange(-pool.rx * 1.35, pool.rx * 0.95), b.minX + 26, b.maxX - 24)
        : randRange(b.minX + 40, b.maxX - 24);
      const y = terrarium
        ? clamp(pool.cy + randRange(-pool.ry * 1.35, pool.ry * 0.95), b.minY + 26, b.maxY - 24)
        : randRange(b.minY + 40, b.maxY - 24);
      const depth = this.getWaterDepth(x, y);
      const nearShore = depth > 0 && depth < 0.38;
      const wetBeach = depth === 0 && this.moisture[this.gridIndexAt(x, y)] > (terrarium ? 0.46 : 0.56);
      if ((nearShore || wetBeach) && this.tideFinds.every((t) => dist(x, y, t.x, t.y) > 65)) {
        this.tideFinds.push({
          id: uid('tf'),
          x,
          y,
          kind,
          bobOffset: Math.random() * Math.PI * 2,
          age: 0,
        });
        return;
      }
    }
  }

  private updateHoveredHint() {
    if (!this.pointerInside || this.paused || !this.isWithinUnlockedBounds(this.pointerX, this.pointerY)) {
      this.hoveredHint = null;
      return;
    }
    const x = this.pointerX;
    const y = this.pointerY;

    if (this.predator.active && this.predator.state !== 'LEAVING') {
      const birdVisualY = this.predator.y - this.predator.diveAltitude * 78;
      if (dist(x, y, this.predator.x, birdVisualY) < 62 || dist(x, y, this.predator.x, this.predator.y) < 52) {
        this.hoveredHint = { x: this.predator.x, y: birdVisualY, r: 42, label: 'Clic: ahuyentar ave (+nácar)', color: '#FCA5A5' };
        return;
      }
    }

    for (const tf of this.tideFinds) {
      if (dist(x, y, tf.x, tf.y) < 28) {
        const labelMap: Record<TideFindKind, string> = {
          CONCH: 'Recoger caracola (+nácar)',
          STARFISH: 'Recoger estrella (+felicidad)',
          DRIFTWOOD: 'Recoger madera (+detritus)',
          PEARL_OYSTER: 'Recoger ostra perlífera (+nácar)',
        };
        this.hoveredHint = { x: tf.x, y: tf.y, r: 22, label: labelMap[tf.kind], color: '#FDE68A' };
        return;
      }
    }

    for (const bt of this.rewardBottles) {
      if (dist(x, y, bt.x, bt.y) < 32) {
        this.hoveredHint = {
          x: bt.x,
          y: bt.y,
          r: 22,
          label: bt.kind === 'PEARL_CHEST' ? 'Recoger cofre flotante (+Perlas)' : 'Recoger elixir (Frenesí ×2)',
          color: '#F9A8D4',
        };
        return;
      }
    }

    if (this.carriedCrabId) {
      const depth = this.getWaterDepth(x, y);
      this.hoveredHint = {
        x,
        y,
        r: 20,
        label: depth > 0 ? 'Suelta: chapuzón refrescante' : 'Suelta para dejarlo · Agita para lanzarlo suave',
        color: '#93C5FD',
      };
      return;
    }

    if (this.activeTool === 'OBSERVE' || this.activeTool === 'DIG') {
      const overCrab = this.crabs.some((c) => !this.isBurrowedBehavior(c) && dist(x, y, c.x, c.y) < 30);
      if (!overCrab || this.activeTool === 'DIG') {
        for (const m of this.moldPatches) {
          if (dist(x, y, m.x, m.y) < m.radius + 12) {
            this.hoveredHint = {
              x: m.x,
              y: m.y,
              r: m.radius + 6,
              label: this.activeTool === 'DIG' ? 'Excavar: eliminar hongo y airear' : 'Clic: raspar hongo (varias veces)',
              color: '#D9F99D',
            };
            return;
          }
        }
        const rotAge = this.getRotAge();
        for (const f of this.foodItems) {
          if (f.age > rotAge && dist(x, y, f.x, f.y) < 18) {
            this.hoveredHint = { x: f.x, y: f.y, r: 14, label: 'Clic: retirar restos podridos', color: '#D6D3D1' };
            return;
          }
        }
      }
    }

    if (this.activeTool !== 'OBSERVE') {
      this.hoveredHint = null;
      return;
    }

    for (const c of this.crabs) {
      if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && dist(x, y, c.x, c.y) < 36) {
        const isSel = this.selectedType === 'CRAB' && this.selectedId === c.id;
        this.hoveredHint = {
          x: c.x,
          y: c.y,
          r: 26,
          label: isSel && c.careCooldown <= 0 ? `Cuidar a ${c.name} ♥` : `${c.name} ♥`,
          color: '#FDA4AF',
        };
        return;
      }
    }

    for (const b of this.burrows) {
      if (dist(x, y, b.x, b.y) < 36) {
        this.hoveredHint = {
          x: b.x,
          y: b.y,
          r: b.radius + 10,
          label: b.kind === 'TRAPPED' ? 'Madriguera sellada (rescatar con Pala)' : 'Inspeccionar madriguera',
          color: b.kind === 'TRAPPED' ? '#FBBF24' : '#E6D5B8',
        };
        return;
      }
    }

    for (const m of this.mangroves) {
      if (Math.min(dist(x, y, m.x, m.y - 16), dist(x, y, m.x, m.y)) < 42) {
        this.hoveredHint = {
          x: m.x,
          y: m.y - 20,
          r: 36 * m.maturity,
          label: (m.harvestCooldown ?? 0) <= 0 ? 'Sacudir mangle (+hoja fresca)' : 'Mecer follaje de mangle',
          color: '#86EFAC',
        };
        return;
      }
    }

    for (const dItem of this.decorItems) {
      if (dist(x, y, dItem.x, dItem.y) < 30) {
        this.hoveredHint = {
          x: dItem.x,
          y: dItem.y,
          r: 24,
          label:
            dItem.kind === 'DECOR_ROCK'
              ? 'Voltear roca (+anfípodos)'
              : dItem.kind === 'CORAL'
              ? 'Tocar coral (+felicidad)'
              : 'Mover pradera (+oxígeno)',
          color: '#67E8F9',
        };
        return;
      }
    }

    for (const rk of this.calciumRocks) {
      if (dist(x, y, rk.x, rk.y) < 30) {
        this.hoveredHint = {
          x: rk.x,
          y: rk.y,
          r: 26,
          label: 'Raspar roca calcárea (+calcio)',
          color: '#FEF08A',
        };
        return;
      }
    }

    if (this.getWaterDepth(x, y) > 0) {
      this.hoveredHint = {
        x,
        y,
        r: 22,
        label: this.isTerrariumMode() ? 'Chapoteo en poza (clic/arrastre)' : 'Chapoteo de marea (clic/arrastre)',
        color: '#93C5FD',
      };
      return;
    }

    this.hoveredHint = null;
  }

  private performDig(x: number, y: number) {
    if (this.isSubmerged(x, y)) {
      this.spawnNote(x, y - 12, this.isTerrariumMode() ? 'Bajo el agua de la poza' : 'Bajo el agua de la marea', '#93C5FD');
      soundEngine.playWarnTap();
      return;
    }

    this.excavationsDone++;
    this.achievementStats.totalExcavations++;
    this.counters.dug++;
    this.progressDailyMission('DIG_SPOTS', 1);
    soundEngine.playDig(1);
    this.triggerShake(0.12, 3.2);

    const digRadius = 32 + (this.shovelLevel - 1) * 12;
    const nacarBonusMult = this.shovelLevel >= 2 ? 1.5 : 1;

    const centerIdx = this.gridIndexAt(x, y);
    const prevCenterOxygen = this.oxygen[centerIdx];
    this.craters[centerIdx] = 1.0;
    this.oxygen[centerIdx] = clamp(this.oxygen[centerIdx] + 0.28, 0, 1);

    const baseC = clamp(Math.floor(x / CELL_W), 0, GRID_COLS - 1);
    const baseR = clamp(Math.floor(y / CELL_H), 0, GRID_ROWS - 1);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const idx = clamp(baseR + dr, 0, GRID_ROWS - 1) * GRID_COLS + clamp(baseC + dc, 0, GRID_COLS - 1);
        this.oxygen[idx] = clamp(this.oxygen[idx] + 0.14, 0, 1);
      }
    }

    // 1. Check nearby burrows
    let targetBurrow: Burrow | null = null;
    let bestB = digRadius;
    for (const b of this.burrows) {
      const d = dist(x, y, b.x, b.y);
      if (d < bestB) {
        bestB = d;
        targetBurrow = b;
      }
    }

    const burstCol = targetBurrow ? BURROW_STYLE[targetBurrow.species].burstColor : '#D9C098';
    this.spawnSandBurst(x, y, 16, burstCol);

    if (targetBurrow) {
      if (targetBurrow.hasExuvia) {
        targetBurrow.hasExuvia = false;
        const armoredExuviaBoost = this.crabs.some((c) => c.evolutionBranch === 'ARMORED' && c.evolutionTier >= 3)
          ? 1.6
          : this.crabs.some((c) => c.evolutionBranch === 'ARMORED' && c.evolutionTier >= 1)
          ? 1.35
          : 1;
        const gain = this.grantNacar(Math.round(14 * nacarBonusMult * armoredExuviaBoost));
        this.foodItems.push({
          id: uid('fd'),
          x: targetBurrow.x + randRange(-14, 14),
          y: targetBurrow.y + randRange(-14, 14),
          kind: 'CALCIUM',
          amount: 1,
          age: 0,
        });
        soundEngine.playDiscovery();
        this.spawnNote(targetBurrow.x, targetBurrow.y - 22, `+${gain} nácar · Exuvia rica en calcio`, '#FDE68A');
        this.recordLog(
          'TESORO',
          'Exuvia calcificada recolectada',
          `Caparazón mudado recuperado de una madriguera (+${gain} nácar y calcio puro).`
        );
      }

      const occupant = targetBurrow.crabId ? this.crabs.find((c) => c.id === targetBurrow!.crabId) : null;
      if (occupant) {
        if (targetBurrow.kind === 'TRAPPED') {
          targetBurrow.kind = 'REST';
          targetBurrow.sealProgress = 0;
          targetBurrow.crabId = null;
          occupant.burrowId = null;
          occupant.behavior = 'EMERGING';
          occupant.behaviorTimer = 1.4;
          occupant.health = clamp(occupant.health + 18, 0, 100);
          occupant.hydration = clamp(occupant.hydration + 15, 0, 100);
          this.rescuedCount++;
          this.achievementStats.totalRescues++;
          this.progressDailyMission('CLEAN_HABITATS', 1);
          this.gainBond(occupant, 15);
          this.setEmote(occupant, 'HEART', 2.5);
          const gain = this.grantNacar(Math.round(20 * nacarBonusMult));
          soundEngine.playDiscovery();
          this.spawnNote(occupant.x, occupant.y - 28, `¡${occupant.name} rescatado! +${gain} nácar`, '#86EFAC');
          this.recordLog(
            'RESCATE',
            `Rescate de ${occupant.name}`,
            `Liberado de una madriguera sellada por arena reseca (+${gain} nácar).`,
            occupant.species
          );
          this.selectedId = occupant.id;
          this.selectedType = 'CRAB';
          return;
        }

        if (targetBurrow.kind === 'MOLT') {
          if (occupant.moltProgress < 0.85) {
            targetBurrow.disturbedCount++;
            if (targetBurrow.disturbedCount === 1) {
              soundEngine.playWarnTap();
              this.spawnNote(
                targetBurrow.x,
                targetBurrow.y - 24,
                '¡Muda blanda activa! Espera a que endurezca',
                '#FCA5A5'
              );
              this.selectedId = targetBurrow.id;
              this.selectedType = 'BURROW';
              return;
            } else {
              targetBurrow.kind = 'ABANDONED';
              targetBurrow.sealProgress = 0;
              targetBurrow.crabId = null;
              occupant.burrowId = null;
              occupant.behavior = 'FORAGING';
              occupant.softShellTimer = 10;
              occupant.health = clamp(occupant.health - 22, 10, 100);
              occupant.hitFlash = 0.5;
              soundEngine.playWarnTap();
              this.spawnNote(occupant.x, occupant.y - 26, 'Muda interrumpida (-salud)', '#F87171');
              return;
            }
          } else {
            this.completeMoltForCrab(occupant, targetBurrow);
            return;
          }
        }

        targetBurrow.sealProgress = 0;
        targetBurrow.crabId = null;
        occupant.burrowId = null;
        occupant.behavior = 'EMERGING';
        occupant.behaviorTimer = 1.2;
        const gain = this.grantNacar(Math.round(8 * nacarBonusMult));
        soundEngine.playDiscovery();
        this.spawnNote(occupant.x, occupant.y - 24, `¡Encontrado: ${occupant.name}! +${gain} nácar`, '#FDE68A');
        this.selectedId = occupant.id;
        this.selectedType = 'CRAB';
        return;
      } else if (targetBurrow.pellets > 0 || targetBurrow.sealProgress > 0.2) {
        targetBurrow.sealProgress = 0;
        targetBurrow.pellets = 0;
        this.progressDailyMission('CLEAN_HABITATS', 1);
        const gain = this.grantNacar(3);
        this.spawnNote(targetBurrow.x, targetBurrow.y - 18, `Madriguera aireada +${gain} nácar`, '#E7E5E4');
        return;
      }
    }

    if (prevCenterOxygen < 0.72) {
      this.progressDailyMission('CLEAN_HABITATS', 1);
    }

    // 2. Check hidden buried spots
    for (let i = 0; i < this.hiddenSpots.length; i++) {
      const spot = this.hiddenSpots[i];
      if (!spot.revealed && dist(x, y, spot.x, spot.y) < digRadius + 4) {
        spot.revealed = true;
        soundEngine.playDiscovery();
        this.progressQuest('TREASURE', 1);
        if (spot.kind === 'CALCIUM_SHELL') {
          const gain = this.grantNacar(Math.round(16 * nacarBonusMult));
          this.foodItems.push({ id: uid('fd'), x: spot.x, y: spot.y, kind: 'CALCIUM', amount: 1, age: 0 });
          this.spawnNote(spot.x, spot.y - 24, `¡Concha fósil! +${gain} nácar`, '#FEF08A');
          this.recordLog('TESORO', 'Tesoro hallado: Concha fósil', `Excavación fructífera con calcio mineral (+${gain} nácar).`);
        } else if (spot.kind === 'PEARL_NACAR') {
          const gain = this.grantNacar(Math.round(28 * nacarBonusMult));
          this.spawnNote(spot.x, spot.y - 24, `¡Concha nacarada! +${gain} nácar`, '#FDE68A');
          this.recordLog(
            'TESORO',
            'Tesoro hallado: Concha nacarada',
            this.isTerrariumMode()
              ? `Valioso hallazgo bajo el sustrato del terrario (+${gain} nácar).`
              : `Valioso hallazgo bajo la arena del estuario (+${gain} nácar).`
          );
        } else if (spot.kind === 'BURIED_DETRITUS') {
          const gain = this.grantNacar(Math.round(12 * nacarBonusMult));
          this.foodItems.push({ id: uid('fd'), x: spot.x, y: spot.y, kind: 'DETRITUS', amount: 1, age: 0 });
          this.spawnNote(spot.x, spot.y - 24, `¡Detritus orgánico! +${gain} nácar`, '#A7F3D0');
          this.recordLog('TESORO', 'Depósito de detritus enterrado', `Reserva orgánica desenterrada para la colonia (+${gain} nácar).`);
        } else if (spot.kind === 'DAMP_SPRING') {
          const gain = this.grantNacar(Math.round(12 * nacarBonusMult));
          this.boostMoistureRadius(spot.x, spot.y, 95, 0.45);
          this.spawnNote(spot.x, spot.y - 24, `¡Bolsa freática! +${gain} nácar`, '#93C5FD');
          this.recordLog('TESORO', 'Bolsa de agua freática abierta', `Hidrata naturalmente el sustrato cercano (+${gain} nácar).`);
        } else if (spot.kind === 'LOST_JUVENILE') {
          if (this.crabs.length >= this.getMaxPopulation()) {
            const gain = this.grantNacar(Math.round(24 * nacarBonusMult));
            const pearlBonus = this.grantPearls(2);
            this.spawnNote(
              spot.x,
              spot.y - 26,
              `¡Nido perlífero! Terrario lleno (${this.crabs.length}/${this.getMaxPopulation()}) · +${pearlBonus}P`,
              '#F9A8D4'
            );
            this.recordLog(
              'TESORO',
              'Nido perlífero bajo la arena',
              `El terrario alcanzó su límite (${this.crabs.length}/${this.getMaxPopulation()}). Hallaste +${gain} nácar y +${pearlBonus} Perlas para ampliarlo.`
            );
          } else {
            const pool: CrabSpecies[] = ['FIDDLER', 'LAND_RED', 'HERMIT'];
            if (this.mapLevel >= 2) pool.push('GHOST');
            if (this.mapLevel >= 3) pool.push('MANGROVE_TREE');
            if (this.mapLevel >= 4) pool.push('BLUE_ESTUARY');
            if (this.habitatTier >= 2 && this.discoveredSpecies.has('DECORATOR')) pool.push('DECORATOR');
            const sp = pool[Math.floor(Math.random() * pool.length)];
            const newborn = this.createCrab(sp, Math.random() > 0.5 ? 'M' : 'F', 'JUVENIL', spot.x, spot.y);
            this.spawnCrabArrival(newborn, 'EXCAVATION', { exactOrigin: true });
            newborn.behaviorTimer = 1.5;
            newborn.bond = 15;
            this.setEmote(newborn, 'HEART', 2.5);
            this.crabs.push(newborn);
            this.locatePing = { x: newborn.x, y: newborn.y, life: 1.5, maxLife: 1.5 };
            this.unlockSpecies(sp);
            const gain = this.grantNacar(Math.round(22 * nacarBonusMult));
            this.rescuedCount++;
            this.achievementStats.totalRescues++;
            this.spawnNote(spot.x, spot.y - 26, `¡Cría hallada: ${newborn.name}! +${gain} nácar`, '#86EFAC');
            this.pushSpecialEvent(
              createRescueBirthEventNotice(newborn.name, SPECIES_GUIDE[sp].commonName, newborn.id, uid('sev'))
            );
            this.recordLog(
              'RESCATE',
              `Cría refugiada encontrada: ${newborn.name}`,
              `Un juvenil de ${SPECIES_GUIDE[sp].commonName} emergió sano de la excavación (+${gain} nácar).`,
              sp
            );
          }
        }
        this.hiddenSpots.splice(i, 1);
        return;
      }
    }

    this.spawnNote(x, y - 16, '+Oxigenación del suelo', '#D6D3D1');
  }

  private performFeed(x: number, y: number) {
    if (this.isSubmerged(x, y)) {
      this.spawnNote(x, y - 14, this.isTerrariumMode() ? 'Colócalo sobre el sustrato seco o húmedo' : 'La marea arrastraría el alimento', '#93C5FD');
      soundEngine.playWarnTap();
      return;
    }
    const info = FOOD_LABELS[this.activeFoodKind];
    if (this.nacar < info.cost) {
      this.spawnNote(x, y - 14, `Falta nácar (${info.cost})`, '#FCA5A5');
      soundEngine.playWarnTap();
      return;
    }
    this.nacar -= info.cost;
    this.foodItems.push({
      id: uid('fd'),
      x,
      y,
      kind: this.activeFoodKind,
      amount: 1,
      age: 0,
      byPlayer: true,
    });
    this.counters.fed++;
    this.progressDailyMission('FEED_CRABS', 1);
    // Nearby crabs notice the food drop; gluttons and friends react immediately
    for (const c of this.crabs) {
      if (this.isBurrowedBehavior(c) || c.behavior === 'CARRIED') continue;
      const d = dist(x, y, c.x, c.y);
      const range = c.personality === 'GLOTON' ? 320 : 200;
      if (d < range && c.behavior === 'FORAGING' && (c.hunger < 90 || c.personality === 'GLOTON')) {
        c.targetX = x;
        c.targetY = y;
        c.pauseTimer = 0;
        if (c.favoriteFood === this.activeFoodKind) this.setEmote(c, 'STAR', 1.2);
      }
    }
    soundEngine.playDropFood();
    this.spawnSandBurst(x, y, 6, this.activeFoodKind === 'CALCIUM' ? '#F5F5F4' : '#84CC16');
  }

  private performMist(x: number, y: number) {
    this.boostMoistureRadius(x, y, 88, 0.36);
    soundEngine.playMist();
    this.counters.misted++;
    this.progressDailyMission('MIST_SUBSTRATE', 1);
    for (const m of this.moldPatches) {
      if (dist(x, y, m.x, m.y) < 90) m.radius = Math.min(34, m.radius + 1.5);
    }

    for (const c of this.crabs) {
      if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && dist(x, y, c.x, c.y) < 90) {
        c.hydration = clamp(c.hydration + 24, 0, 100);
      }
    }
    for (const b of this.burrows) {
      if (dist(x, y, b.x, b.y) < 88) {
        b.moisture = clamp(b.moisture + 0.35, 0, 1);
      }
    }

    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = randRange(20, 75);
      this.particles.push({
        x: x + randRange(-24, 24),
        y: y + randRange(-20, 20),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: randRange(2, 4),
        color: '#93C5FD',
        alpha: 0.85,
        life: 0,
        maxLife: randRange(0.35, 0.65),
        gravity: 90,
      });
    }
  }

  private performPlant(x: number, y: number) {
    const cost = 24;
    if (this.nacar < cost) {
      this.spawnNote(x, y - 16, `Necesitas ${cost} nácar para plantar mangle`, '#FCA5A5');
      soundEngine.playWarnTap();
      return;
    }
    const elev = this.sampleElevation(x, y);
    if (elev < 0.34 || !this.isValidLand(x, y)) {
      this.spawnNote(x, y - 16, 'Planta en tierra firme o borde húmedo', '#FDE68A');
      soundEngine.playWarnTap();
      return;
    }
    for (const m of this.mangroves) {
      if (dist(x, y, m.x, m.y) < 62) {
        this.spawnNote(x, y - 16, 'Demasiado cerca de otro mangle', '#FDE68A');
        soundEngine.playWarnTap();
        return;
      }
    }
    this.nacar -= cost;
    this.mangroves.push({
      id: uid('mng'),
      x,
      y,
      maturity: 0.38,
      swayOffset: Math.random() * Math.PI * 2,
      leafDropTimer: 6,
    });
    soundEngine.playPlant();
    this.spawnNote(x, y - 24, '¡Mangle plantado! +Capacidad y refugio', '#86EFAC');
    this.spawnSandBurst(x, y, 10, '#4ADE80');
  }

  private performDecor(x: number, y: number) {
    const kind = this.activeDecorKind;
    const info = DECOR_LABELS[kind];
    if (this.nacar < info.cost) {
      this.spawnNote(x, y - 16, `Necesitas ${info.cost} nácar para colocar ${info.label.toLowerCase()}`, '#FCA5A5');
      soundEngine.playWarnTap();
      return;
    }

    const elev = this.sampleElevation(x, y);
    const depth = this.getWaterDepth(x, y);
    const idx = this.gridIndexAt(x, y);
    const moist = this.moisture[idx];

    if (info.zone === 'WATER_OR_SHORE' && depth <= 0 && elev > 0.56 && moist < 0.52) {
      this.spawnNote(
        x,
        y - 16,
        this.isTerrariumMode()
          ? 'Coloca corales o algas en la poza o zona húmeda'
          : 'Coloca corales o vegetación en agua o orilla húmeda',
        '#93C5FD'
      );
      soundEngine.playWarnTap();
      return;
    }

    if (
      this.decorItems.some((d) => dist(x, y, d.x, d.y) < 30) ||
      this.mangroves.some((m) => dist(x, y, m.x, m.y) < 36) ||
      this.burrows.some((b) => dist(x, y, b.x, b.y) < 28)
    ) {
      this.spawnNote(x, y - 16, 'Espacio ocupado · Elige otro punto libre', '#FDE68A');
      soundEngine.playWarnTap();
      return;
    }

    this.nacar -= info.cost;
    this.decorItems.push({
      id: uid('dcr'),
      x,
      y,
      kind,
      variant: Math.floor(Math.random() * 3),
      swayOffset: Math.random() * Math.PI * 2,
      radius: kind === 'DECOR_ROCK' ? 19 : 21,
    });

    soundEngine.playDecorPlace();
    if (depth > 0) {
      this.spawnWaterRipple(x, y, 34, 0.78);
      this.spawnWaterSplash(x, y, 8);
    } else {
      const burstCol = kind === 'CORAL' ? '#FB7185' : kind === 'SEAGRASS' ? '#4ADE80' : '#D6D3D1';
      this.spawnSandBurst(x, y, 9, burstCol);
    }

    let cheered = 0;
    for (const c of this.crabs) {
      if (dist(x, y, c.x, c.y) < 155) {
        c.happiness = clamp(c.happiness + 18, 0, 100);
        cheered++;
      }
    }

    this.spawnNote(
      x,
      y - 24,
      cheered > 0 ? `¡${info.label} colocado! +Felicidad (${cheered})` : `¡${info.label} colocado!`,
      '#86EFAC'
    );

    if (this.decorItems.length <= 3 || this.decorItems.length % 3 === 0) {
      this.recordLog(
        'ECOSISTEMA',
        `Hábitat embellecido: ${info.label}`,
        `Se colocó ${info.label.toLowerCase()} en el ${this.isTerrariumMode() ? 'terrario' : 'estuario'} (${this.decorItems.length} elementos naturales activos).`
      );
    }
  }

  private boostMoistureRadius(x: number, y: number, radiusPx: number, amount: number) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cx = (c + 0.5) * CELL_W;
        const cy = (r + 0.5) * CELL_H;
        const d = dist(x, y, cx, cy);
        if (d < radiusPx) {
          const idx = r * GRID_COLS + c;
          const falloff = 1 - d / radiusPx;
          this.moisture[idx] = clamp(this.moisture[idx] + amount * falloff, 0, 1);
        }
      }
    }
  }

  private completeMoltForCrab(crab: Crab, burrow: Burrow) {
    const promoted = nextStage(crab.stage);
    if (promoted) {
      crab.stage = promoted;
    }
    crab.growthProgress = 0;
    crab.moltProgress = 0;
    crab.moltCount++;
    crab.calcium = clamp(crab.calcium - 30, 20, 100);
    crab.softShellTimer = crab.evolutionBranch === 'ARMORED' ? 5.5 : 9;
    crab.health = clamp(crab.health + 22, 0, 100);

    burrow.kind = 'ABANDONED';
    burrow.crabId = null;
    burrow.sealProgress = 0;
    burrow.hasExuvia = true;
    burrow.disturbedCount = 0;

    crab.burrowId = null;
    crab.behavior = 'EMERGING';
    crab.behaviorTimer = 1.6;

    this.moltsCompleted++;
    this.achievementStats.totalMolts++;
    this.progressQuest('MOLT', 1);
    this.setEmote(crab, 'STAR', 2.2);
    if (crab.species === 'HERMIT' && promoted) {
      crab.shellFit = clamp(crab.shellFit - 0.5, 0.1, 1);
      if (crab.shellFit < 0.75) {
        this.spawnNote(crab.x, crab.y - 44, `${crab.name} creció: su concha le queda apretada · Recoge una caracola`, '#FDBA74');
      }
    }
    const bonusBase = crab.species === 'BLUE_ESTUARY' ? 36 : crab.species === 'COCONUT' ? 44 : 24;
    const bonus = this.grantNacar(bonusBase);
    soundEngine.playMoltComplete();
    this.spawnNote(
      crab.x,
      crab.y - 28,
      `¡Ecdisis completa! ${crab.name} es ${STAGE_LABELS[crab.stage]} (+${bonus} nácar)`,
      '#FDE68A'
    );
    this.recordLog(
      'MUDA',
      `Muda exitosa: ${crab.name}`,
      `${SPECIES_GUIDE[crab.species].commonName} completó su ecdisis #${crab.moltCount} y alcanzó etapa ${STAGE_LABELS[crab.stage]} (+${bonus} nácar).`,
      crab.species
    );

    // Evolutionary mutation check across repeated successful molt cycles
    if (crab.moltCount >= 2 && crab.evolutionTier === 0) {
      const branch = this.resolveEvolutionBranch(crab);
      crab.evolutionBranch = branch;
      crab.evolutionTier = 1;
      this.unlockedEvolutionNodes.add(`${branch}_1`);
      const node = EVOLUTION_TREE[branch].nodes[0];
      this.spawnSandBurst(crab.x, crab.y, 12, node.accentHex);
      this.spawnNote(crab.x, crab.y - 46, `¡Mutación! ${crab.name}: ${node.title}`, node.accentHex);
      this.pushSpecialEvent(createEvolutionEventNotice(crab.name, node.title, 1, uid('sev')));
      this.recordLog(
        'EVOLUCION',
        `Mutación evolutiva: ${crab.name} (${node.title})`,
        `Tras ${crab.moltCount} mudas exitosas desarrolló ${node.title}. ${node.survivalEffect}`,
        crab.species
      );
    } else if (crab.moltCount >= 4 && crab.evolutionTier === 1) {
      const branch = crab.evolutionBranch === 'NONE' ? this.resolveEvolutionBranch(crab) : crab.evolutionBranch;
      crab.evolutionBranch = branch;
      crab.evolutionTier = 2;
      this.unlockedEvolutionNodes.add(`${branch}_2`);
      const node = EVOLUTION_TREE[branch].nodes[1];
      this.spawnSandBurst(crab.x, crab.y, 15, node.accentHex);
      this.spawnNote(crab.x, crab.y - 48, `¡Evolución avanzada! ${crab.name}: ${node.title}`, node.accentHex);
      this.pushSpecialEvent(createEvolutionEventNotice(crab.name, node.title, 2, uid('sev')));
      this.recordLog(
        'EVOLUCION',
        `Evolución avanzada: ${crab.name} (${node.title})`,
        `Tras ${crab.moltCount} mudas exitosas alcanzó ${node.title}. ${node.survivalEffect}`,
        crab.species
      );
    } else if (crab.moltCount >= 6 && crab.evolutionTier === 2) {
      const branch = crab.evolutionBranch === 'NONE' ? this.resolveEvolutionBranch(crab) : crab.evolutionBranch;
      crab.evolutionBranch = branch;
      crab.evolutionTier = 3;
      this.unlockedEvolutionNodes.add(`${branch}_3`);
      const node = EVOLUTION_TREE[branch].nodes[2];
      this.spawnSandBurst(crab.x, crab.y, 18, node.accentHex);
      this.spawnNote(crab.x, crab.y - 50, `¡Ápice evolutivo! ${crab.name}: ${node.title}`, node.accentHex);
      this.pushSpecialEvent(createEvolutionEventNotice(crab.name, node.title, 3, uid('sev')));
      this.recordLog(
        'EVOLUCION',
        `Ápice evolutivo: ${crab.name} (${node.title})`,
        `Tras ${crab.moltCount} mudas exitosas despertó ${node.title}. ${node.survivalEffect}`,
        crab.species
      );
    }
    this.evaluateAchievements(true);
  }

  private spawnHiddenSpot(forceNacar = false) {
    const b = this.getCurrentBounds();
    for (let attempt = 0; attempt < 25; attempt++) {
      const x = randRange(b.minX + 35, b.maxX - 95);
      const y = randRange(b.minY + 35, b.maxY - 45);
      if (!this.isValidLand(x, y)) continue;
      if (this.burrows.some((br) => dist(x, y, br.x, br.y) < 55)) continue;
      if (this.hiddenSpots.some((h) => dist(x, y, h.x, h.y) < 75)) continue;

      let kind: HiddenSpot['kind'] = 'CALCIUM_SHELL';
      let clueType: HiddenSpot['clueType'] = 'GLINT';
      if (forceNacar) {
        kind = 'PEARL_NACAR';
        clueType = 'GLINT';
      } else {
        const roll = Math.random();
        if (roll < 0.3) {
          kind = 'CALCIUM_SHELL';
          clueType = 'GLINT';
        } else if (roll < 0.56) {
          kind = 'BURIED_DETRITUS';
          clueType = 'DIMPLE';
        } else if (roll < 0.76) {
          kind = 'DAMP_SPRING';
          clueType = 'BUBBLES';
        } else if (roll < 0.9) {
          kind = 'PEARL_NACAR';
          clueType = 'GLINT';
        } else {
          kind = 'LOST_JUVENILE';
          clueType = 'DIMPLE';
        }
      }

      this.hiddenSpots.push({
        id: uid('hid'),
        x,
        y,
        kind,
        clueType,
        revealed: false,
      });
      return;
    }
  }

  // ==================== ECONOMY, BOTTLES, AUTO-COLLECTOR ====================
  private updateEconomyTimers(dt: number) {
    if (this.frenzyTimer > 0) {
      this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);
      if (this.frenzyTimer === 0) this.spawnNote(WORLD_W * 0.5, 112, 'Frenesí de Nácar terminado', '#E6D5B8');
    }
    if (this.frenzyCooldown > 0) this.frenzyCooldown = Math.max(0, this.frenzyCooldown - dt);
    if (this.moltBoostTimer > 0) {
      this.moltBoostTimer = Math.max(0, this.moltBoostTimer - dt);
      if (this.moltBoostTimer === 0) this.spawnNote(WORLD_W * 0.5, 112, 'Pulso de Ecdisis terminado', '#E6D5B8');
    }
    if (this.moltBoostCooldown > 0) this.moltBoostCooldown = Math.max(0, this.moltBoostCooldown - dt);

    this.passiveHarvestTimer += dt;
    if (this.passiveHarvestTimer >= PASSIVE_CYCLE_SEC) {
      this.passiveHarvestTimer -= PASSIVE_CYCLE_SEC;
      const amount = Math.round(this.computePassiveCycleNacar());
      if (amount > 0) {
        this.nacar += amount;
        this.passiveNoteTick++;
        if (this.passiveNoteTick % 3 === 0) {
          this.spawnNote(WORLD_W * 0.5, WORLD_H - 90, `Cosecha pasiva de la colonia +${amount} nácar`, '#FDE68A');
        }
      }
    }

    if (this.hasAutoCollector) {
      this.autoCollectorTimer -= dt;
      if (this.autoCollectorTimer <= 0) {
        this.autoCollectorTimer = 7;
        this.runAutoCollector();
      }
    }
  }

  private runAutoCollector() {
    if (this.rewardBottles.length > 0) {
      this.collectRewardBottle(0);
      return;
    }
    if (this.tideFinds.length > 0) {
      this.collectTideFind(0);
      return;
    }
    const exuviaBurrow = this.burrows.find((b) => b.hasExuvia && !b.crabId);
    if (exuviaBurrow) {
      exuviaBurrow.hasExuvia = false;
      const gain = this.grantNacar(10);
      this.spawnNote(exuviaBurrow.x, exuviaBurrow.y - 22, `Pinza automática: exuvia recogida +${gain} nácar`, '#67E8F9');
      return;
    }
    const rotten = this.foodItems.find((f) => f.age > this.getRotAge());
    if (rotten) {
      this.foodItems = this.foodItems.filter((f) => f.id !== rotten.id);
      this.spawnNote(rotten.x, rotten.y - 18, 'Pinza automática: restos podridos retirados', '#67E8F9');
      return;
    }
    const thirsty = this.crabs.find(
      (c) => !this.isBurrowedBehavior(c) && c.behavior !== 'CARRIED' && c.careCooldown <= 0 && c.hydration < 45
    );
    if (thirsty) {
      thirsty.hydration = clamp(thirsty.hydration + 14, 0, 100);
      thirsty.careCooldown = 14;
      this.spawnNote(thirsty.x, thirsty.y - 24, `Pinza automática: branquias de ${thirsty.name} limpias`, '#67E8F9');
    }
  }

  private spawnRewardBottle() {
    if (this.rewardBottles.length >= 2) return;
    const terrarium = this.isTerrariumMode();
    const pool = this.getTerrariumPool();
    const b = this.getCurrentBounds();
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = terrarium
        ? pool.cx + randRange(-pool.rx * 0.6, pool.rx * 0.6)
        : randRange(Math.max(b.minX + 40, WORLD_W * 0.55), b.maxX - 30);
      const y = terrarium ? pool.cy + randRange(-pool.ry * 0.55, pool.ry * 0.55) : randRange(b.minY + 40, b.maxY - 30);
      if (this.getWaterDepth(x, y) > 0.15) {
        this.rewardBottles.push({
          id: uid('btl'),
          x,
          y,
          bobOffset: Math.random() * Math.PI * 2,
          age: 0,
          kind: Math.random() < 0.65 ? 'PEARL_CHEST' : 'FRENZY_ELIXIR',
        });
        return;
      }
    }
  }

  private updateRewardBottles(dt: number) {
    this.bottleSpawnTimer -= dt;
    if (this.bottleSpawnTimer <= 0) {
      this.bottleSpawnTimer = randRange(38, 60);
      this.spawnRewardBottle();
    }
    for (let i = this.rewardBottles.length - 1; i >= 0; i--) {
      const bt = this.rewardBottles[i];
      bt.age += dt;
      const flow = this.getWaterFlow(bt.x, bt.y);
      const nx = bt.x + flow.fx * dt * 0.25;
      const ny = bt.y + flow.fy * dt * 0.25;
      if (this.getWaterDepth(nx, ny) > 0.08) {
        bt.x = nx;
        bt.y = ny;
      }
      if (bt.age > 45) {
        this.rewardBottles.splice(i, 1);
      }
    }
  }

  private collectRewardBottle(index: number) {
    const bt = this.rewardBottles[index];
    if (!bt) return;
    this.rewardBottles.splice(index, 1);
    this.spawnWaterRipple(bt.x, bt.y, 34, 0.85);
    this.spawnWaterSplash(bt.x, bt.y, 8);
    soundEngine.playDiscovery();
    if (bt.kind === 'PEARL_CHEST') {
      const pearls = this.grantPearls(randRange(2, 4.4));
      const nac = this.grantNacar(10);
      this.chestsAvailable++;
      this.spawnNote(bt.x, bt.y - 26, `¡Cofre de la marea! +1 Cofre · +${pearls} Perlas · +${nac} nácar`, '#F9A8D4');
      this.recordLog('TESORO', 'Cofre flotante recuperado', `Contenía 1 Cofre de estilo, ${pearls} Perlas y ${nac} nácar.`);
    } else if (this.frenzyTimer <= 0) {
      this.frenzyTimer = 20;
      this.spawnNote(bt.x, bt.y - 26, '¡Elixir de frenesí! Nácar ×2 durante 20s', '#FDE68A');
    } else {
      const pearls = this.grantPearls(2);
      this.spawnNote(bt.x, bt.y - 26, `Elixir convertido en +${pearls} Perlas`, '#F9A8D4');
    }
  }

  // ==================== MOLD & ROT CHALLENGE ====================
  private getRotAge(): number {
    return 60 / Math.max(1, this.getDifficultyMultiplier() * 0.85);
  }

  private updateMold(dt: number) {
    const difficulty = this.getDifficultyMultiplier();
    const maxMold = 3 + this.habitatTier + Math.floor(this.prestigeCycles * 0.5);
    this.moldCheckTimer -= dt;
    if (this.moldCheckTimer <= 0) {
      this.moldCheckTimer = randRange(4, 7) / difficulty;
      if (this.moldPatches.length < maxMold) {
        const rottenFood = this.foodItems.filter((f) => f.age > this.getRotAge());
        let spawnX = -1;
        let spawnY = -1;
        if (rottenFood.length > 0 && Math.random() < 0.55) {
          const f = rottenFood[Math.floor(Math.random() * rottenFood.length)];
          spawnX = f.x + randRange(-12, 12);
          spawnY = f.y + randRange(-12, 12);
        } else {
          for (let attempt = 0; attempt < 10; attempt++) {
            const idx = Math.floor(Math.random() * this.moisture.length);
            if (this.moisture[idx] > 0.84 && this.oxygen[idx] < 0.4) {
              const cx = ((idx % GRID_COLS) + randRange(0.2, 0.8)) * CELL_W;
              const cy = (Math.floor(idx / GRID_COLS) + randRange(0.2, 0.8)) * CELL_H;
              if (Math.random() < 0.3 * difficulty) {
                spawnX = cx;
                spawnY = cy;
              }
              break;
            }
          }
        }
        if (
          spawnX >= 0 &&
          this.isValidLand(spawnX, spawnY) &&
          this.moldPatches.every((m) => dist(spawnX, spawnY, m.x, m.y) > 40)
        ) {
          this.moldPatches.push({ id: uid('mld'), x: spawnX, y: spawnY, radius: 8, age: 0 });
          if (this.moldPatches.length === 1) {
            this.spawnNote(spawnX, spawnY - 24, 'Brotó un hongo: sustrato muy húmedo y sin oxígeno. Ráspalo o excava', '#D9F99D');
          }
        }
      }
    }

    for (let i = this.moldPatches.length - 1; i >= 0; i--) {
      const m = this.moldPatches[i];
      m.age += dt;
      const idx = this.gridIndexAt(m.x, m.y);
      const wet = this.moisture[idx] > 0.6;
      const grow = wet ? 0.35 : -0.25;
      m.radius = clamp(m.radius + dt * grow * difficulty, 0, 34);
      this.oxygen[idx] = clamp(this.oxygen[idx] - dt * 0.004, 0.12, 1);
      if (m.radius <= 2 || this.isSubmerged(m.x, m.y)) {
        this.moldPatches.splice(i, 1);
      }
    }
  }

  private tryCleanAt(x: number, y: number, isDig: boolean): boolean {
    if (!isDig) {
      // Let crab clicks win over cleaning in Observe mode
      for (const c of this.crabs) {
        if (!this.isBurrowedBehavior(c) && dist(x, y, c.x, c.y) < 30) return false;
      }
    }
    for (let i = 0; i < this.moldPatches.length; i++) {
      const m = this.moldPatches[i];
      if (dist(x, y, m.x, m.y) < m.radius + 12) {
        if (isDig) {
          this.moldPatches.splice(i, 1);
          const idx = this.gridIndexAt(m.x, m.y);
          this.oxygen[idx] = clamp(this.oxygen[idx] + 0.3, 0, 1);
          this.moisture[idx] = clamp(this.moisture[idx] - 0.2, 0, 1);
          soundEngine.playDig(0.6);
          this.spawnSandBurst(m.x, m.y, 12, '#D9F99D');
          const gain = this.grantNacar(5);
          this.counters.cleaned++;
          this.progressQuest('CLEAN', 1);
          this.progressDailyMission('CLEAN_HABITATS', 1);
          this.spawnNote(m.x, m.y - 22, `Hongo removido y suelo aireado +${gain} nácar`, '#D9F99D');
          return true;
        }
        m.radius -= 11;
        this.spawnSandBurst(m.x, m.y, 6, '#ECFCCB');
        soundEngine.playMist();
        if (m.radius <= 6) {
          this.moldPatches.splice(i, 1);
          const gain = this.grantNacar(4);
          this.counters.cleaned++;
          this.progressQuest('CLEAN', 1);
          this.progressDailyMission('CLEAN_HABITATS', 1);
          this.spawnNote(m.x, m.y - 22, `Hongo raspado +${gain} nácar`, '#D9F99D');
        } else {
          this.spawnNote(m.x, m.y - 22, 'Raspando hongo… (otra vez)', '#ECFCCB');
        }
        return true;
      }
    }
    const rotAge = this.getRotAge();
    for (let i = 0; i < this.foodItems.length; i++) {
      const f = this.foodItems[i];
      if (f.age > rotAge && dist(x, y, f.x, f.y) < 18) {
        this.foodItems.splice(i, 1);
        const gain = this.grantNacar(2);
        this.counters.cleaned++;
        this.progressQuest('CLEAN', 1);
        this.progressDailyMission('CLEAN_HABITATS', 1);
        soundEngine.playDropFood();
        this.spawnSandBurst(f.x, f.y, 5, '#78716C');
        this.spawnNote(f.x, f.y - 18, `Restos podridos retirados +${gain} nácar`, '#D6D3D1');
        return true;
      }
    }
    return false;
  }

  private endSpar(c: Crab) {
    const other = c.sparPartnerId ? this.crabs.find((o) => o.id === c.sparPartnerId) : null;
    for (const cr of other ? [c, other] : [c]) {
      cr.sparPartnerId = null;
      if (cr.behavior === 'SPARRING') {
        cr.behavior = 'FORAGING';
        cr.behaviorTimer = randRange(2, 4);
        cr.targetX = cr.x + randRange(-60, 60);
        cr.targetY = cr.y + randRange(-50, 50);
      }
    }
  }

  // ==================== SHOP STATE ====================
  public getShopItemState(itemId: ShopItemId): ShopItemState {
    const entry = SHOP_CATALOG.find((s) => s.id === itemId);
    const nacarItem = (cost: number, label: string, disabled = false): ShopItemState => ({
      cost,
      currency: 'NACAR',
      disabled: disabled || this.nacar < cost,
      label: `${label} · ${cost} nácar`,
    });
    const pearlItem = (cost: number, label: string, disabled = false): ShopItemState => ({
      cost,
      currency: 'PERLAS',
      disabled: disabled || this.pearls < cost,
      label: `${label} · ${cost} Perlas`,
    });
    if (entry?.minHabitatTier && this.habitatTier < entry.minHabitatTier) {
      return { cost: 0, currency: 'NACAR', disabled: true, label: `Requiere Hábitat ${entry.minHabitatTier}` };
    }
    switch (itemId) {
      case 'EXPAND_MAP': {
        if (this.mapLevel >= 4) return { cost: 0, currency: 'NACAR', disabled: true, label: 'Máximo alcanzado' };
        const next = (this.mapLevel + 1) as MapLevel;
        return nacarItem(this.getScaledShopCost(MAP_LEVEL_INFO[next].upgradeCost), 'Expandir');
      }
      case 'UPGRADE_SHOVEL':
        if (this.shovelLevel >= 3) return { cost: 0, currency: 'NACAR', disabled: true, label: 'Nivel máximo' };
        return nacarItem(this.getScaledShopCost(this.shovelLevel === 1 ? 65 : 115), `Mejorar (Nv.${this.shovelLevel + 1})`);
      case 'MIST_SPRINKLER':
        if (this.hasSprinkler) return { cost: 0, currency: 'NACAR', disabled: true, label: 'Instalado' };
        return nacarItem(this.getScaledShopCost(85), 'Comprar');
      case 'CALCIUM_ROCK':
        return nacarItem(this.getScaledShopCost(55), 'Colocar');
      case 'AUTO_COLLECTOR':
        if (this.hasAutoCollector) return { cost: 0, currency: 'PERLAS', disabled: true, label: 'Instalada' };
        return pearlItem(24, 'Instalar');
      case 'TIME_SKIP':
        return pearlItem(12, 'Saltar');
      case 'BOOST_FRENZY':
        if (this.frenzyTimer > 0) return { cost: 0, currency: 'PERLAS', disabled: true, label: `Activo (${Math.ceil(this.frenzyTimer)}s)` };
        if (this.frenzyCooldown <= 0) return { cost: 0, currency: 'PERLAS', disabled: false, label: 'Activar gratis' };
        return pearlItem(8, `Recargar (${Math.ceil(this.frenzyCooldown)}s)`);
      case 'BOOST_MOLT':
        if (this.moltBoostTimer > 0) return { cost: 0, currency: 'PERLAS', disabled: true, label: `Activo (${Math.ceil(this.moltBoostTimer)}s)` };
        if (this.moltBoostCooldown <= 0) return { cost: 0, currency: 'PERLAS', disabled: false, label: 'Activar gratis' };
        return pearlItem(10, `Recargar (${Math.ceil(this.moltBoostCooldown)}s)`);
    }
  }

  public getMaxPopulation(): number {
    return this.getMaxPopulationFor(this.activeHabitat, this.mapLevel);
  }

  // ==================== SAVE / LOAD ====================
  public saveGame() {
    if (this.gameOverReason) return;
    try {
      const data = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        day: this.day,
        timeOfDay: this.timeOfDay,
        weather: this.weather,
        weatherTimer: this.weatherTimer,
        mapLevel: this.mapLevel,
        habitatTier: this.habitatTier,
        activeHabitat: this.activeHabitat,
        inactiveZones: this.inactiveZones,
        prestigeCycles: this.prestigeCycles,
        evolutionFocus: this.evolutionFocus,
        unlockedEvolutionNodes: Array.from(this.unlockedEvolutionNodes),
        discoveredSpecies: Array.from(this.discoveredSpecies),
        nacar: this.nacar,
        pearls: this.pearls,
        frenzyCooldown: this.frenzyCooldown,
        moltBoostCooldown: this.moltBoostCooldown,
        hasAutoCollector: this.hasAutoCollector,
        shovelLevel: this.shovelLevel,
        hasSprinkler: this.hasSprinkler,
        excavationsDone: this.excavationsDone,
        moltsCompleted: this.moltsCompleted,
        rescuedCount: this.rescuedCount,
        victoryReached: this.victoryReached,
        freeMode: this.freeMode,
        nameCounter: this.nameCounter,
        counters: this.counters,
        quests: this.quests.filter((q) => !q.done),
        dailyMissions: this.dailyMissionsState,
        crabs: this.crabs.map((c) => ({ ...c, behavior: c.behavior === 'CARRIED' || c.behavior === 'SPARRING' ? 'FORAGING' : c.behavior, sparPartnerId: null })),
        burrows: this.burrows,
        hiddenSpots: this.hiddenSpots,
        foodItems: this.foodItems,
        tideFinds: this.tideFinds,
        mangroves: this.mangroves,
        calciumRocks: this.calciumRocks,
        decorItems: this.decorItems,
        moldPatches: this.moldPatches,
        elevation: Array.from(this.elevation),
        moisture: Array.from(this.moisture),
        oxygen: Array.from(this.oxygen),
        biofilm: Array.from(this.biofilm),
        chestsAvailable: this.chestsAvailable,
        unlockedGlazes: Array.from(this.unlockedGlazes),
        unlockedAccessories: Array.from(this.unlockedAccessories),
        unlockedAuras: Array.from(this.unlockedAuras),
        unlockedTerrariums: Array.from(this.unlockedTerrariums),
        activeTerrariumStyle: this.activeTerrariumStyle,
        storedCrabs: this.storedCrabs,
        expeditionState: this.expeditionState,
      };
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota or serialization errors
    }
  }

  public loadGame(): boolean {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const d: any = JSON.parse(raw);
      if (!d || d.version !== SAVE_VERSION || !Array.isArray(d.crabs)) return false;

      this.habitatTier = d.habitatTier ?? 1;
      this.prestigeCycles = d.prestigeCycles ?? 0;
      this.resetWorld(false, true);

      const savedHabitat: HabitatMode =
        d.activeHabitat === 'BEACH' || d.activeHabitat === 'TERRARIUM'
          ? d.activeHabitat
          : this.habitatTier >= 4
          ? 'BEACH'
          : 'TERRARIUM';
      this.activeHabitat = savedHabitat;

      this.day = d.day;
      this.timeOfDay = d.timeOfDay;
      this.weather = d.weather;
      this.weatherTimer = d.weatherTimer;
      this.mapLevel = d.mapLevel;
      this.evolutionFocus = d.evolutionFocus;
      this.unlockedEvolutionNodes = new Set(d.unlockedEvolutionNodes);
      this.discoveredSpecies = new Set(d.discoveredSpecies);
      this.pendingUnlockSpecies = null;
      this.nacar = d.nacar;
      this.pearls = d.pearls;
      this.frenzyCooldown = d.frenzyCooldown ?? 0;
      this.moltBoostCooldown = d.moltBoostCooldown ?? 0;
      this.hasAutoCollector = !!d.hasAutoCollector;
      this.shovelLevel = d.shovelLevel;
      this.hasSprinkler = !!d.hasSprinkler;
      this.excavationsDone = d.excavationsDone;
      this.moltsCompleted = d.moltsCompleted;
      this.rescuedCount = d.rescuedCount;
      this.victoryReached = !!d.victoryReached;
      this.freeMode = !!d.freeMode;
      this.nameCounter = d.nameCounter ?? 0;
      this.counters = { ...this.counters, ...d.counters };
      this.quests = Array.isArray(d.quests) ? d.quests : [];
      while (this.quests.length < 3) this.addQuest();
      this.dailyMissionsState = sanitizeDailyMissionsState(d.dailyMissions, this.day);
      this.crabs = d.crabs.map((cr: Crab) => ({
        ...cr,
        customGlaze: cr.customGlaze ?? null,
        customAccessory: cr.customAccessory ?? 'NONE',
        customAura: cr.customAura ?? 'NONE',
        submersion: cr.submersion ?? (cr.waterDepth > 0 ? clamp(0.35 + cr.waterDepth * 0.65, 0.35, 1) : 0),
        wetTimer: cr.wetTimer ?? (cr.waterDepth > 0 ? 4 : 0),
        swimPhase: cr.swimPhase ?? randRange(0, Math.PI * 2),
        waterPitch: cr.waterPitch ?? 0,
        entrySplashCd: 0,
      }));
      this.chestsAvailable = typeof d.chestsAvailable === 'number' ? d.chestsAvailable : 2;
      this.unlockedGlazes = new Set(Array.isArray(d.unlockedGlazes) ? d.unlockedGlazes : ['NATURAL']);
      this.unlockedGlazes.add('NATURAL');
      this.unlockedAccessories = new Set(Array.isArray(d.unlockedAccessories) ? d.unlockedAccessories : ['NONE']);
      this.unlockedAccessories.add('NONE');
      this.unlockedAuras = new Set(Array.isArray(d.unlockedAuras) ? d.unlockedAuras : ['NONE']);
      this.unlockedAuras.add('NONE');
      this.unlockedTerrariums = this.allTerrariumIds();
      this.activeTerrariumStyle =
        d.activeTerrariumStyle && this.unlockedTerrariums.has(d.activeTerrariumStyle)
          ? d.activeTerrariumStyle
          : 'CLASSIC_WOOD';

      // Restore or initialize inactive zone cleanly
      const oppositeMode: HabitatMode = savedHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
      if (d.inactiveZones && d.inactiveZones[oppositeMode]) {
        this.inactiveZones = d.inactiveZones;
      } else {
        // Legacy save migration: ensure opposite zone exists and migrate any legacy storedCrabs to Beach
        const currentBackup = {
          burrows: d.burrows ?? [],
          hiddenSpots: d.hiddenSpots ?? [],
          foodItems: d.foodItems ?? [],
          tideFinds: d.tideFinds ?? [],
          mangroves: d.mangroves ?? [],
          calciumRocks: d.calciumRocks ?? [],
          decorItems: d.decorItems ?? [],
          moldPatches: d.moldPatches ?? [],
          crabs: this.crabs,
          mapLevel: this.mapLevel,
        };
        this.populateZoneWorld(oppositeMode);
        this.inactiveZones[oppositeMode] = this.captureZoneState();

        // Restore active mode
        this.activeHabitat = savedHabitat;
        this.mapLevel = currentBackup.mapLevel;
        this.crabs = currentBackup.crabs;
        this.burrows = currentBackup.burrows;
        this.hiddenSpots = currentBackup.hiddenSpots;
        this.foodItems = currentBackup.foodItems;
        this.tideFinds = currentBackup.tideFinds;
        this.mangroves = currentBackup.mangroves;
        this.calciumRocks = currentBackup.calciumRocks;
        this.decorItems = currentBackup.decorItems;
        this.moldPatches = currentBackup.moldPatches;
      }

      // Migrate legacy storedCrabs into the Beach zone (or active if Beach)
      if (Array.isArray(d.storedCrabs) && d.storedCrabs.length > 0) {
        const beachList =
          this.activeHabitat === 'BEACH'
            ? this.crabs
            : (this.inactiveZones.BEACH?.crabs ?? this.crabs);
        const beachMax = this.getMaxPopulationFor('BEACH');
        for (const s of d.storedCrabs as StoredCrab[]) {
          if (beachList.length >= beachMax) break;
          beachList.push({
            ...s.crab,
            behavior: 'FORAGING',
            burrowId: null,
            customGlaze: s.crab.customGlaze ?? null,
            customAccessory: s.crab.customAccessory ?? 'NONE',
            customAura: s.crab.customAura ?? 'NONE',
          });
        }
      }
      this.storedCrabs = [];

      const otherZoneCrabs = this.inactiveZones[oppositeMode]?.crabs ?? [];
      for (const cr of [...this.crabs, ...otherZoneCrabs]) {
        if (cr.customGlaze) this.unlockedGlazes.add(getGlazeIdByHex(cr.customGlaze));
        if (cr.customAccessory && cr.customAccessory !== 'NONE') this.unlockedAccessories.add(cr.customAccessory);
        if (cr.customAura && cr.customAura !== 'NONE') this.unlockedAuras.add(cr.customAura);
      }

      this.pendingChestReward = null;
      this.burrows = d.burrows ?? this.burrows;
      this.hiddenSpots = d.hiddenSpots ?? this.hiddenSpots;
      this.foodItems = d.foodItems ?? this.foodItems;
      this.tideFinds = d.tideFinds ?? this.tideFinds;
      this.mangroves = d.mangroves ?? this.mangroves;
      this.calciumRocks = d.calciumRocks ?? this.calciumRocks;
      this.decorItems = d.decorItems ?? this.decorItems;
      this.moldPatches = d.moldPatches ?? this.moldPatches;
      const restore = (target: Float32Array, src: unknown) => {
        if (Array.isArray(src) && src.length === target.length) target.set(src as number[]);
      };
      restore(this.elevation, d.elevation);
      restore(this.moisture, d.moisture);
      restore(this.oxygen, d.oxygen);
      restore(this.biofilm, d.biofilm);
      this.paintBaseTerrain();
      this.syncMarineFishToMode();
      this.expeditionState =
        d.expeditionState && typeof d.expeditionState === 'object' && d.expeditionState.status
          ? d.expeditionState
          : createInitialExpeditionState();
      this.syncAchievementStats(false);
      this.persistAchievements();
      this.resize();
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  // ==================== MAIN UPDATE LOOP ====================
  private update(dt: number) {
    if (this.gameOverReason) return;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    const pointerDecay = Math.exp(-dt * 5);
    this.pointerVX *= pointerDecay;
    this.pointerVY *= pointerDecay;
    if (this.splashSoundCooldown > 0) {
      this.splashSoundCooldown = Math.max(0, this.splashSoundCooldown - dt);
    }
    if (this.dragSplashCooldown > 0) {
      this.dragSplashCooldown = Math.max(0, this.dragSplashCooldown - dt);
    }

    // Long-press on touch = guide a crab (the right-click action on desktop)
    if (this.isTouchDevice && this.pointerDown && !this.longPressFired && !this.carriedCrabId && !this.paused) {
      this.longPressTimer += dt;
      if (this.longPressTimer >= 0.42) {
        this.longPressFired = true;
        this.pendingGrab = null;
        this.guideAt(this.longPressStart.x, this.longPressStart.y);
      }
    }

    // Drag-to-mist continuous interaction
    if (this.pointerDown && this.activeTool === 'MIST' && this.pointerInside) {
      this.dragMistTimer -= dt;
      if (this.dragMistTimer <= 0) {
        this.dragMistTimer = 0.22;
        if (this.isWithinUnlockedBounds(this.pointerX, this.pointerY)) {
          this.performMist(this.pointerX, this.pointerY);
        }
      }
    }

    // Circadian & tidal clock
    this.timeOfDay += dt / DAY_DURATION_SEC;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      const prevSeason = this.getSeason();
      this.day++;
      this.dailyMissionsState = rolloverDailyMissions(this.dailyMissionsState, this.day);
      const nextSeason = this.getSeason();
      const dailyNacar = this.grantNacar(12 + this.crabs.length * 2);
      this.spawnNote(WORLD_W * 0.5, 92, `Amanecer · Día ${this.day} (+${dailyNacar} nácar)`, '#FDE68A');

      if (nextSeason !== prevSeason) {
        const sInfo = SEASON_INFO[nextSeason];
        this.paintBaseTerrain();
        this.spawnNote(WORLD_W * 0.5, 124, `Nueva estación: ${sInfo.label} · ${sInfo.foodEffectDesc}`, sInfo.accentHex);
        this.recordLog(
          'ECOSISTEMA',
          `Cambio de estación: ${sInfo.label}`,
          `${sInfo.foodEffectDesc}. ${sInfo.moltEffectDesc}.`
        );
      }

      if (this.hiddenSpots.length < 7 + this.mapLevel * 2) {
        this.spawnHiddenSpot();
        this.spawnHiddenSpot();
      }
    }

    // Weather state machine
    this.updateWeather(dt);

    // Base tide + exceptional storm surge
    const baseTide = 0.5 - 0.4 * Math.cos((this.timeOfDay - 0.14) * Math.PI * 2);
    const tideSurge = this.weather === 'MAREA_EXCEPCIONAL' ? 0.28 : this.weather === 'TORMENTA_VERANO' ? 0.08 : 0;
    this.tideLevel = clamp(baseTide + tideSurge, 0.08, 0.98);

    // Automatic sprinkler if purchased
    if (this.hasSprinkler) {
      this.sprinklerTimer -= dt;
      if (this.sprinklerTimer <= 0) {
        this.sprinklerTimer = 11;
        for (let i = 0; i < this.moisture.length; i++) {
          this.moisture[i] = clamp(this.moisture[i] + 0.12, 0, 1);
        }
        for (const c of this.crabs) {
          c.hydration = clamp(c.hydration + 10, 0, 100);
        }
      }
    }

    this.updateTerrainGrid(dt);
    this.updateMangroves(dt);
    this.updateCalciumRocks(dt);
    this.updateDecorItems(dt);
    this.updateMarineLife(dt);
    this.updatePredator(dt);
    this.updateCrabs(dt);
    this.updateBurrows(dt);
    this.updateEffects(dt);
    this.updateEconomyTimers(dt);
    this.updateRewardBottles(dt);
    this.updateMold(dt);
    this.updateQuests(dt);
    this.updateHoveredHint();

    // Gentle ambient upkeep for crabs living in the inactive zone
    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const otherZone = this.inactiveZones[otherMode];
    if (otherZone) {
      for (const oc of otherZone.crabs) {
        oc.hunger = Math.max(60, oc.hunger);
        oc.hydration = Math.max(60, oc.hydration);
        oc.health = clamp(oc.health + dt * 0.25, 0, 100);
        oc.breedCooldown = Math.max(0, oc.breedCooldown - dt * 0.35);
        oc.careCooldown = Math.max(0, oc.careCooldown - dt * 0.35);
      }
    }

    this.gameTime += dt;
    if (this.recentAchievementTimer > 0) {
      this.recentAchievementTimer = Math.max(0, this.recentAchievementTimer - dt);
      if (this.recentAchievementTimer === 0) {
        this.recentAchievementUnlock = null;
      }
    }
    this.autosaveTimer -= dt;
    if (this.autosaveTimer <= 0) {
      this.autosaveTimer = 20;
      this.saveGame();
    }

    if (this.hiddenSpots.length < 5 + this.mapLevel && Math.random() < dt * 0.2) {
      this.spawnHiddenSpot();
    }

    // Victory / Game Over check across both persistent habitats
    const allCrabs = [...this.crabs, ...(otherZone?.crabs ?? [])];
    const speciesCount = new Set(allCrabs.map((c) => c.species)).size;
    const ecoHealth = this.computeEcoHealth();

    // Update coastal expedition countdown
    this.updateExpedition(dt);

    // Organic coastal wild sightings when the habitat is healthy (queued into Expeditions)
    const wildRate = this.weather === 'MAREA_EXCEPCIONAL' ? 1.85 : this.getSeason() === 'PRIMAVERA' ? 1.25 : 1.0;
    this.wildArrivalTimer = Math.max(0, this.wildArrivalTimer - dt * wildRate);
    if (
      this.expeditionState.status === 'IDLE' &&
      shouldTriggerWildArrival({
        wildArrivalTimer: this.wildArrivalTimer,
        crabCount: this.crabs.length,
        maxPopulation: this.getMaxPopulation(),
        ecosystemHealth: ecoHealth,
        predatorActive: this.predator.active,
        paused: this.paused,
      })
    ) {
      this.triggerWildTidalArrival();
      this.wildArrivalTimer = randRange(54, 82);
    } else if (this.wildArrivalTimer <= 0) {
      this.wildArrivalTimer = 18;
    }

    if (!this.victoryReached && !this.freeMode && this.mapLevel >= 3 && speciesCount >= 5 && allCrabs.length >= 12 && ecoHealth >= 78) {
      this.evaluateAchievements(true);
      this.victoryReached = true;
      this.paused = true;
      this.emitHud();
      this.onVictory(this.buildSnapshot());
      return;
    }

    if (allCrabs.length === 0) {
      this.gameOverReason = 'Todos los cangrejos del santuario perecieron por falta de humedad, alimento o refugio.';
      this.paused = true;
      clearSavedGame();
      this.emitHud();
      this.onGameOver(this.buildSnapshot());
      return;
    }

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.2) {
      this.hudThrottle = 0;
      this.evaluateAchievements(true);
      this.emitHud();
    }
  }

  private updateWeather(dt: number) {
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.4);
    }

    this.weatherTimer -= dt;
    const terrarium = this.isTerrariumMode();
    if (this.weather === 'TORMENTA_VERANO') {
      // Animate mist/rain droplets
      for (const r of this.rainStreaks) {
        r.x -= (terrarium ? r.speed * 0.04 : r.speed * 0.28) * dt;
        r.y += (terrarium ? r.speed * 0.35 : r.speed) * dt;
        if (r.y > WORLD_H) {
          r.y = -20;
          r.x = Math.random() * (WORLD_W + 200);
        }
      }
      // Lightning & thunder only in open Beach Mode
      if (!terrarium && Math.random() < dt * 0.14) {
        this.lightningFlash = 0.7;
        soundEngine.playThunder();
      }
    }

    if (this.weatherTimer <= 0) {
      const prev = this.weather;
      if (prev !== 'DESPEJADO') {
        this.weather = 'DESPEJADO';
        this.weatherTimer = randRange(24, 38);
        if (prev === 'MAREA_EXCEPCIONAL' || prev === 'TORMENTA_VERANO') {
          this.spawnHiddenSpot(true);
          this.spawnHiddenSpot(false);
          const b = this.getCurrentBounds();
          this.foodItems.push({
            id: uid('fd'),
            x: randRange(b.minX + 60, b.maxX - 120),
            y: randRange(b.minY + 50, b.maxY - 60),
            kind: 'CALCIUM',
            amount: 1,
            age: 0,
          });
          this.spawnNote(
            WORLD_W * 0.5,
            110,
            terrarium ? 'Neblina disipada · Conchas frescas junto a la poza' : 'La calma vuelve · Conchas frescas en la orilla',
            '#FDE68A'
          );
        }
      } else {
        const season = this.getSeason();
        const stormChance = season === 'PRIMAVERA' ? 0.48 : season === 'VERANO' ? 0.25 : season === 'OTONO' ? 0.38 : 0.32;
        const tideChance = season === 'INVIERNO' ? 0.58 : season === 'OTONO' ? 0.48 : season === 'PRIMAVERA' ? 0.34 : 0.25;
        const roll = Math.random();
        if (roll < stormChance) {
          this.weather = 'TORMENTA_VERANO';
          this.weatherTimer = randRange(18, 25);
          if (!terrarium) {
            soundEngine.playThunder();
            this.lightningFlash = 0.55;
          } else {
            soundEngine.playMist();
          }
        } else if (roll < stormChance + tideChance) {
          this.weather = 'MAREA_EXCEPCIONAL';
          this.weatherTimer = randRange(18, 24);
        } else {
          this.weather = 'OLA_CALOR';
          this.weatherTimer = randRange(18, 24);
        }
        const info = terrarium ? TERRARIUM_WEATHER_LABELS[this.weather] : WEATHER_LABELS[this.weather];
        this.spawnNote(WORLD_W * 0.5, 108, `${info.title}: ${info.effect}`, '#FDE68A');
        this.pushSpecialEvent(createWeatherEventNotice(this.weather, terrarium, uid('sev')));
        this.recordLog('ECOSISTEMA', terrarium ? `Microclima: ${info.title}` : `Evento climático: ${info.title}`, info.effect);
      }
    }
  }

  private updateTerrainGrid(dt: number) {
    const seasonInfo = SEASON_INFO[this.getSeason()];
    const isHighSun = this.timeOfDay > 0.25 && this.timeOfDay < 0.58;
    let evapRate = (isHighSun ? 0.014 : 0.005) * seasonInfo.evapMult;
    if (this.weather === 'OLA_CALOR') evapRate *= 2.1;
    const waterLine = 0.14 + this.tideLevel * 0.32;
    const terrarium = this.isTerrariumMode();
    const pool = this.getTerrariumPool();

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        const elev = this.elevation[idx];
        const cx = (c + 0.5) * CELL_W;
        const cy = (r + 0.5) * CELL_H;
        const nearTerrariumPool =
          terrarium && Math.hypot((cx - pool.cx) / (pool.rx + 42), (cy - pool.cy) / (pool.ry + 36)) <= 1;

        if (this.weather === 'TORMENTA_VERANO') {
          this.moisture[idx] = clamp(this.moisture[idx] + dt * 0.085, 0, 1);
        } else if (nearTerrariumPool || (!terrarium && elev < waterLine + 0.06)) {
          this.moisture[idx] = clamp(this.moisture[idx] + dt * 0.18, 0, 1);
        } else {
          let shade = 0;
          for (const m of this.mangroves) {
            if (dist(cx, cy, m.x, m.y) < 95 * m.maturity) {
              shade += 0.65;
            }
          }
          const netEvap = evapRate * Math.max(0.25, 1 - shade);
          this.moisture[idx] = clamp(this.moisture[idx] - dt * netEvap, 0.08, 1);
        }

        if (this.moisture[idx] > 0.32 && this.oxygen[idx] > 0.32 && elev >= waterLine) {
          this.biofilm[idx] = clamp(this.biofilm[idx] + dt * 0.008 * this.oxygen[idx] * seasonInfo.biofilmMult, 0, 0.95);
        }

        this.oxygen[idx] = clamp(this.oxygen[idx] - dt * 0.0022, 0.15, 1);

        if (this.craters[idx] > 0) {
          this.craters[idx] = Math.max(0, this.craters[idx] - dt * (elev < waterLine + 0.08 ? 0.22 : 0.035));
        }
      }
    }
  }

  private updateMangroves(dt: number) {
    const b = this.getCurrentBounds();
    const season = this.getSeason();
    const seasonInfo = SEASON_INFO[season];
    for (const m of this.mangroves) {
      if (m.shakeTimer && m.shakeTimer > 0) {
        m.shakeTimer = Math.max(0, m.shakeTimer - dt);
      }
      if (m.harvestCooldown && m.harvestCooldown > 0) {
        m.harvestCooldown = Math.max(0, m.harvestCooldown - dt);
      }
      if (m.maturity < 1) {
        m.maturity = Math.min(1, m.maturity + dt * 0.004);
      }

      // Subtle drifting seasonal particles from mangrove canopies
      if (
        this.particles.length < 85 &&
        this.isWithinUnlockedBounds(m.x, m.y) &&
        ((season === 'OTONO' && Math.random() < dt * 0.9) ||
          (season === 'PRIMAVERA' && Math.random() < dt * 0.5) ||
          (season === 'INVIERNO' && Math.random() < dt * 0.35))
      ) {
        const pColor =
          season === 'OTONO'
            ? Math.random() > 0.45
              ? '#D97706'
              : '#B45309'
            : season === 'PRIMAVERA'
            ? '#DCFCE7'
            : '#E2E8F0';
        this.particles.push({
          x: m.x + randRange(-26, 26),
          y: m.y - randRange(18, 38),
          vx: randRange(-14, 18),
          vy: randRange(14, 28),
          size: season === 'INVIERNO' ? randRange(1.5, 2.4) : randRange(2.2, 3.6),
          color: pColor,
          alpha: season === 'INVIERNO' ? 0.55 : 0.85,
          life: 0,
          maxLife: randRange(1.4, 2.4),
          gravity: 4,
        });
      }

      m.leafDropTimer -= dt;
      if (m.leafDropTimer <= 0) {
        m.leafDropTimer = randRange(16, 26) / (Math.max(0.5, m.maturity) * seasonInfo.leafDropMult);
        if (this.foodItems.length < 24) {
          const lx = clamp(m.x + randRange(-55, 65), b.minX + 18, b.maxX - 80);
          const ly = clamp(m.y + randRange(-40, 55), b.minY + 18, b.maxY - 30);
          if (this.isValidLand(lx, ly)) {
            const dropKind: FoodKind =
              season === 'PRIMAVERA' && Math.random() < 0.35 ? 'DETRITUS' : 'MANGROVE_LEAF';
            this.foodItems.push({
              id: uid('fd'),
              x: lx,
              y: ly,
              kind: dropKind,
              amount: 1,
              age: 0,
            });
          }
        }
      }
    }
  }

  private updateCalciumRocks(dt: number) {
    for (const rk of this.calciumRocks) {
      if (rk.pulseTimer && rk.pulseTimer > 0) {
        rk.pulseTimer = Math.max(0, rk.pulseTimer - dt);
      }
      if (rk.interactCooldown && rk.interactCooldown > 0) {
        rk.interactCooldown = Math.max(0, rk.interactCooldown - dt);
      }
    }
    if (this.calciumRocks.length === 0) return;
    for (const c of this.crabs) {
      for (const rk of this.calciumRocks) {
        if (dist(c.x, c.y, rk.x, rk.y) < 110) {
          c.calcium = clamp(c.calcium + dt * 1.4, 0, 100);
        }
      }
    }
  }

  private updateDecorItems(dt: number) {
    for (const d of this.decorItems) {
      if (d.pulseTimer && d.pulseTimer > 0) {
        d.pulseTimer = Math.max(0, d.pulseTimer - dt);
      }
      if (d.interactCooldown && d.interactCooldown > 0) {
        d.interactCooldown = Math.max(0, d.interactCooldown - dt);
      }
      if (
        (d.kind === 'CORAL' || d.kind === 'SEAGRASS') &&
        this.getWaterDepth(d.x, d.y) > 0 &&
        this.particles.length < 95 &&
        Math.random() < dt * 0.45
      ) {
        this.particles.push({
          x: d.x + randRange(-10, 10),
          y: d.y - randRange(2, 10),
          vx: randRange(-6, 6),
          vy: randRange(-26, -14),
          size: randRange(1.6, 2.8),
          color: '#E0F2FE',
          alpha: 0.75,
          life: 0,
          maxLife: randRange(0.4, 0.7),
          gravity: -12,
        });
      }
    }
  }

  private updateMarineLife(dt: number) {
    // Periodic shoreline tide finds
    this.tideFindSpawnTimer -= dt;
    if (this.tideFindSpawnTimer <= 0) {
      this.tideFindSpawnTimer = randRange(14, 21);
      this.spawnTideFind();
    }
    for (let i = this.tideFinds.length - 1; i >= 0; i--) {
      this.tideFinds[i].age += dt;
      if (this.tideFinds[i].age > 85) {
        this.tideFinds.splice(i, 1);
      }
    }

    // Ambient estuary minnows darting through tidal shallows
    for (const fish of this.marineFish) {
      fish.phase += dt * 7;
      // Gently steer toward gentle current or away from cursor/crabs
      if (Math.random() < dt * 1.2) {
        fish.vx += randRange(-22, 22);
        fish.vy += randRange(-18, 18);
      }
      if (this.pointerInside && this.getWaterDepth(this.pointerX, this.pointerY) > 0) {
        const pd = dist(fish.x, fish.y, this.pointerX, this.pointerY);
        if (pd < 75 && pd > 1) {
          fish.vx += ((fish.x - this.pointerX) / pd) * 140 * dt;
          fish.vy += ((fish.y - this.pointerY) / pd) * 140 * dt;
        }
      }
      for (const c of this.crabs) {
        if (c.waterDepth <= 0) continue;
        const cd = dist(fish.x, fish.y, c.x, c.y);
        if (cd < 52 && cd > 1) {
          fish.vx += ((fish.x - c.x) / cd) * 120 * dt;
          fish.vy += ((fish.y - c.y) / cd) * 120 * dt;
        }
      }

      const spd = Math.hypot(fish.vx, fish.vy);
      if (spd > 68) {
        fish.vx = (fish.vx / spd) * 68;
        fish.vy = (fish.vy / spd) * 68;
      } else if (spd < 14) {
        fish.vx += (Math.random() - 0.5) * 20;
        fish.vy += (Math.random() - 0.5) * 20;
      }

      const terrarium = this.isTerrariumMode();
      const pool = this.getTerrariumPool();
      const nx = terrarium
        ? clamp(fish.x + fish.vx * dt, pool.cx - pool.rx + 12, pool.cx + pool.rx - 12)
        : clamp(fish.x + fish.vx * dt, WORLD_W * 0.42, WORLD_W - 22);
      const ny = terrarium
        ? clamp(fish.y + fish.vy * dt, pool.cy - pool.ry + 12, pool.cy + pool.ry - 12)
        : clamp(fish.y + fish.vy * dt, WORLD_H * 0.28, WORLD_H - 22);
      if (this.getWaterDepth(nx, ny) > 0.1) {
        fish.x = nx;
        fish.y = ny;
      } else if (terrarium) {
        const dx = pool.cx - fish.x;
        const dy = pool.cy - fish.y;
        const dd = Math.max(1, Math.hypot(dx, dy));
        fish.vx = (dx / dd) * 28;
        fish.vy = (dy / dd) * 28;
      } else {
        // Bounce smoothly back toward deeper tide (bottom-right)
        fish.vx = Math.abs(fish.vx) * 0.8 + 16;
        fish.vy = Math.abs(fish.vy) * 0.8 + 12;
      }
    }
  }

  private isCrabExposed(c: Crab): boolean {
    if (
      c.behavior === 'BURROWED_REST' ||
      c.behavior === 'BURROWED_MOLTING' ||
      c.behavior === 'DIGGING' ||
      c.behavior === 'CLIMBING_ROOTS' ||
      c.behavior === 'CARRIED'
    ) {
      return false;
    }
    return !this.isInMangroveShade(c.x, c.y);
  }

  private cancelCourtship(c: Crab) {
    if (c.courtshipPartnerId) {
      const partner = this.crabs.find((other) => other.id === c.courtshipPartnerId);
      if (partner) {
        partner.courtshipPartnerId = null;
        partner.courtshipProgress = 0;
        partner.courtshipRole = null;
        if (partner.behavior === 'COURTING') {
          partner.behavior = 'FORAGING';
          partner.behaviorTimer = randRange(2, 4);
        }
      }
    }
    c.courtshipPartnerId = null;
    c.courtshipProgress = 0;
    c.courtshipRole = null;
    if (c.behavior === 'COURTING') {
      c.behavior = 'FORAGING';
      c.behaviorTimer = randRange(2, 4);
    }
  }

  private scareExposedCrabs(originX: number, originY: number, radius: number) {
    for (const c of this.crabs) {
      if (!this.isCrabExposed(c)) continue;
      if (dist(c.x, c.y, originX, originY) < radius) {
        // Bold crabs hold their ground unless they are the target
        if (c.personality === 'AUDAZ' && this.predator.targetCrabId !== c.id) continue;
        if (c.behavior !== 'SCUTTLING_HIDE') this.setEmote(c, 'ALERT', 1.4);
        this.cancelCourtship(c);
        if (c.sparPartnerId) this.endSpar(c);
        c.behavior = 'SCUTTLING_HIDE';
        c.behaviorTimer = 3.8;
        c.pauseTimer = 0;
      }
    }
  }

  private updatePredator(dt: number) {
    const p = this.predator;
    if (this.isTerrariumMode()) {
      p.active = false;
      p.targetCrabId = null;
      return;
    }
    const birdLabel = p.species === 'GULL' ? 'Gaviota de estero' : 'Garza blanca';

    if (!p.active) {
      if (this.weather !== 'TORMENTA_VERANO' && this.tideLevel < 0.65 && this.timeOfDay < 0.72) {
        p.cooldown -= dt;
        if (p.cooldown <= 0) {
          const fromLeft = Math.random() > 0.35;
          const species: PredatorSpecies =
            this.mapLevel >= 2 && Math.random() < 0.45 ? 'GULL' : 'HERON';
          const bounds = this.getCurrentBounds();
          p.active = true;
          p.species = species;
          p.state = 'CRUISING';
          p.targetCrabId = null;
          p.diveAltitude = 1;
          p.stateTimer = 0;
          p.x = fromLeft ? -140 : WORLD_W + 140;
          p.y = randRange(Math.max(120, bounds.minY + 40), Math.min(WORLD_H - 150, bounds.maxY - 40));
          const patrolSpeed = species === 'GULL' ? randRange(185, 225) : randRange(135, 175);
          p.vx = fromLeft ? patrolSpeed : -patrolSpeed;
          p.vy = randRange(-24, 24);
          if (species === 'GULL') {
            soundEngine.playSeagullCall(true);
          }
          this.spawnNote(
            WORLD_W * 0.5,
            106,
            `¡${species === 'GULL' ? 'Gaviota' : 'Garza'} sobrevolando! Protege los cangrejos en la sombra`,
            '#FDE68A'
          );
        }
      }
      return;
    }

    p.wingPhase += dt * (p.state === 'DIVING' ? 9.5 : p.state === 'CIRCLING' ? 6.2 : 4.4);

    if (p.state === 'CRUISING') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.diveAltitude = clamp(p.diveAltitude + dt * 0.8, 0, 1);
      this.scareExposedCrabs(p.x, p.y, 175);

      // Scan for exposed crabs outside shade and burrows
      let bestTarget: Crab | null = null;
      let bestScore = -Infinity;
      for (const c of this.crabs) {
        if (!this.isCrabExposed(c)) continue;
        const d = dist(c.x, c.y, p.x, p.y);
        if (d > 260) continue;
        const vulnerability =
          (c.softShellTimer > 0 ? 90 : 0) +
          (c.stage === 'JUVENIL' ? 60 : 0) +
          (c.health < 55 ? 40 : 0) +
          (c.behavior === 'NAPPING' ? 35 : 0) -
          c.decorLoad * 28 -
          d * 0.35;
        if (vulnerability > bestScore) {
          bestScore = vulnerability;
          bestTarget = c;
        }
      }

      if (bestTarget) {
        p.state = 'CIRCLING';
        p.targetCrabId = bestTarget.id;
        p.stateTimer = p.species === 'GULL' ? 3.1 : 3.7;
        soundEngine.playPredatorAlert();
        this.pushSpecialEvent(createPredatorEventNotice(birdLabel, bestTarget.name, uid('sev')));
        this.spawnNote(
          bestTarget.x,
          bestTarget.y - 30,
          `¡${p.species === 'GULL' ? 'Gaviota' : 'Garza'} acecha a ${bestTarget.name}!`,
          '#FCA5A5'
        );
      } else if (p.x < -260 || p.x > WORLD_W + 260) {
        p.active = false;
        p.cooldown = randRange(24, 38) / this.getDifficultyMultiplier();
      }
      return;
    }

    if (p.state === 'CIRCLING') {
      const target = p.targetCrabId ? this.crabs.find((c) => c.id === p.targetCrabId) : null;
      if (!target || !this.isCrabExposed(target)) {
        if (target) {
          target.stats.escapes++;
          const escapeGain = this.grantNacar(4);
          this.spawnNote(target.x, target.y - 24, `¡${target.name} se salvó bajo cubierto! +${escapeGain} nácar`, '#86EFAC');
          this.recordLog(
            'DEPREDADOR',
            `Escape de ${target.name}`,
            `${target.name} alcanzó sombra de mangle o madriguera a tiempo y frustró a la ${birdLabel.toLowerCase()}.`,
            target.species
          );
        }
        p.state = 'LEAVING';
        p.targetCrabId = null;
        p.vx = p.x < WORLD_W * 0.5 ? -230 : 230;
        p.vy = -40;
        return;
      }

      p.stateTimer -= dt;
      p.diveAltitude = clamp(0.45 + (p.stateTimer / 3.7) * 0.55, 0.45, 1);
      const orbitRadius = 46 + (p.stateTimer / 3.7) * 34;
      const orbitAngle = p.wingPhase * 0.55;
      const desiredX = target.x + Math.cos(orbitAngle) * orbitRadius;
      const desiredY = target.y + Math.sin(orbitAngle) * orbitRadius * 0.65;
      p.x += (desiredX - p.x) * Math.min(1, dt * 4.5);
      p.y += (desiredY - p.y) * Math.min(1, dt * 4.5);
      this.scareExposedCrabs(target.x, target.y, 195);

      if (p.stateTimer <= 0) {
        p.state = 'DIVING';
        p.stateTimer = 0.85;
      }
      return;
    }

    if (p.state === 'DIVING') {
      const target = p.targetCrabId ? this.crabs.find((c) => c.id === p.targetCrabId) : null;
      if (!target) {
        p.state = 'LEAVING';
        p.targetCrabId = null;
        p.vx = p.x < WORLD_W * 0.5 ? -240 : 240;
        p.vy = -45;
        return;
      }

      p.stateTimer -= dt;
      p.diveAltitude = clamp(p.stateTimer / 0.85, 0, 1);
      p.x += (target.x - p.x) * Math.min(1, dt * 7.5);
      p.y += (target.y - p.y) * Math.min(1, dt * 7.5);

      if (p.stateTimer <= 0 || dist(p.x, p.y, target.x, target.y) < 16) {
        if (!this.isCrabExposed(target)) {
          this.spawnSandBurst(p.x, p.y, 6, '#E6D5B8');
          this.spawnNote(target.x, target.y - 24, `¡Picotazo fallido! ${target.name} estaba protegido`, '#86EFAC');
        } else {
          soundEngine.playPredatorStrike();
          this.shakeTime = 0.24;
          this.shakeIntensity = 6;
          this.spawnSandBurst(target.x, target.y, 12, '#FDE68A');

          const armoredImmune = target.evolutionBranch === 'ARMORED' && target.evolutionTier >= 2;
          const fatal = !armoredImmune && (target.stage === 'JUVENIL' || target.softShellTimer > 0 || target.health <= 40);
          if (fatal) {
            this.cancelCourtship(target);
            this.recordMemorial(target, `capturado por una ${birdLabel.toLowerCase()}`);
            if (target.burrowId) {
              const b = this.burrows.find((br) => br.id === target.burrowId);
              if (b) {
                b.crabId = null;
                b.kind = 'ABANDONED';
              }
            }
            this.crabs = this.crabs.filter((c) => c.id !== target.id);
            if (this.selectedId === target.id) {
              this.selectedId = null;
              this.selectedType = null;
            }
            this.spawnNote(
              target.x,
              target.y - 24,
              `¡${birdLabel} capturó a ${target.name} en arena expuesta!`,
              '#FCA5A5'
            );
            this.recordLog(
              'DEPREDADOR',
              `Captura: ${target.name}`,
              `Una ${birdLabel.toLowerCase()} atrapó a ${target.name} fuera de la sombra de los mangles.`,
              target.species
            );
          } else {
            const rawDmg = target.evolutionBranch === 'ARMORED' && target.evolutionTier >= 1 ? 23 : 38;
            const dmg = armoredImmune ? 16 : rawDmg;
            target.health = Math.max(10, target.health - dmg);
            target.hitFlash = 0.8;
            target.behavior = 'SCUTTLING_HIDE';
            target.behaviorTimer = 4.5;
            this.spawnNote(
              target.x,
              target.y - 24,
              armoredImmune
                ? `¡Coraza espinosa repelió a la ${birdLabel.toLowerCase()}! (-${dmg} salud)`
                : `¡Picotazo a ${target.name}! (-${dmg} salud · Busca sombra)`,
              armoredImmune ? '#FBBF24' : '#FCA5A5'
            );
            this.recordLog(
              'DEPREDADOR',
              `Ataque a ${target.name}`,
              `Una ${birdLabel.toLowerCase()} hirió a ${target.name} en campo abierto (-${dmg} salud).`,
              target.species
            );
          }
        }

        p.state = 'LEAVING';
        p.targetCrabId = null;
        p.vx = p.x < WORLD_W * 0.5 ? -260 : 260;
        p.vy = -50;
      }
      return;
    }

    // LEAVING
    p.diveAltitude = clamp(p.diveAltitude + dt * 1.1, 0, 1);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < -240 || p.x > WORLD_W + 240 || p.y < -180) {
      p.active = false;
      p.targetCrabId = null;
      p.cooldown = randRange(24, 38) / this.getDifficultyMultiplier();
    }
  }

  private recordMemorial(c: Crab, cause: string) {
    const info = SPECIES_GUIDE[c.species];
    const days = Math.max(0, this.day - c.bornDay);
    this.recordLog(
      'DESPEDIDA',
      `En memoria de ${c.name}`,
      `${info.commonName} ${PERSONALITY_INFO[c.personality].label.toLowerCase()} · ${cause}. Vivió ${days} día${days === 1 ? '' : 's'} en el santuario, completó ${c.moltCount} mudas, comió ${c.stats.foodsEaten} veces y alcanzó vínculo «${getBondTier(c.bond).label}».${c.parents ? ` Hijo de ${c.parents}.` : ''}`,
      c.species
    );
    if (this.carriedCrabId === c.id) this.carriedCrabId = null;
    if (c.sparPartnerId) this.endSpar(c);
  }

  private updateCrabs(dt: number) {
    const isHighHeat = (this.timeOfDay > 0.28 && this.timeOfDay < 0.56) || this.weather === 'OLA_CALOR';
    const isNight = this.timeOfDay >= 0.8 || this.timeOfDay < 0.04;
    const maxPop = this.getMaxPopulation();
    const crowded = this.crabs.length > maxPop;
    const difficulty = this.getDifficultyMultiplier();
    const diffDrain = 1 + (difficulty - 1) * 0.6;

    for (let i = this.crabs.length - 1; i >= 0; i--) {
      const c = this.crabs[i];
      if ((c.arrivalDelay ?? 0) > 0) {
        c.arrivalDelay = Math.max(0, (c.arrivalDelay ?? 0) - dt);
        if (c.arrivalDelay <= 0) {
          c.arrivalDelay = 0;
          this.triggerArrivalEffects(c);
        }
        continue;
      }
      if ((c.arrivalTimer ?? 0) > 0) {
        c.arrivalTimer = Math.max(0, (c.arrivalTimer ?? 0) - dt);
      }
      c.ageDays += dt / DAY_DURATION_SEC;
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
      if (c.softShellTimer > 0) c.softShellTimer = Math.max(0, c.softShellTimer - dt);
      if (c.breedCooldown > 0) c.breedCooldown = Math.max(0, c.breedCooldown - dt);
      if (c.careCooldown > 0) c.careCooldown = Math.max(0, c.careCooldown - dt);
      if (c.emoteTimer > 0) {
        c.emoteTimer -= dt;
        if (c.emoteTimer <= 0) c.emote = null;
      }
      c.alertCooldown -= dt;
      c.stress = clamp(c.stress - dt * 2.2, 0, 100);
      if (
        c.customAura !== 'NONE' &&
        c.behavior !== 'BURROWED_REST' &&
        c.behavior !== 'BURROWED_MOLTING' &&
        this.particles.length < 110 &&
        Math.random() < dt * 2.3
      ) {
        const aura = CRAB_AURAS.find((a) => a.id === c.customAura);
        if (aura?.sparkleHex) {
          this.particles.push({
            x: c.x + randRange(-14, 14),
            y: c.y + randRange(-10, 6) - c.z,
            vx: randRange(-6, 6),
            vy: randRange(-20, -9),
            size: randRange(1.4, 2.5),
            color: aura.sparkleHex,
            alpha: 0.85,
            life: 0,
            maxLife: randRange(0.55, 0.95),
            gravity: -3,
          });
        }
      }

      if (c.behavior === 'CARRIED') {
        // Dangling from the player's hand: spring-follow the pointer and flail legs
        const b = this.getCurrentBounds();
        const tx = clamp(this.pointerX, b.minX + 10, b.maxX - 10);
        const ty = clamp(this.pointerY + 6, b.minY + 10, b.maxY - 10);
        const prevX = c.x;
        c.x += (tx - c.x) * Math.min(1, dt * 12);
        c.y += (ty - c.y) * Math.min(1, dt * 12);
        c.z = 28 + Math.sin(this.gameTime * 5 + c.patternSeed * 6) * 2.5;
        c.legPhase += dt * (c.personality === 'JUGUETON' ? 14 : 26);
        c.wavePhase += dt * 9;
        c.heading += clamp((c.x - prevX) * 0.02, -0.08, 0.08);
        c.waterDepth = 0;
        c.hunger = clamp(c.hunger - dt * 0.4, 0, 100);
        continue;
      }

      // Gravity & bounce after being dropped
      if (c.z > 0 || c.vz !== 0) {
        c.vz -= 720 * dt;
        c.z += c.vz * dt;
        if (c.z <= 0) {
          c.z = 0;
          if (c.vz < -150) {
            c.vz = -c.vz * 0.32;
            if (this.getWaterDepth(c.x, c.y) <= 0) this.spawnSandBurst(c.x, c.y + 6, 4, '#D9C098');
          } else {
            c.vz = 0;
          }
        }
      }

      const cellIdx = this.gridIndexAt(c.x, c.y);
      const cellMoist = this.moisture[cellIdx];

      const burrowed = c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING';
      const resting = burrowed || c.behavior === 'NAPPING';
      c.waterDepth = burrowed || c.behavior === 'CLIMBING_ROOTS' ? 0 : this.getWaterDepth(c.x, c.y);

      const armoredTierDrain =
        c.evolutionBranch === 'ARMORED' && c.evolutionTier >= 3
          ? 0.5
          : c.evolutionBranch === 'ARMORED' && c.evolutionTier >= 2
          ? 0.65
          : 1;
      const amphibMoistResist =
        c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 3
          ? 0.15
          : c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 1
          ? 0.55
          : 1;
      const persona = PERSONALITY_INFO[c.personality];
      const hungerDrain = (resting ? 0.3 : 0.58) * armoredTierDrain * persona.hungerMult * diffDrain;
      const heatMult =
        c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 3
          ? 0.68
          : this.weather === 'OLA_CALOR'
          ? 1.4
          : isHighHeat
          ? 1.18
          : 0.68;
      const landDweller = c.species === 'LAND_RED' || c.species === 'COCONUT';
      const moistDrain =
        (burrowed || this.weather === 'TORMENTA_VERANO' || c.waterDepth > 0
          ? 0.08
          : heatMult * 0.72 * (1.15 - cellMoist * 0.7) * amphibMoistResist * (landDweller ? 0.85 : 1)) *
        armoredTierDrain *
        diffDrain;
      c.hunger = clamp(c.hunger - dt * hungerDrain, 0, 100);
      c.hydration = clamp(c.hydration - dt * moistDrain, 0, 100);

      if (!burrowed && (c.waterDepth > 0 || cellMoist > 0.62 || this.weather === 'TORMENTA_VERANO')) {
        const rehydrateRate = c.waterDepth > 0 ? 4.8 : 1.6;
        c.hydration = clamp(c.hydration + dt * rehydrateRate, 0, 100);
      }

      if (c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 2 && c.waterDepth > 0) {
        c.health = clamp(c.health + dt * (c.evolutionTier >= 3 ? 3.8 : 2.2), 0, 100);
      }

      // Compute nearby natural decor attractiveness & crab happiness
      let decorScore = 0;
      const nearbyKinds = new Set<DecorKind>();
      for (const dItem of this.decorItems) {
        const d = dist(c.x, c.y, dItem.x, dItem.y);
        if (d < 135) {
          decorScore += (1 - d / 135) * 14;
          nearbyKinds.add(dItem.kind);
        }
      }
      const inShade = this.isInMangroveShade(c.x, c.y);
      let moldExposure = 0;
      for (const m of this.moldPatches) {
        if (dist(c.x, c.y, m.x, m.y) < m.radius + 14) moldExposure++;
      }
      const tightShell = c.species === 'HERMIT' && c.shellFit < 0.75;
      const targetHappy = clamp(
        48 +
          Math.min(28, decorScore) +
          (nearbyKinds.size >= 2 ? 10 : 0) +
          (inShade ? 9 : 0) +
          (c.waterDepth > 0 && c.waterDepth < 0.35 ? (c.personality === 'JUGUETON' ? 12 : 6) : 0) +
          (c.hunger > 60 ? 6 : c.hunger < 25 ? -18 : 0) +
          (c.hydration > 55 ? 5 : c.hydration < 25 ? -18 : 0) -
          (c.hitFlash > 0 ? 22 : 0) -
          (crowded ? 12 : 0) -
          moldExposure * 14 -
          c.stress * 0.22 -
          (tightShell ? 14 : 0) +
          (c.bond >= 80 ? 8 : c.bond >= 40 ? 3 : 0) +
          c.decorLoad * 2,
        10,
        100
      );
      c.happiness = clamp(c.happiness + (targetHappy - c.happiness) * Math.min(1, dt * 0.55), 0, 100);

      if (moldExposure > 0 && !burrowed) {
        c.health -= dt * 0.9 * moldExposure * difficulty;
        if (c.alertCooldown <= 0) {
          c.alertCooldown = 18;
          this.setEmote(c, 'SAD', 1.8);
          this.spawnNote(c.x, c.y - 28, `${c.name} respira esporas de hongo · Raspa el moho`, '#D9F99D');
        }
      }

      const happinessGrowthMult =
        (c.happiness >= 75 ? 1.25 : c.happiness < 35 ? 0.78 : 1.0) *
        (tightShell ? 0.5 : 1) *
        (c.personality === 'GLOTON' ? 1.12 : 1);
      const agileGrowthMult = c.evolutionBranch === 'AGILE' && c.evolutionTier >= 1 ? 1.3 : 1.0;
      const prestigeGrowthMult = this.getGrowthMultiplier();
      const seasonGrowthMult = SEASON_INFO[this.getSeason()].growthMult;
      if (!burrowed && c.hunger > 45 && c.hydration > 40) {
        // Even at REPRODUCTOR stage, crabs continue small molt cycles to unlock/advance evolutionary mutations
        const canAdvanceStageOrMutate = nextStage(c.stage) !== null || c.evolutionTier < 3;
        if (canAdvanceStageOrMutate) {
          c.growthProgress = clamp(
            c.growthProgress + dt * 0.016 * happinessGrowthMult * agileGrowthMult * prestigeGrowthMult * seasonGrowthMult,
            0,
            1.05
          );
        }
      }

      if (c.hunger < 12 || c.hydration < 10) {
        c.health -= dt * 2.3;
      } else if (c.hunger > 55 && c.hydration > 50) {
        c.health = clamp(c.health + dt * 0.85, 0, 100);
      }

      if (c.health <= 0) {
        this.cancelCourtship(c);
        const cause =
          c.hydration < 10 ? 'sus branquias se secaron' : c.hunger < 12 ? 'no encontró alimento' : 'enfermó gravemente';
        this.recordMemorial(c, cause);
        soundEngine.playWarnTap();
        this.spawnNote(c.x, c.y - 16, `${c.name} no resistió (${cause})`, '#FCA5A5');
        if (c.burrowId) {
          const b = this.burrows.find((br) => br.id === c.burrowId);
          if (b) {
            b.crabId = null;
            b.kind = 'ABANDONED';
          }
        }
        this.crabs.splice(i, 1);
        continue;
      }

      if (!burrowed) {
        this.updateCrabQuirks(c, dt, { isNight, isHighHeat, crowded });
      }

      if (
        !burrowed &&
        (c.behavior === 'FORAGING' || c.behavior === 'WAVING') &&
        c.stage === 'REPRODUCTOR' &&
        c.breedCooldown <= 0 &&
        c.hunger > 64 &&
        c.hydration > 58 &&
        c.happiness >= 55 &&
        c.health >= 65 &&
        this.weather !== 'TORMENTA_VERANO' &&
        !this.predator.active &&
        this.crabs.length < maxPop
      ) {
        const mate = this.crabs.find(
          (other) =>
            other.id !== c.id &&
            other.species === c.species &&
            other.sex !== c.sex &&
            (other.stage === 'ADULTO' || other.stage === 'REPRODUCTOR') &&
            (other.behavior === 'FORAGING' || other.behavior === 'WAVING') &&
            other.breedCooldown <= 0 &&
            other.hunger > 58 &&
            other.hydration > 54 &&
            other.happiness >= 55 &&
            other.health >= 65 &&
            dist(c.x, c.y, other.x, other.y) < 105
        );
        if (mate) {
          const bounds = this.getCurrentBounds();
          let originX = clamp((c.x + mate.x) * 0.5, bounds.minX + 52, bounds.maxX - 85);
          let originY = clamp((c.y + mate.y) * 0.5, bounds.minY + 48, bounds.maxY - 52);
          if (this.getWaterDepth(originX, originY) > 0.25) {
            originX = clamp(originX - 42, bounds.minX + 52, bounds.maxX - 85);
            originY = clamp(originY - 30, bounds.minY + 48, bounds.maxY - 52);
          }

          c.behavior = 'COURTING';
          c.courtshipPartnerId = mate.id;
          c.courtshipProgress = 0;
          c.courtshipOriginX = originX;
          c.courtshipOriginY = originY;
          c.courtshipRole = 'LEAD';
          c.behaviorTimer = 8;

          mate.behavior = 'COURTING';
          mate.courtshipPartnerId = c.id;
          mate.courtshipProgress = 0;
          mate.courtshipOriginX = originX;
          mate.courtshipOriginY = originY;
          mate.courtshipRole = 'PARTNER';
          mate.behaviorTimer = 8;

          const isGrandDance = c.happiness >= 76 && mate.happiness >= 76 && c.health >= 80 && mate.health >= 80;
          soundEngine.playCourtshipChime();
          this.spawnNote(
            originX,
            originY - 30,
            isGrandDance
              ? `Danza nupcial compleja: ${c.name} y ${mate.name}`
              : `Danza de cortejo: ${c.name} y ${mate.name}`,
            isGrandDance ? '#FDA4AF' : '#FDE68A'
          );
        }
      }

      this.stepCrabBehavior(c, dt, isHighHeat, cellIdx, maxPop);
    }

    this.resolveCrabCollisions();
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const f = this.footprints[i];
      f.life += dt;
      if (f.life >= f.maxLife) this.footprints.splice(i, 1);
    }
  }

  private updateCrabQuirks(c: Crab, dt: number, env: { isNight: boolean; isHighHeat: boolean; crowded: boolean }) {
    // Gentle, sparse care reminders only when genuinely needed
    if (c.alertCooldown <= 0) {
      if (c.hydration < 16) {
        c.alertCooldown = 40;
        this.setEmote(c, 'THIRST', 2.0);
        this.spawnNote(c.x, c.y - 30, `${c.name} agradece un poco de agua`, '#93C5FD');
      } else if (c.hunger < 16) {
        c.alertCooldown = 40;
        this.setEmote(c, 'HUNGRY', 2.0);
        this.spawnNote(c.x, c.y - 30, `${c.name} busca ${FOOD_LABELS[c.favoriteFood].label.toLowerCase()}`, '#BEF264');
      } else if (c.species === 'HERMIT' && c.shellFit < 0.75 && Math.random() < 0.4) {
        c.alertCooldown = 44;
        this.setEmote(c, 'SAD', 1.8);
      } else {
        c.alertCooldown = randRange(12, 18);
      }
    }

    if (c.behavior !== 'FORAGING') return;

    // Lazy crabs (and most species at night) take surface naps
    const napUrge =
      (c.personality === 'PEREZOSO' ? 0.035 : 0.004) + (env.isNight && c.species !== 'GHOST' ? 0.03 : 0);
    if (c.hunger > 45 && c.hydration > 40 && c.waterDepth <= 0 && Math.random() < dt * napUrge) {
      c.behavior = 'NAPPING';
      c.behaviorTimer = randRange(7, 14);
      this.setEmote(c, 'ZZZ', 2.5);
      return;
    }

    // Curious crabs sniff out buried treasure on their own
    if (c.personality === 'CURIOSO' && Math.random() < dt * 0.12) {
      const idx = this.hiddenSpots.findIndex((h) => !h.revealed && dist(c.x, c.y, h.x, h.y) < 60);
      if (idx >= 0) {
        const spot = this.hiddenSpots[idx];
        this.hiddenSpots.splice(idx, 1);
        const gain = this.grantNacar(8);
        this.setEmote(c, 'STAR', 2);
        this.spawnSandBurst(spot.x, spot.y, 10, '#FDE68A');
        this.spawnNote(spot.x, spot.y - 26, `¡${c.name} desenterró algo brillante! +${gain} nácar`, '#FDE68A');
        this.progressQuest('TREASURE', 1);
        c.behavior = 'EMERGING';
        c.behaviorTimer = 1;
        return;
      }
    }

    // Decorator crabs stitch fragments of nearby coral & seagrass onto their carapace
    if (c.species === 'DECORATOR' && c.decorLoad < 5 && Math.random() < dt * 0.12) {
      const near = this.decorItems.find((d) => d.kind !== 'DECOR_ROCK' && dist(c.x, c.y, d.x, d.y) < 46);
      if (near) {
        c.decorLoad++;
        this.setEmote(c, 'STAR', 1.4);
        if (c.decorLoad === 1 || c.decorLoad === 5) {
          this.spawnNote(c.x, c.y - 28, `${c.name} se viste con ${DECOR_LABELS[near.kind].label.toLowerCase()} (${c.decorLoad}/5)`, '#5EEAD4');
        }
      }
    }

    // Coconut crabs are strong enough to shake fruit & leaves loose from mangroves
    if (c.species === 'COCONUT' && c.hunger < 80 && Math.random() < dt * 0.06) {
      const m = this.mangroves.find((mg) => dist(c.x, c.y, mg.x, mg.y) < 40 && (mg.harvestCooldown ?? 0) <= 0);
      if (m) {
        m.shakeTimer = 0.8;
        m.harvestCooldown = 20;
        this.triggerShake(0.12, 1.6);
        const b = this.getCurrentBounds();
        this.foodItems.push({
          id: uid('fd'),
          x: clamp(m.x + randRange(-30, 30), b.minX + 16, b.maxX - 16),
          y: clamp(m.y + randRange(10, 34), b.minY + 16, b.maxY - 16),
          kind: 'MANGROVE_LEAF',
          amount: 1,
          age: 0,
        });
        this.spawnNote(m.x, m.y - 44, `¡${c.name} sacude el mangle con su fuerza!`, '#C4B5FD');
      }
    }
  }

  private computeCursorReaction(c: Crab): { x: number; y: number } | null {
    if (!this.pointerInside || this.carriedCrabId || c.behavior !== 'FORAGING') return null;
    if (this.activeTool !== 'OBSERVE' || c.hunger < 30 || c.hydration < 25) return null;

    const d = dist(c.x, c.y, this.pointerX, this.pointerY);
    const speed = Math.hypot(this.pointerVX, this.pointerVY);

    // Shy crabs gently pause and watch instead of panicking or bolting away
    if (c.personality === 'TIMIDO' && c.bond < 35 && d < 62 && speed > 260) {
      c.pauseTimer = Math.max(c.pauseTimer, 0.7);
      return null;
    }

    // Bonded friends gently follow you around
    if (c.bond >= 40 && d < 185 && d > 38) {
      if (c.emoteTimer <= 0 && Math.random() < 0.005) this.setEmote(c, 'HEART', 1.4);
      const ang = Math.atan2(c.y - this.pointerY, c.x - this.pointerX);
      c.pauseTimer = 0;
      return { x: this.pointerX + Math.cos(ang) * 32, y: this.pointerY + Math.sin(ang) * 32 };
    }

    // Curious crabs drift closer to a still cursor
    if (c.personality === 'CURIOSO' && d < 195 && d > 52 && speed < 110) {
      const ang = Math.atan2(c.y - this.pointerY, c.x - this.pointerX);
      return { x: this.pointerX + Math.cos(ang) * 46, y: this.pointerY + Math.sin(ang) * 46 };
    }
    return null;
  }

  private resolveCrabCollisions() {
    const active = this.crabs.filter((c) => !this.isBurrowedBehavior(c) && c.behavior !== 'CARRIED' && c.behavior !== 'CLIMBING_ROOTS');
    const radiusOf = (c: Crab) =>
      9.5 * stageScale(c.stage) * c.sizeVar * (c.species === 'COCONUT' ? 1.45 : c.species === 'BLUE_ESTUARY' ? 1.2 : 1);
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      const ra = radiusOf(a);
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        if (a.courtshipPartnerId === b.id) continue;
        const rb = radiusOf(b);
        const minD = ra + rb;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= minD * minD || d2 < 0.0001) continue;
        const d = Math.sqrt(d2);
        const overlap = (minD - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        const ma = ra * ra;
        const mb = rb * rb;
        const wa = mb / (ma + mb);
        const wb = ma / (ma + mb);
        a.x -= nx * overlap * wa * 2;
        a.y -= ny * overlap * wa * 2;
        b.x += nx * overlap * wb * 2;
        b.y += ny * overlap * wb * 2;
        // Bumping transfers a little momentum; big crabs shove small ones aside
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          a.vx -= rel * nx * wa;
          a.vy -= rel * ny * wa;
          b.vx += rel * nx * wb;
          b.vy += rel * ny * wb;
        }
      }

      // Solid obstacles: rocks and mangrove trunks
      const obstacles: { x: number; y: number; r: number }[] = [];
      for (const d of this.decorItems) if (d.kind === 'DECOR_ROCK') obstacles.push({ x: d.x - 2, y: d.y + 1, r: 15 });
      for (const rk of this.calciumRocks) obstacles.push({ x: rk.x, y: rk.y, r: rk.radius * 0.85 });
      if (a.species !== 'MANGROVE_TREE') {
        for (const m of this.mangroves) obstacles.push({ x: m.x, y: m.y, r: 9 * m.maturity });
      }
      for (const o of obstacles) {
        const dx = a.x - o.x;
        const dy = a.y - o.y;
        const minD = o.r + ra * 0.8;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          a.x = o.x + (dx / d) * minD;
          a.y = o.y + (dy / d) * minD;
          // Slide along the obstacle by removing the inward velocity component
          const inward = a.vx * (dx / d) + a.vy * (dy / d);
          if (inward < 0) {
            a.vx -= inward * (dx / d);
            a.vy -= inward * (dy / d);
          }
        }
      }
    }
  }

  private stepCrabBehavior(c: Crab, dt: number, isHighHeat: boolean, cellIdx: number, maxPop: number) {
    c.behaviorTimer -= dt;
    const submerged = this.isSubmerged(c.x, c.y);
    const bounds = this.getCurrentBounds();

    if (c.behavior === 'CARRIED') return;

    // Airborne after a drop: ballistic slide, no steering
    if (c.z > 0) {
      c.x = clamp(c.x + c.vx * dt, bounds.minX + 12, bounds.maxX - 12);
      c.y = clamp(c.y + c.vy * dt, bounds.minY + 12, bounds.maxY - 12);
      c.legPhase += dt * 24;
      return;
    }

    if (c.behavior === 'NAPPING') {
      c.vx *= 0.8;
      c.vy *= 0.8;
      if (c.emoteTimer <= 0 && Math.random() < dt * 0.6) this.setEmote(c, 'ZZZ', 2.2);
      const threatened = this.predator.active && this.predator.state !== 'CRUISING';
      if (c.behaviorTimer <= 0 || threatened || submerged || c.hunger < 35 || c.hydration < 30) {
        c.behavior = threatened ? 'SCUTTLING_HIDE' : 'FORAGING';
        c.behaviorTimer = randRange(2, 4);
        if (threatened) this.setEmote(c, 'ALERT', 1.2);
      }
      return;
    }

    if (c.behavior === 'SPARRING') {
      const rival = c.sparPartnerId ? this.crabs.find((o) => o.id === c.sparPartnerId) : null;
      if (!rival || rival.behavior !== 'SPARRING' || this.predator.active) {
        this.endSpar(c);
        return;
      }
      const ang = Math.atan2(rival.y - c.y, rival.x - c.x);
      const targetHeading = ang + Math.PI * 0.5;
      c.heading += angleDelta(targetHeading, c.heading) * Math.min(1, dt * 8);
      c.wavePhase += dt * 16;
      c.legPhase += dt * 10;
      // Shove back and forth: claws lock, push, release
      const shove = Math.sin(this.gameTime * 9 + (c.id < rival.id ? 0 : Math.PI)) * 22;
      const d = dist(c.x, c.y, rival.x, rival.y);
      const keep = (d - 22) * 2.5;
      c.vx = Math.cos(ang) * (shove + keep);
      c.vy = Math.sin(ang) * (shove + keep);
      c.x = clamp(c.x + c.vx * dt, bounds.minX + 12, bounds.maxX - 12);
      c.y = clamp(c.y + c.vy * dt, bounds.minY + 12, bounds.maxY - 12);
      c.health = clamp(c.health - dt * (c.softShellTimer > 0 ? 3 : 1.4), 0, 100);
      c.stress = clamp(c.stress + dt * 8, 0, 100);
      if (Math.random() < dt * 3) this.spawnSandBurst((c.x + rival.x) / 2, (c.y + rival.y) / 2, 2, '#D9C098');
      if (c.behaviorTimer <= 0 && c.id < rival.id) {
        const powerC = c.health * stageScale(c.stage) * c.sizeVar * (c.personality === 'AUDAZ' ? 1.15 : 1) * randRange(0.8, 1.2);
        const powerR =
          rival.health * stageScale(rival.stage) * rival.sizeVar * (rival.personality === 'AUDAZ' ? 1.15 : 1) * randRange(0.8, 1.2);
        const winner = powerC >= powerR ? c : rival;
        const loser = winner === c ? rival : c;
        this.endSpar(c);
        winner.happiness = clamp(winner.happiness + 6, 0, 100);
        this.setEmote(winner, 'NOTE', 1.8);
        loser.behavior = 'SCUTTLING_HIDE';
        loser.behaviorTimer = 2.5;
        loser.happiness = clamp(loser.happiness - 10, 0, 100);
        this.setEmote(loser, 'SAD', 2);
        this.spawnNote(winner.x, winner.y - 28, `${winner.name} defendió su territorio frente a ${loser.name}`, '#FDBA74');
      }
      return;
    }

    if (c.behavior === 'BURROWED_MOLTING') {
      const burrow = this.burrows.find((b) => b.id === c.burrowId);
      if (!burrow) {
        c.behavior = 'FORAGING';
        return;
      }
      c.x = burrow.x;
      c.y = burrow.y;
      const seasonMoltMult = SEASON_INFO[this.getSeason()].moltRateMult;
      const moltRateMult =
        (c.evolutionBranch === 'AGILE' && c.evolutionTier >= 2 ? 1.45 : 1) * this.getGrowthMultiplier() * seasonMoltMult;
      c.moltProgress += dt * 0.058 * moltRateMult;
      if (c.moltProgress >= 1.0) {
        this.completeMoltForCrab(c, burrow);
      }
      return;
    }

    if (c.behavior === 'BURROWED_REST') {
      const burrow = this.burrows.find((b) => b.id === c.burrowId);
      if (!burrow) {
        c.behavior = 'FORAGING';
        return;
      }
      c.x = burrow.x;
      c.y = burrow.y;

      const trapChance = this.weather === 'OLA_CALOR' ? 0.14 : 0.08;
      if (burrow.moisture < 0.19 && burrow.kind === 'REST' && Math.random() < dt * trapChance) {
        burrow.kind = 'TRAPPED';
        this.spawnNote(burrow.x, burrow.y - 22, '¡Arena reseca selló una madriguera!', '#FCA5A5');
      }

      if (
        burrow.kind !== 'TRAPPED' &&
        !this.predator.active &&
        this.weather !== 'TORMENTA_VERANO' &&
        !this.isSubmerged(burrow.x, burrow.y) &&
        c.behaviorTimer <= 0 &&
        (!isHighHeat || c.hunger < 48)
      ) {
        burrow.sealProgress = 0;
        burrow.crabId = null;
        c.burrowId = null;
        c.behavior = 'EMERGING';
        c.behaviorTimer = 1.1;
        c.targetX = clamp(c.x + randRange(-36, 36), bounds.minX + 24, bounds.maxX - 36);
        c.targetY = clamp(c.y + randRange(16, 34), bounds.minY + 24, bounds.maxY - 36);
        c.arrivalSource = 'EXCAVATION';
        c.arrivalDuration = 0.65;
        c.arrivalTimer = 0.65;
      }
      return;
    }

    if (c.behavior === 'CLIMBING_ROOTS') {
      c.vx = 0;
      c.vy = 0;
      if (this.weather === 'DESPEJADO' && this.tideLevel < 0.58 && c.behaviorTimer <= 0) {
        c.behavior = 'FORAGING';
        c.behaviorTimer = 4;
      }
      return;
    }

    if (c.behavior === 'DIGGING') {
      c.legPhase += dt * 18;
      if (Math.random() < dt * 7) {
        this.spawnSandBurst(c.x, c.y + 4, 2, BURROW_STYLE[c.species].burstColor);
      }
      if (c.behaviorTimer <= 0) {
        const canMoltNow = nextStage(c.stage) !== null || c.evolutionTier < 3;
        const wantMolt = c.growthProgress >= 1 && canMoltNow && c.calcium >= 45;
        const burrow: Burrow = {
          id: uid('brw'),
          x: c.x,
          y: c.y,
          radius: 15 * stageScale(c.stage),
          kind: wantMolt ? 'MOLT' : 'REST',
          species: c.species,
          crabId: c.id,
          pellets: Math.floor(randRange(4, 9)),
          chimneyHeight:
            c.species === 'LAND_RED'
              ? randRange(9, 14)
              : c.species === 'BLUE_ESTUARY'
              ? randRange(10, 16)
              : 0,
          hasExuvia: false,
          moisture: this.moisture[cellIdx],
          sealProgress: 1,
          disturbedCount: 0,
          age: 0,
        };
        this.burrows.push(burrow);
        this.oxygen[cellIdx] = clamp(this.oxygen[cellIdx] + 0.18, 0, 1);
        c.burrowId = burrow.id;
        c.behavior = wantMolt ? 'BURROWED_MOLTING' : 'BURROWED_REST';
        c.behaviorTimer = randRange(10, 18);
        c.moltProgress = 0;
      }
      return;
    }

    if (c.behavior === 'WAVING') {
      c.wavePhase += dt * 7.5;
      c.vx = 0;
      c.vy = 0;
      if (c.behaviorTimer <= 0) {
        c.behavior = 'FORAGING';
        c.behaviorTimer = randRange(3, 6);
      }
      return;
    }

    if (c.behavior === 'COURTING') {
      const partner = c.courtshipPartnerId
        ? this.crabs.find((other) => other.id === c.courtshipPartnerId)
        : null;
      if (
        !partner ||
        partner.behavior !== 'COURTING' ||
        this.weather === 'TORMENTA_VERANO' ||
        this.predator.active ||
        this.getWaterDepth(c.x, c.y) > 0.36
      ) {
        this.cancelCourtship(c);
        return;
      }

      const avgHappy = (c.happiness + partner.happiness) * 0.5;
      const avgHealth = (c.health + partner.health) * 0.5;
      const isComplex = avgHappy >= 76 && avgHealth >= 80;
      const danceDuration = isComplex ? 6.2 : 4.5;

      c.courtshipProgress = clamp(c.courtshipProgress + dt / danceDuration, 0, 1);
      c.wavePhase += dt * (isComplex ? 11.5 : 8.5);
      c.legPhase += dt * (isComplex ? 16 : 12);

      const p = c.courtshipProgress;
      const sign = c.courtshipRole === 'LEAD' ? -1 : 1;
      let goalX = c.courtshipOriginX;
      let goalY = c.courtshipOriginY;

      if (p < 0.3) {
        // Act 1: Synchronized lateral sidestep approach
        const actT = p / 0.3;
        const sway = Math.sin(actT * Math.PI * 3) * 14 * sign;
        const sep = 34 - actT * 6;
        goalX = c.courtshipOriginX + sign * sep;
        goalY = c.courtshipOriginY + sway;
      } else if (p < 0.72) {
        // Act 2: Orbital spiral & synchronized claw semaphore duel
        const actT = (p - 0.3) / 0.42;
        const revolutions = isComplex ? 2.5 : 1.5;
        const angle = actT * Math.PI * revolutions + (sign > 0 ? Math.PI : 0);
        const orbitR = 28 - actT * 8 + Math.sin(actT * Math.PI * 4) * 3;
        goalX = c.courtshipOriginX + Math.cos(angle) * orbitR;
        goalY = c.courtshipOriginY + Math.sin(angle) * orbitR * 0.65;

        if (c.courtshipRole === 'LEAD' && this.particles.length < 90 && Math.random() < dt * (isComplex ? 5 : 2.6)) {
          this.particles.push({
            x: c.courtshipOriginX + randRange(-18, 18),
            y: c.courtshipOriginY - randRange(8, 18),
            vx: randRange(-12, 12),
            vy: randRange(-26, -14),
            size: isComplex ? randRange(2.2, 3.6) : 2.2,
            color: Math.random() > 0.45 ? '#FDA4AF' : '#FDE68A',
            alpha: 0.9,
            life: 0,
            maxLife: randRange(0.7, 1.15),
            gravity: -6,
          });
        }
      } else {
        // Act 3: Face-to-face rhythmic nuptial bowing
        const actT = clamp((p - 0.72) / 0.28, 0, 1);
        const sep = 20 - Math.sin(actT * Math.PI * 3) * 4;
        goalX = c.courtshipOriginX + sign * sep;
        goalY = c.courtshipOriginY;
      }

      goalX = clamp(goalX, bounds.minX + 18, bounds.maxX - 18);
      goalY = clamp(goalY, bounds.minY + 18, bounds.maxY - 18);
      const stepBlend = Math.min(1, dt * 6.5);
      c.vx = (goalX - c.x) * 4.5;
      c.vy = (goalY - c.y) * 4.5;
      c.x += (goalX - c.x) * stepBlend;
      c.y += (goalY - c.y) * stepBlend;
      c.facing = Math.atan2(partner.y - c.y, partner.x - c.x) + Math.PI * 0.5;
      c.heading += angleDelta(c.facing, c.heading) * Math.min(1, dt * 6);

      if (c.courtshipRole === 'LEAD' && c.courtshipProgress >= 1 && partner.courtshipProgress >= 0.96) {
        const successProb = isComplex ? 1.0 : clamp((avgHappy * 0.55 + avgHealth * 0.45) / 100, 0.58, 0.98);
        const agileBreedCd =
          (c.evolutionBranch === 'AGILE' && c.evolutionTier >= 2) ||
          (partner.evolutionBranch === 'AGILE' && partner.evolutionTier >= 2)
            ? 30
            : 46;

        const succeeded = Math.random() <= successProb && this.crabs.length < maxPop;
        const ox = c.courtshipOriginX;
        const oy = c.courtshipOriginY;

        this.cancelCourtship(c);

        if (succeeded) {
          c.breedCooldown = agileBreedCd;
          partner.breedCooldown = agileBreedCd;
          const baby = this.createCrab(
            c.species,
            Math.random() > 0.5 ? 'M' : 'F',
            'JUVENIL',
            clamp(ox + randRange(-18, 18), bounds.minX + 25, bounds.maxX - 95),
            clamp(oy + randRange(-16, 16), bounds.minY + 25, bounds.maxY - 35),
            `${c.name} y ${partner.name}`
          );
          baby.happiness = isComplex ? 88 : 74;
          baby.health = isComplex ? 100 : 94;
          // Offspring sometimes inherit a parent's temperament
          if (Math.random() < 0.55) baby.personality = Math.random() < 0.5 ? c.personality : partner.personality;
          baby.tint = clamp((c.tint + partner.tint) * 0.5 + randRange(-0.3, 0.3), -1, 1);
          if (Math.random() < 0.45 && (c.customGlaze || partner.customGlaze)) {
            baby.customGlaze = c.customGlaze ?? partner.customGlaze;
          }
          if (
            (c.evolutionBranch === 'AGILE' && c.evolutionTier >= 3) ||
            (partner.evolutionBranch === 'AGILE' && partner.evolutionTier >= 3)
          ) {
            baby.evolutionBranch = 'AGILE';
            baby.evolutionTier = 1;
            this.unlockedEvolutionNodes.add('AGILE_1');
          }
          this.spawnCrabArrival(baby, 'HATCH', { exactOrigin: true });
          this.setEmote(baby, 'HEART', 2.5);
          this.setEmote(c, 'HEART', 2.5);
          this.setEmote(partner, 'HEART', 2.5);
          this.crabs.push(baby);
          this.progressQuest('BREED', 1);

          const breedGain = this.grantNacar(isComplex ? 24 : 16);
          soundEngine.playDiscovery();
          if (isComplex) this.spawnSandBurst(ox, oy, 10, '#FDA4AF');
          this.spawnNote(
            baby.x,
            baby.y - 26,
            isComplex
              ? `¡Danza perfecta! Nació ${baby.name} (+${breedGain} nácar)`
              : `¡Nueva cría: ${baby.name}! +${breedGain} nácar`,
            '#86EFAC'
          );
          this.pushSpecialEvent(
            createBirthEventNotice(baby.name, SPECIES_GUIDE[c.species].commonName, isComplex, baby.id, uid('sev'))
          );
          this.recordLog(
            'APAREAMIENTO',
            isComplex ? `Danza nupcial compleja: ${c.name} y ${partner.name}` : `Cortejo exitoso: ${c.name} y ${partner.name}`,
            `Tras su danza de cortejo (${Math.round(avgHappy)}% felicidad · ${Math.round(avgHealth)}% salud) nació ${baby.name} (+${breedGain} nácar).`,
            c.species
          );
        } else {
          c.breedCooldown = 18;
          partner.breedCooldown = 18;
          this.spawnNote(
            ox,
            oy - 24,
            `Cortejo interrumpido · Mejora felicidad o salud (${Math.round(avgHappy)}%)`,
            '#FDE68A'
          );
        }
      }
      return;
    }

    // Mangrove tree crabs climb roots during storms or high tide!
    if (
      c.species === 'MANGROVE_TREE' &&
      (this.weather === 'TORMENTA_VERANO' || this.weather === 'MAREA_EXCEPCIONAL' || submerged) &&
      this.mangroves.length > 0
    ) {
      let nearestM = this.mangroves[0];
      let bestD = dist(c.x, c.y, nearestM.x, nearestM.y);
      for (const m of this.mangroves) {
        const d = dist(c.x, c.y, m.x, m.y);
        if (d < bestD) {
          bestD = d;
          nearestM = m;
        }
      }
      c.targetX = nearestM.x;
      c.targetY = nearestM.y - 12;
      if (bestD < 26) {
        c.behavior = 'CLIMBING_ROOTS';
        c.behaviorTimer = 7;
        return;
      }
    }

    const baseSafeDepth =
      c.species === 'BLUE_ESTUARY'
        ? 0.48
        : c.species === 'FIDDLER' || c.species === 'HERMIT'
        ? 0.34
        : c.species === 'MANGROVE_TREE'
        ? 0.24
        : 0.2;
    const maxSafeDepth =
      baseSafeDepth +
      (c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 3
        ? 0.3
        : c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 1
        ? 0.18
        : 0);
    const tooDeep = c.waterDepth > maxSafeDepth;

    const readyToMolt = c.growthProgress >= 1.0 && (nextStage(c.stage) !== null || c.evolutionTier < 3) && c.calcium >= 45;
    const stormShelter = this.weather === 'TORMENTA_VERANO' && c.species !== 'MANGROVE_TREE' && Math.random() < dt * 0.45;
    const inShade = this.isInMangroveShade(c.x, c.y);

    // If crab was fleeing a predator and has now reached mangrove shade, calm down inside cover
    if (c.behavior === 'SCUTTLING_HIDE' && inShade && !readyToMolt && !tooDeep) {
      c.behavior = 'FORAGING';
      c.behaviorTimer = randRange(2.5, 4.5);
    }

    const needsShelter =
      tooDeep ||
      stormShelter ||
      (c.behavior === 'SCUTTLING_HIDE' && !inShade) ||
      (isHighHeat && !inShade && c.hydration < 46 && c.waterDepth <= 0) ||
      (this.tideLevel > 0.76 && submerged && Math.random() < dt * 0.35);

    if (c.behavior === 'EMERGING') {
      if (c.behaviorTimer <= 0 || dist(c.x, c.y, c.targetX, c.targetY) < 9) {
        c.behavior = 'FORAGING';
        c.behaviorTimer = randRange(3, 6);
      }
    } else if (readyToMolt || needsShelter) {
      const openBurrow = this.burrows.find(
        (b) => !b.crabId && b.kind !== 'TRAPPED' && dist(c.x, c.y, b.x, b.y) < 130 && !this.isSubmerged(b.x, b.y)
      );
      const nearestShade = !readyToMolt && !tooDeep && !stormShelter ? this.findNearestMangroveShade(c.x, c.y) : null;
      const preferShade =
        nearestShade !== null &&
        (!openBurrow || nearestShade.dist < dist(c.x, c.y, openBurrow.x, openBurrow.y) * 1.15);

      if (preferShade && nearestShade) {
        c.targetX = nearestShade.x;
        c.targetY = nearestShade.y;
      } else if (openBurrow) {
        c.targetX = openBurrow.x;
        c.targetY = openBurrow.y;
        if (dist(c.x, c.y, openBurrow.x, openBurrow.y) < 12) {
          openBurrow.crabId = c.id;
          openBurrow.species = c.species;
          openBurrow.kind = readyToMolt ? 'MOLT' : 'REST';
          openBurrow.sealProgress = 1;
          c.burrowId = openBurrow.id;
          c.behavior = readyToMolt ? 'BURROWED_MOLTING' : 'BURROWED_REST';
          c.behaviorTimer = randRange(10, 17);
          c.moltProgress = 0;
          return;
        }
      } else if (!submerged && this.burrows.length < 22) {
        c.behavior = 'DIGGING';
        c.behaviorTimer = 1.4;
        return;
      } else {
        c.targetX = clamp(c.x - 135, bounds.minX + 30, bounds.maxX - 90);
        c.targetY = clamp(c.y - 85, bounds.minY + 30, bounds.maxY - 40);
      }
    } else {
      let nearestFood: FoodItem | null = null;
      let bestFoodD = c.personality === 'GLOTON' ? 380 : 260;
      const rotAge = this.getRotAge();
      let bestFoodScore = Infinity;
      for (const f of this.foodItems) {
        const rotten = f.age > rotAge;
        if (rotten && c.personality !== 'GLOTON') continue;
        const d = dist(c.x, c.y, f.x, f.y);
        if (d >= bestFoodD) continue;
        // Crabs walk a little further for their favourite food
        const score = d * (f.kind === c.favoriteFood ? 0.6 : 1);
        if (score < bestFoodScore) {
          bestFoodScore = score;
          bestFoodD = d;
          nearestFood = f;
        }
      }
      if (nearestFood) bestFoodD = dist(c.x, c.y, nearestFood.x, nearestFood.y);

      const flee = this.computeCursorReaction(c);

      if (flee) {
        c.targetX = flee.x;
        c.targetY = flee.y;
      } else if (nearestFood && (c.hunger < (c.personality === 'GLOTON' ? 96 : 88) || nearestFood.kind === 'CALCIUM')) {
        c.targetX = nearestFood.x;
        c.targetY = nearestFood.y;
        c.pauseTimer = Math.min(c.pauseTimer, 0.1);
        if (bestFoodD < 18) {
          c.stats.foodsEaten++;
          const isFav = nearestFood.kind === c.favoriteFood;
          if (nearestFood.age > rotAge) {
            c.health = clamp(c.health - 6, 0, 100);
            this.setEmote(c, 'SAD', 1.6);
            this.spawnNote(c.x, c.y - 24, `${c.name} comió restos podridos (-salud)`, '#FCA5A5');
          } else if (isFav) {
            c.happiness = clamp(c.happiness + 10, 0, 100);
            this.setEmote(c, 'HEART', 1.6);
          } else {
            this.setEmote(c, 'NOTE', 1.0);
          }
          if (nearestFood.byPlayer) {
            this.gainBond(c, isFav ? 4 : 2);
            this.progressQuest('FEED', 1);
            nearestFood.byPlayer = false;
          }
          if (nearestFood.kind === 'CALCIUM') {
            c.calcium = clamp(c.calcium + 34, 0, 100);
            c.hunger = clamp(c.hunger + 12, 0, 100);
          } else if (nearestFood.kind === 'MANGROVE_LEAF') {
            c.hunger = clamp(c.hunger + 36, 0, 100);
            c.hydration = clamp(c.hydration + 10, 0, 100);
          } else {
            c.hunger = clamp(c.hunger + 32, 0, 100);
            c.calcium = clamp(c.calcium + 8, 0, 100);
          }
          nearestFood.amount -= 0.5;
          if (nearestFood.amount <= 0) {
            this.foodItems = this.foodItems.filter((fi) => fi.id !== nearestFood!.id);
          }
          this.grantNacar(3);
          if (c.species === 'FIDDLER' && this.pellets.length < 180) {
            this.pellets.push({
              x: c.x + randRange(-12, 12),
              y: c.y + randRange(-10, 10),
              r: randRange(1.8, 3.0),
              tone: Math.random(),
              alpha: 0.75,
            });
          }
        }
      } else {
        if (c.hunger < 65 && this.biofilm[cellIdx] > 0.25) {
          this.biofilm[cellIdx] = Math.max(0.05, this.biofilm[cellIdx] - dt * 0.08);
          c.hunger = clamp(c.hunger + dt * 5.5, 0, 100);
        }

        if (c.behaviorTimer <= 0 || dist(c.x, c.y, c.targetX, c.targetY) < 16) {
          if (c.species === 'FIDDLER' && c.sex === 'M' && c.waterDepth <= 0 && Math.random() < 0.34) {
            c.behavior = 'WAVING';
            c.behaviorTimer = randRange(1.8, 3.2);
            return;
          }
          // Occasionally gravitate toward natural decor or shallow shore to hydrate
          const wantSplash = c.hydration < 58 && Math.random() < 0.45;
          const nearbyDecor =
            !wantSplash && this.decorItems.length > 0 && Math.random() < 0.4
              ? this.decorItems[Math.floor(Math.random() * this.decorItems.length)]
              : null;

          let tx: number;
          let ty: number;
          if (nearbyDecor && this.isWithinUnlockedBounds(nearbyDecor.x, nearbyDecor.y)) {
            tx = clamp(nearbyDecor.x + randRange(-38, 38), bounds.minX + 25, bounds.maxX - 35);
            ty = clamp(nearbyDecor.y + randRange(-32, 32), bounds.minY + 25, bounds.maxY - 35);
          } else if (wantSplash) {
            tx = randRange(bounds.minX + (bounds.maxX - bounds.minX) * 0.48, bounds.maxX - 45);
            ty = randRange(bounds.minY + (bounds.maxY - bounds.minY) * 0.35, bounds.maxY - 35);
          } else {
            tx =
              c.species === 'GHOST'
                ? randRange(bounds.minX + (bounds.maxX - bounds.minX) * 0.45, bounds.maxX - 60)
                : c.species === 'LAND_RED' || c.species === 'BLUE_ESTUARY'
                ? randRange(bounds.minX + 25, bounds.minX + (bounds.maxX - bounds.minX) * 0.6)
                : randRange(bounds.minX + 35, bounds.maxX - 80);
            ty = randRange(bounds.minY + 30, bounds.maxY - 40);
          }

          // Playful crabs chase a random companion for a bit
          if (c.personality === 'JUGUETON' && Math.random() < 0.4) {
            const others = this.crabs.filter((o) => o.id !== c.id && o.behavior === 'FORAGING' && dist(c.x, c.y, o.x, o.y) < 220);
            if (others.length > 0) {
              const o = others[Math.floor(Math.random() * others.length)];
              tx = o.x + randRange(-14, 14);
              ty = o.y + randRange(-14, 14);
              if (Math.random() < 0.5) this.setEmote(c, 'NOTE', 1.2);
            }
          }
          if (this.isWithinUnlockedBounds(tx, ty) && this.getWaterDepth(tx, ty) <= maxSafeDepth) {
            c.targetX = tx;
            c.targetY = ty;
          }
          c.behaviorTimer = randRange(3.2, 6.5);
          // Real crabs move in bursts: scuttle, freeze, look around
          if (Math.random() < PERSONALITY_INFO[c.personality].pauseChance) {
            c.pauseTimer = randRange(0.4, 1.6);
          }
        }
      }
    }

    // Hydrodynamic physics when wading/swimming in water vs crisp traction on sand
    const dx = c.targetX - c.x;
    const dy = c.targetY - c.y;
    const d = Math.hypot(dx, dy);
    const inWater = c.waterDepth > 0;
    const amphibWaterBoost = c.evolutionBranch === 'AMPHIBIOUS' && c.evolutionTier >= 2 ? 1.4 : 1.0;
    const dragFactor = inWater ? clamp((1 - c.waterDepth * 1.12) * amphibWaterBoost, 0.44, 1.15) : 1.0;

    c.entrySplashCd = Math.max(0, (c.entrySplashCd ?? 0) - dt);
    const targetSubm = inWater ? clamp(0.28 + c.waterDepth * 0.72, 0.28, 1) : 0;
    c.submersion = (c.submersion ?? 0) + (targetSubm - (c.submersion ?? 0)) * Math.min(1, dt * (inWater ? 8.5 : 10));
    if (inWater) {
      c.wetTimer = 5.5;
    } else {
      c.wetTimer = Math.max(0, (c.wetTimer ?? 0) - dt);
    }

    let desiredVx = 0;
    let desiredVy = 0;
    let speedMag = 0;

    if (c.pauseTimer > 0) {
      c.pauseTimer -= dt;
    }
    const paused = c.pauseTimer > 0 && c.behavior !== 'SCUTTLING_HIDE' && !tooDeep;

    // Substrate traction: sticky mud, loose dry sand, firm damp sand
    const cellMoistNow = this.moisture[cellIdx];
    const mudLover = c.species === 'LAND_RED' || c.species === 'BLUE_ESTUARY' || c.species === 'MANGROVE_TREE';
    const traction = inWater
      ? 1
      : cellMoistNow > 0.74
      ? mudLover
        ? 0.96
        : 0.8
      : cellMoistNow < 0.24
      ? c.species === 'GHOST'
        ? 1.12
        : 0.9
      : 1;

    if (d > 4 && !paused) {
      const speciesSpeed =
        c.species === 'GHOST'
          ? 1.48
          : c.species === 'BLUE_ESTUARY'
          ? 0.85
          : c.species === 'COCONUT'
          ? 0.7
          : c.species === 'DECORATOR'
          ? 0.75
          : 1.0;
      const agileSpeedBoost =
        c.evolutionBranch === 'AGILE' && c.evolutionTier >= 3
          ? 1.5
          : c.evolutionBranch === 'AGILE' && c.evolutionTier >= 1
          ? 1.3
          : 1.0;
      const nightBoost = c.species === 'GHOST' && (this.timeOfDay >= 0.78 || this.timeOfDay < 0.08) ? 1.2 : 1;
      const stressBoost = c.stress > 45 ? 1.25 : 1;
      const shellDrag = c.species === 'HERMIT' && c.shellFit < 0.75 ? 0.85 : 1;
      const arrive = clamp(d / 32, 0.35, 1);
      const baseSpeed =
        (c.behavior === 'SCUTTLING_HIDE' ? 94 : 40) *
        speciesSpeed *
        agileSpeedBoost *
        PERSONALITY_INFO[c.personality].speedMult *
        nightBoost *
        stressBoost *
        shellDrag *
        (c.stage === 'JUVENIL' ? 1.1 : 0.96) *
        (1.06 - (c.sizeVar - 1) * 0.6);
      speedMag = baseSpeed * dragFactor * traction * arrive;
      desiredVx = (dx / d) * speedMag;
      desiredVy = (dy / d) * speedMag;
    }

    if (inWater) {
      const flow = this.getWaterFlow(c.x, c.y);
      const buoyPush = clamp(c.waterDepth * 1.45, 0.22, 0.92);
      desiredVx += flow.fx * buoyPush - (tooDeep ? 28 : 0);
      desiredVy += flow.fy * buoyPush - (tooDeep ? 20 : 0);
      const blend = Math.min(1, dt * 3.8);
      c.vx += (desiredVx - c.vx) * blend;
      c.vy += (desiredVy - c.vy) * blend;
      // Continuous buoyancy drag in deeper water
      c.vx *= 1 - clamp(c.waterDepth * 0.45 * dt, 0, 0.15);
      c.vy *= 1 - clamp(c.waterDepth * 0.45 * dt, 0, 0.15);
    } else {
      // Mass-dependent acceleration: heavy crabs lumber, ghost crabs snap into a sprint
      const accel =
        (c.species === 'COCONUT' ? 3 : c.species === 'BLUE_ESTUARY' ? 4.5 : c.species === 'GHOST' ? 12 : 8) /
        Math.max(0.8, c.sizeVar * stageScale(c.stage));
      const blend = Math.min(1, dt * accel * (traction < 0.85 ? 0.7 : 1));
      c.vx += (desiredVx - c.vx) * blend;
      c.vy += (desiredVy - c.vy) * blend;
    }

    const moveSpeed = Math.hypot(c.vx, c.vy);
    if (inWater) {
      c.swimPhase = (c.swimPhase ?? 0) + dt * (3.8 + moveSpeed * 0.24);
    }
    if (moveSpeed > 2) {
      const nextX = clamp(c.x + c.vx * dt, bounds.minX + 12, bounds.maxX - 12);
      const nextY = clamp(c.y + c.vy * dt, bounds.minY + 12, bounds.maxY - 12);
      const nextDepth = this.getWaterDepth(nextX, nextY);
      // Allow entering shallow water freely; resist wading into deep abyss unless already deep
      if (nextDepth <= maxSafeDepth + 0.08 || nextDepth < c.waterDepth) {
        c.stats.distance += Math.hypot(nextX - c.x, nextY - c.y);
        c.x = nextX;
        c.y = nextY;
      } else {
        c.vx *= -0.3;
        c.vy *= -0.3;
      }
      c.legPhase += dt * (moveSpeed * (inWater ? 0.18 : 0.28));
      c.facing = Math.atan2(c.vy, c.vx) + Math.PI * 0.5;
    }

    // Body orientation: true crabs scuttle sideways, hermits & coconut crabs walk forward
    if (moveSpeed > 8) {
      const motion = Math.atan2(c.vy, c.vx);
      let targetHeading: number;
      if (c.species === 'HERMIT' || c.species === 'COCONUT') {
        targetHeading = motion + Math.PI * 0.5;
      } else {
        const optA = motion;
        const optB = motion + Math.PI;
        targetHeading = Math.abs(angleDelta(optA, c.heading)) < Math.abs(angleDelta(optB, c.heading)) ? optA : optB;
      }
      const turnRate = c.species === 'COCONUT' ? 3 : c.species === 'GHOST' ? 9 : 6;
      c.heading += angleDelta(targetHeading, c.heading) * Math.min(1, dt * turnRate);
    } else if (paused && c.personality === 'CURIOSO' && this.pointerInside) {
      // Curious crabs swivel to watch the cursor while standing still
      const look = Math.atan2(this.pointerY - c.y, this.pointerX - c.x) + Math.PI * 0.5;
      c.heading += angleDelta(look, c.heading) * Math.min(1, dt * 2.5);
    }

    // Footprints in damp sand, mud, or while dripping wet right after exiting water
    if (!inWater && moveSpeed > 6 && (cellMoistNow > 0.42 || (c.wetTimer ?? 0) > 0.6)) {
      c.stepAccum += moveSpeed * dt;
      const stride = 7 * stageScale(c.stage) * c.sizeVar;
      if (c.stepAccum > stride) {
        c.stepAccum = 0;
        c.stepSide = -c.stepSide;
        if (this.footprints.length > 420) this.footprints.shift();
        const perp = Math.atan2(c.vy, c.vx) + Math.PI * 0.5;
        const spread = 7 * stageScale(c.stage) * c.sizeVar;
        this.footprints.push({
          x: c.x + Math.cos(perp) * spread * c.stepSide,
          y: c.y + 4 + Math.sin(perp) * spread * c.stepSide * 0.6,
          angle: Math.atan2(c.vy, c.vx),
          life: 0,
          maxLife: cellMoistNow > 0.74 || (c.wetTimer ?? 0) > 1 ? 9 : 5.5,
          size: (c.species === 'COCONUT' ? 2.2 : 1.4) * stageScale(c.stage),
        });
      }
    }

    const nowDepth = this.getWaterDepth(c.x, c.y);
    const nowInWater = nowDepth > 0;
    if (!c.wasInWater && nowInWater) {
      // Water entry physics: momentum dampening, gentle plunge pitch, velocity-scaled splash & double ripples
      const entryIntensity = clamp(moveSpeed / 55, 0.35, 1.45);
      c.vx *= 0.56;
      c.vy *= 0.56;
      c.waterPitch = 0.28 * entryIntensity;
      c.wetTimer = 5.5;
      if ((c.entrySplashCd ?? 0) <= 0) {
        c.entrySplashCd = 0.38;
        this.spawnWaterRipple(c.x, c.y + 3, 24 + 12 * entryIntensity, 0.86);
        this.spawnWaterRipple(c.x, c.y + 3, 14 + 7 * entryIntensity, 0.6);
        this.spawnWaterSplash(c.x, c.y + 2, Math.round(5 + 6 * entryIntensity));
        if (this.splashSoundCooldown <= 0) {
          soundEngine.playWaterSplash();
          this.splashSoundCooldown = 0.28;
        }
      }
    } else if (c.wasInWater && !nowInWater) {
      // Water exit: crisp shore step-out hop + water droplets shaking off shell
      c.vz = Math.max(c.vz, 38);
      c.waterPitch = -0.18;
      c.wetTimer = 5.5;
      this.spawnWaterRipple(c.x, c.y + 4, 22, 0.56);
      this.spawnWaterSplash(c.x, c.y + 2, 4);
    } else if (nowInWater && moveSpeed > 10) {
      // Trailing V-wake ripples & rising underwater bubbles while paddling
      if (Math.random() < dt * (moveSpeed * 0.16)) {
        this.spawnWaterRipple(c.x - c.vx * 0.08, c.y + 4 - c.vy * 0.08, 16 + nowDepth * 14, 0.44);
      }
      if (nowDepth > 0.14 && this.particles.length < 110 && Math.random() < dt * 2.8) {
        this.particles.push({
          x: c.x + randRange(-8, 8),
          y: c.y + randRange(-3, 4),
          vx: randRange(-6, 6),
          vy: randRange(-24, -12),
          size: randRange(1.4, 2.5),
          color: '#E0F2FE',
          alpha: 0.72,
          life: 0,
          maxLife: randRange(0.38, 0.65),
          gravity: -18,
        });
      }
    }

    // Buoyancy wave pitch relaxation
    const targetPitch = nowInWater
      ? Math.sin(this.gameTime * 3.8 + (c.swimPhase ?? 0) * 0.45) * (0.06 + nowDepth * 0.1)
      : 0;
    c.waterPitch = (c.waterPitch ?? 0) + (targetPitch - (c.waterPitch ?? 0)) * Math.min(1, dt * 6);

    c.waterDepth = nowDepth;
    c.wasInWater = nowInWater;
  }

  private updateBurrows(dt: number) {
    for (let i = this.burrows.length - 1; i >= 0; i--) {
      const b = this.burrows[i];
      b.age += dt;
      const idx = this.gridIndexAt(b.x, b.y);
      b.moisture = this.moisture[idx];
      if (!b.crabId && !b.hasExuvia && b.age > 95) {
        this.burrows.splice(i, 1);
      }
    }
    for (let i = this.foodItems.length - 1; i >= 0; i--) {
      this.foodItems[i].age += dt;
      if (this.foodItems[i].age > 110) {
        this.foodItems.splice(i, 1);
      }
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.waterRipples.length - 1; i >= 0; i--) {
      const r = this.waterRipples[i];
      r.life += dt;
      const p = r.life / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * (1 - Math.pow(1 - p, 2));
      if (r.life >= r.maxLife) {
        this.waterRipples.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.sandTapRipples.length - 1; i >= 0; i--) {
      const sr = this.sandTapRipples[i];
      sr.life += dt;
      if (sr.life >= sr.maxLife) {
        this.sandTapRipples.splice(i, 1);
      }
    }
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.life += dt;
      n.y -= 18 * dt;
      if (n.life >= n.maxLife) {
        this.notes.splice(i, 1);
      }
    }
  }

  private spawnWaterRipple(x: number, y: number, maxRadius: number, alpha: number) {
    if (this.waterRipples.length > 75) {
      this.waterRipples.shift();
    }
    this.waterRipples.push({
      x,
      y,
      radius: 6,
      maxRadius,
      alpha,
      life: 0,
      maxLife: 0.72,
    });
  }

  private spawnWaterSplash(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = randRange(-Math.PI, 0);
      const spd = randRange(30, 82);
      this.particles.push({
        x: x + randRange(-6, 6),
        y: y + randRange(-3, 3),
        vx: Math.cos(a) * spd + randRange(-14, 14),
        vy: Math.sin(a) * spd - randRange(12, 34),
        size: randRange(1.8, 3.4),
        color: Math.random() > 0.35 ? '#BAE6FD' : '#E0F2FE',
        alpha: 0.9,
        life: 0,
        maxLife: randRange(0.28, 0.52),
        gravity: 210,
      });
    }
  }

  private spawnSandBurst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = randRange(-Math.PI, 0);
      const spd = randRange(35, 110);
      this.particles.push({
        x: x + randRange(-8, 8),
        y: y + randRange(-5, 5),
        vx: Math.cos(a) * spd + randRange(-25, 25),
        vy: Math.sin(a) * spd - randRange(15, 45),
        size: randRange(2, 4.5),
        color,
        alpha: 0.95,
        life: 0,
        maxLife: randRange(0.35, 0.7),
        gravity: 230,
      });
    }
  }

  private spawnNote(x: number, y: number, text: string, color: string) {
    this.notes.push({
      id: uid('nt'),
      x: clamp(x, 150, WORLD_W - 150),
      y: clamp(y, 85, WORLD_H - 60),
      text,
      color,
      life: 0,
      maxLife: 2.4,
    });
  }

  private triggerShake(duration: number, intensity: number) {
    this.shakeTime = duration;
    this.shakeIntensity = intensity;
  }

  private computeHappinessAvg(): number {
    if (this.crabs.length === 0) return 0;
    return Math.round(this.crabs.reduce((sum, c) => sum + c.happiness, 0) / this.crabs.length);
  }

  private computeEcoHealth(): number {
    if (this.crabs.length === 0) return 0;
    const avgCrabHealth = this.crabs.reduce((sum, c) => sum + c.health, 0) / this.crabs.length;
    const avgHappy = this.computeHappinessAvg();
    let avgOx = 0;
    let avgMoist = 0;
    for (let i = 0; i < this.oxygen.length; i++) {
      avgOx += this.oxygen[i];
      avgMoist += this.moisture[i];
    }
    avgOx /= this.oxygen.length;
    avgMoist /= this.moisture.length;
    const speciesDiversity = Math.min(1, new Set(this.crabs.map((c) => c.species)).size / 4);
    return Math.round(
      clamp(
        avgCrabHealth * 0.4 + avgHappy * 0.14 + avgOx * 100 * 0.18 + avgMoist * 100 * 0.12 + speciesDiversity * 16,
        0,
        100
      )
    );
  }

  private getTidePhase(): TidePhase {
    if (this.timeOfDay < 0.25) return 'MAREA_BAJA';
    if (this.timeOfDay < 0.55) return 'SOL_ALTO';
    if (this.timeOfDay < 0.78) return 'MAREA_CRECIENTE';
    return 'MAREA_ALTA';
  }

  private buildSelectedInspect(): SelectedInspect | null {
    if (!this.selectedId || !this.selectedType) return null;

    if (this.selectedType === 'CRAB') {
      const c = this.crabs.find((cr) => cr.id === this.selectedId);
      if (!c) return null;
      const guide = SPECIES_GUIDE[c.species];
      const behaviorText: Record<Crab['behavior'], string> = {
        FORAGING: 'Forrajeando detritus y algas',
        WAVING: 'Agitando pinza (cortejo y territorio)',
        COURTING: (() => {
          const p = c.courtshipPartnerId ? this.crabs.find((cr) => cr.id === c.courtshipPartnerId) : null;
          return p
            ? `Danza de cortejo con ${p.name} (${Math.round(c.courtshipProgress * 100)}%)`
            : 'Realizando danza de cortejo';
        })(),
        SCUTTLING_HIDE: 'Huyendo hacia madriguera',
        CLIMBING_ROOTS: this.isTerrariumMode()
          ? 'Aferrado a raíces de mangle sobre la poza'
          : 'Aferrado a raíces de mangle sobre la marea',
        DIGGING: 'Excavando nueva madriguera',
        BURROWED_REST: this.isTerrariumMode() ? 'Refugiado bajo el sustrato' : 'Refugiado bajo la arena',
        BURROWED_MOLTING: 'En ecdisis (muda bajo tierra)',
        EMERGING: 'Saliendo de su madriguera',
        NAPPING: 'Durmiendo una siesta al aire libre',
        SPARRING: 'Peleando por territorio (clic para separar)',
        CARRIED: 'En tu mano · suelta para dejarlo',
      };
      const persona = PERSONALITY_INFO[c.personality];
      const bondTier = getBondTier(c.bond);
      const daysHere = Math.max(0, this.day - c.bornDay);
      const biography = [
        c.parents ? `Nació en el santuario el día ${c.bornDay}, hijo de ${c.parents}.` : `Llegó al santuario el día ${c.bornDay} (${daysHere} días contigo).`,
        `Ha comido ${c.stats.foodsEaten} veces, recibido ${c.stats.timesPetted} cuidados y caminado ${Math.round(c.stats.distance / 40)} m.`,
        c.stats.escapes > 0 ? `Escapó ${c.stats.escapes} vez${c.stats.escapes > 1 ? 'es' : ''} de aves depredadoras.` : '',
        c.species === 'HERMIT' ? (c.shellFit < 0.75 ? 'Su concha le aprieta: recoge una caracola para él.' : 'Su concha le queda cómoda.') : '',
        c.species === 'DECORATOR' ? `Camuflaje vivo: ${c.decorLoad}/5 fragmentos (menos visible para aves).` : '',
      ].filter(Boolean);

      const evoTitle =
        c.evolutionBranch !== 'NONE' && c.evolutionTier > 0
          ? EVOLUTION_TREE[c.evolutionBranch].nodes[c.evolutionTier - 1].title
          : undefined;

      const growthVal =
        nextStage(c.stage) || c.evolutionTier < 3
          ? `${Math.round(Math.min(100, c.growthProgress * 100))}%`
          : 'Máximo';

      return {
        type: 'CRAB',
        id: c.id,
        title: `${c.name} · ${guide.commonName}`,
        subtitle: `${STAGE_LABELS[c.stage]} · ${c.sex === 'M' ? 'Macho' : 'Hembra'}`,
        evolutionLabel: evoTitle,
        details: [
          { label: 'Ánimo', value: `${Math.round(c.happiness)}%`, ratio: c.happiness / 100, tone: c.happiness >= 65 ? 'good' : c.happiness < 35 ? 'warn' : 'normal' },
          { label: 'Apetito', value: `${Math.round(c.hunger)}%`, ratio: c.hunger / 100, tone: c.hunger < 25 ? 'warn' : 'normal' },
          { label: 'Humedad', value: `${Math.round(c.hydration)}%`, ratio: c.hydration / 100, tone: c.hydration < 25 ? 'warn' : 'normal' },
        ],
        note:
          c.softShellTimer > 0
            ? 'Caparazón recién mudado aún blando'
            : `${behaviorText[c.behavior]} · Calcio ${Math.round(c.calcium)}% · Crecimiento ${growthVal}`,
        canCare: c.behavior !== 'CARRIED',
        crab: {
          name: c.name,
          species: c.species,
          personality: c.personality,
          personalityLabel: persona.label,
          personalityDesc: persona.description,
          bond: Math.round(c.bond),
          bondLabel: bondTier.label,
          bondPerk: bondTier.perk,
          favoriteFood: c.favoriteFood,
          favoriteFoodLabel: FOOD_LABELS[c.favoriteFood].label,
          favoriteFoodCost: FOOD_LABELS[c.favoriteFood].cost,
          moodVoice: getCrabMoodVoice(c, this.isTerrariumMode()),
          evolutionBranch: c.evolutionBranch,
          evolutionTier: c.evolutionTier,
          customGlaze: c.customGlaze,
          customAccessory: c.customAccessory,
          customAura: c.customAura,
          isFavorite: c.isFavorite,
          biography,
          careCooldown: Math.ceil(c.careCooldown),
        },
      };
    }

    const b = this.burrows.find((br) => br.id === this.selectedId);
    if (!b) return null;
    const occupant = b.crabId ? this.crabs.find((c) => c.id === b.crabId) : null;
    let status = 'Madriguera vacía';
    let note = 'Mantiene el suelo oxigenado por bioturbación.';
    if (b.kind === 'TRAPPED' && occupant) {
      status = `Sellada por arena seca (${occupant.name})`;
      note = 'Usa Excavar [2] o el botón inferior para rescatar al cangrejo atrapado.';
    } else if (b.kind === 'MOLT' && occupant) {
      status = `Cámara de ecdisis (${occupant.name})`;
      note =
        occupant.moltProgress < 0.85
          ? `Muda al ${Math.round(occupant.moltProgress * 100)}%. No perturbar hasta que endurezca.`
          : 'Muda completada: excava para recoger la exuvia calcificada.';
    } else if (b.kind === 'REST' && occupant) {
      status = `Refugio ocupado (${occupant.name})`;
      note = this.isTerrariumMode()
        ? 'Descansando bajo el sustrato del terrario.'
        : 'Descansando de la marea, tormenta o calor.';
    } else if (b.hasExuvia) {
      status = 'Exuvia abandonada dentro';
      note = 'Excava para recolectar calcio y nácar del caparazón viejo.';
    }

    const style = BURROW_STYLE[b.species];
    const spName = SPECIES_GUIDE[b.species].commonName;

    return {
      type: 'BURROW',
      id: b.id,
      title: `Madriguera de ${spName}`,
      subtitle: `${status} · ${style.moundLabel}`,
      details: [
        { label: 'Humedad', value: `${Math.round(b.moisture * 100)}%`, ratio: b.moisture, tone: b.moisture < 0.25 ? 'warn' : 'good' },
        { label: 'Bolitas de arena', value: `${b.pellets}`, tone: 'normal' },
      ],
      note,
      canDig: true,
    };
  }

  private buildRoster(): CrabRosterEntry[] {
    const entries: CrabRosterEntry[] = this.crabs.map((c) => {
      const needs: CrabRosterEntry['needs'] = [];
      const burrow = c.burrowId ? this.burrows.find((b) => b.id === c.burrowId) : null;
      if (burrow?.kind === 'TRAPPED') needs.push('ATRAPADO');
      if (c.behavior === 'BURROWED_MOLTING') needs.push('MUDA');
      if (c.hunger < 30) needs.push('HAMBRE');
      if (c.hydration < 30) needs.push('SED');
      if (c.health < 45) needs.push('SALUD');
      if (c.species === 'HERMIT' && c.shellFit < 0.75) needs.push('CONCHA');
      if (this.moldPatches.some((m) => dist(c.x, c.y, m.x, m.y) < m.radius + 14)) needs.push('HONGO');
      return {
        id: c.id,
        name: c.name,
        species: c.species,
        stage: c.stage,
        sex: c.sex,
        personality: c.personality,
        bond: Math.round(c.bond),
        health: Math.round(c.health),
        happiness: Math.round(c.happiness),
        needs,
        burrowed: this.isBurrowedBehavior(c),
        isFavorite: c.isFavorite,
        hasCustomLook: !!(c.customGlaze || c.customAccessory !== 'NONE' || c.customAura !== 'NONE'),
        customGlaze: c.customGlaze,
        customAccessory: c.customAccessory,
        customAura: c.customAura,
        evolutionBranch: c.evolutionBranch,
        evolutionTier: c.evolutionTier,
        moltCount: c.moltCount,
      };
    });
    const urgency = (e: CrabRosterEntry) =>
      e.needs.filter((n) => n !== 'MUDA').length * 10 + (100 - e.health) * 0.1;
    entries.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || urgency(b) - urgency(a) || b.bond - a.bond);
    return entries;
  }

  private buildEvolutionStats(): EvolutionStats {
    const branchCounts: EvolutionStats['branchCounts'] = {
      ARMORED: { tier1: 0, tier2: 0, tier3: 0 },
      AMPHIBIOUS: { tier1: 0, tier2: 0, tier3: 0 },
      AGILE: { tier1: 0, tier2: 0, tier3: 0 },
    };
    let eligibleForBoost = 0;

    for (const c of this.crabs) {
      if (c.evolutionTier < 3) eligibleForBoost++;
      if (c.evolutionBranch !== 'NONE' && c.evolutionTier > 0) {
        if (c.evolutionTier === 1) branchCounts[c.evolutionBranch].tier1++;
        else if (c.evolutionTier === 2) branchCounts[c.evolutionBranch].tier2++;
        else branchCounts[c.evolutionBranch].tier3++;
      }
    }

    return {
      focus: this.evolutionFocus,
      unlockedNodes: Array.from(this.unlockedEvolutionNodes),
      branchCounts,
      eligibleForBoost,
      synergyBonusPct: getColonySynergyPct(this.unlockedEvolutionNodes.size),
    };
  }

  private buildSnapshot(): HudSnapshot {
    let avgOx = 0;
    for (let i = 0; i < this.oxygen.length; i++) avgOx += this.oxygen[i];
    avgOx = Math.round((avgOx / this.oxygen.length) * 100);

    const burrowedCount = this.crabs.filter(
      (c) => c.behavior === 'BURROWED_REST' || c.behavior === 'BURROWED_MOLTING'
    ).length;

    const unlockedSpecies = Array.from(new Set(this.crabs.map((c) => c.species)));

    let predatorAlertText: string | null = null;
    if (this.predator.active) {
      const birdName = this.predator.species === 'GULL' ? 'Gaviota de estero' : 'Garza blanca';
      if (this.predator.state === 'DIVING') {
        const target = this.predator.targetCrabId
          ? this.crabs.find((c) => c.id === this.predator.targetCrabId)
          : null;
        predatorAlertText = target
          ? `¡${birdName} en picada sobre ${target.name}! Haz clic en el ave para ahuyentarla`
          : `¡${birdName} atacando en el estuario!`;
      } else if (this.predator.state === 'CIRCLING') {
        const target = this.predator.targetCrabId
          ? this.crabs.find((c) => c.id === this.predator.targetCrabId)
          : null;
        predatorAlertText = target
          ? `${birdName} acechando a ${target.name} (expuesto) · Haz clic en el ave o planta mangles`
          : `${birdName} acechando cangrejos expuestos`;
      } else if (this.predator.state === 'CRUISING') {
        predatorAlertText = `${birdName} patrullando · Los cangrejos fuera de la sombra están en riesgo`;
      }
    }

    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const otherCrabs = this.inactiveZones[otherMode]?.crabs ?? [];
    const terrariumCrabsCount = this.activeHabitat === 'TERRARIUM' ? this.crabs.length : otherCrabs.length;
    const beachCrabsCount = this.activeHabitat === 'BEACH' ? this.crabs.length : otherCrabs.length;

    return {
      day: this.day,
      season: this.getSeason(),
      seasonDay: this.getSeasonDay(),
      tidePhase: this.getTidePhase(),
      tideLevel: this.tideLevel,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      weatherTimer: Math.max(0, Math.ceil(this.weatherTimer)),
      mapLevel: this.mapLevel,
      habitatTier: this.habitatTier,
      activeHabitat: this.activeHabitat,
      prestigeCycles: this.prestigeCycles,
      canAdvanceHabitat: this.mapLevel >= 4 && this.nacar >= this.getHabitatAdvanceCost(),
      habitatAdvanceCost: this.getHabitatAdvanceCost(),
      nacarMultiplier: this.getNacarMultiplier(),
      difficultyMultiplier: this.getDifficultyMultiplier(),
      discoveredSpecies: Array.from(this.discoveredSpecies),
      pendingUnlockSpecies: this.pendingUnlockSpecies,
      pearls: this.pearls,
      nacarPerMin: Math.round(this.computePassiveCycleNacar() * (60 / PASSIVE_CYCLE_SEC)),
      frenzyTimer: Math.ceil(this.frenzyTimer),
      frenzyCooldown: Math.ceil(this.frenzyCooldown),
      moltBoostTimer: Math.ceil(this.moltBoostTimer),
      moltBoostCooldown: Math.ceil(this.moltBoostCooldown),
      hasAutoCollector: this.hasAutoCollector,
      roster: this.buildRoster(),
      quests: this.quests.map((q) => ({ ...q })),
      dailyMissions: buildDailyMissionsSnapshot(this.dailyMissionsState),
      counters: { ...this.counters },
      moldCount: this.moldPatches.length,
      rottenCount: this.foodItems.filter((f) => f.age > this.getRotAge()).length,
      timeScale: this.timeScale,
      maxPopulation: this.getMaxPopulation(),
      carryingName: this.carriedCrabId ? this.crabs.find((c) => c.id === this.carriedCrabId)?.name ?? null : null,
      crabCount: this.crabs.length,
      terrariumCount: terrariumCrabsCount,
      terrariumMaxPopulation: this.getMaxPopulationFor('TERRARIUM'),
      beachCount: beachCrabsCount,
      beachMaxPopulation: this.getMaxPopulationFor('BEACH'),
      burrowedCount,
      speciesPresent: unlockedSpecies.length,
      unlockedSpecies,
      ecosystemHealth: this.computeEcoHealth(),
      happinessAvg: this.computeHappinessAvg(),
      soilOxygen: avgOx,
      decorCount: this.decorItems.length,
      shadeCoverage: this.computeShadeCoverage(),
      nacar: this.nacar,
      shovelLevel: this.shovelLevel,
      hasSprinkler: this.hasSprinkler,
      calciumRocks: this.calciumRocks.length,
      excavationsDone: this.excavationsDone,
      moltsCompleted: this.moltsCompleted,
      rescuedCount: this.rescuedCount,
      predatorWarning: this.predator.active && this.predator.state !== 'LEAVING',
      predatorAlertText,
      evolutionStats: this.buildEvolutionStats(),
      selectedInspect: this.buildSelectedInspect(),
      crabLog: this.crabLog,
      victoryReached: this.victoryReached,
      freeMode: this.freeMode,
      gameOverReason: this.gameOverReason,
      achievements: buildAchievementsSnapshot(
        this.achievementStats,
        this.unlockedAchievements,
        this.recentAchievementUnlock
      ),
      inventory: this.buildInventorySnapshot(),
      expedition: {
        ...this.expeditionState,
        remainingSec: Math.ceil(this.expeditionState.remainingSec),
        candidates: this.expeditionState.candidates.map((c) => ({ ...c })),
      },
      specialEvents: [...this.specialEvents],
    };
  }

  private mapCrabToEntry(crab: Crab): StoredCrabEntry {
    return {
      id: crab.id,
      name: crab.name,
      species: crab.species,
      sex: crab.sex,
      stage: crab.stage,
      personality: crab.personality,
      bond: Math.round(crab.bond),
      health: Math.round(crab.health),
      isFavorite: crab.isFavorite,
      evolutionBranch: crab.evolutionBranch,
      evolutionTier: crab.evolutionTier,
      customGlaze: crab.customGlaze,
      customAccessory: crab.customAccessory,
      customAura: crab.customAura,
      storedAtDay: crab.bornDay,
    };
  }

  private buildInventorySnapshot(): InventorySnapshot {
    const totalCosmeticsPool =
      (CRAB_GLAZES.length - 1) +
      (CRAB_ACCESSORIES.length - 1) +
      (CRAB_AURAS.length - 1);
    const totalUnlockedCosmetics =
      Math.max(0, this.unlockedGlazes.size - 1) +
      Math.max(0, this.unlockedAccessories.size - 1) +
      Math.max(0, this.unlockedAuras.size - 1);

    const otherMode: HabitatMode = this.activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
    const otherCrabs = this.inactiveZones[otherMode]?.crabs ?? [];
    const terrariumList = this.activeHabitat === 'TERRARIUM' ? this.crabs : otherCrabs;
    const beachList = this.activeHabitat === 'BEACH' ? this.crabs : otherCrabs;

    return {
      chestsAvailable: this.chestsAvailable,
      chestPearlsCost: 5,
      chestNacarCost: 55,
      unlockedGlazes: Array.from(this.unlockedGlazes),
      unlockedAccessories: Array.from(this.unlockedAccessories),
      unlockedAuras: Array.from(this.unlockedAuras),
      unlockedTerrariums: TERRARIUM_STYLE_LIST.map((t) => t.id),
      activeTerrariumStyle: this.activeTerrariumStyle,
      storedCrabs: [],
      terrariumCrabs: terrariumList.map((c) => this.mapCrabToEntry(c)),
      beachCrabs: beachList.map((c) => this.mapCrabToEntry(c)),
      pendingChestReward: this.pendingChestReward,
      totalUnlockedCosmetics,
      totalCosmeticsPool,
    };
  }

  private emitHud() {
    this.onHudUpdate(this.buildSnapshot());
  }

  // ==================== RENDERING ====================
  private render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const terrarium = this.isTerrariumMode();
    ctx.fillStyle = terrarium ? '#19120E' : '#0F2D33';
    ctx.fillRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }

    ctx.translate(this.viewOffsetX + sx, this.viewOffsetY + sy);
    ctx.scale(this.viewScale, this.viewScale);

    const b = this.getCurrentBounds();
    if (terrarium) {
      this.renderTerrariumRoomBackdrop(ctx, b);
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
      ctx.clip();
    }

    ctx.drawImage(this.terrainCanvas, 0, 0);
    this.renderTerrainOverlays(ctx);
    this.renderFootprints(ctx);
    this.renderTideWater(ctx);
    this.renderWaterRipples(ctx);
    this.renderMarineLife(ctx);
    this.renderRewardBottles(ctx);
    this.renderCalciumRocks(ctx);
    this.renderDecorItems(ctx);
    this.renderHiddenClues(ctx);
    this.renderMold(ctx);
    this.renderPellets(ctx);
    this.renderBurrows(ctx);
    this.renderShadeZones(ctx);
    this.renderFood(ctx);
    this.renderTideFinds(ctx);
    this.renderCourtshipFloor(ctx);
    this.renderSandTapRipples(ctx);

    const sortedCrabs = [...this.crabs].sort((a, b) => a.y - b.y);
    for (const c of sortedCrabs) {
      if (c.behavior !== 'BURROWED_REST' && c.behavior !== 'BURROWED_MOLTING' && c.behavior !== 'CARRIED') {
        this.renderCrab(ctx, c);
      }
    }

    this.renderMangroves(ctx);

    const carried = this.carriedCrabId ? this.crabs.find((c) => c.id === this.carriedCrabId) : null;
    if (carried) this.renderCrab(ctx, carried);

    if (this.locatePing) {
      const lp = this.locatePing;
      const ping = computeLocatePingVisual(lp.life, lp.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(253, 230, 138, ${ping.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, ping.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.predator.active) {
      this.renderPredator(ctx);
    }

    this.renderParticles(ctx);
    this.renderWeatherOverlay(ctx);

    if (terrarium) {
      this.renderAtmosphere(ctx);
      ctx.restore();
      this.renderTerrariumEnclosure(ctx, b);
    } else {
      this.renderLockedMistBorder(ctx);
      this.renderAtmosphere(ctx);
    }

    this.renderNotes(ctx);

    if (this.pointerInside && !this.paused) {
      this.renderToolCursor(ctx);
    }

    ctx.restore();
  }

  private renderTerrainOverlays(ctx: CanvasRenderingContext2D) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const idx = r * GRID_COLS + c;
        const x = c * CELL_W;
        const y = r * CELL_H;
        const moist = this.moisture[idx];
        const bio = this.biofilm[idx];
        const crater = this.craters[idx];

        if (moist > 0.48) {
          ctx.fillStyle = `rgba(42, 34, 24, ${(moist - 0.45) * 0.34})`;
          ctx.fillRect(x, y, CELL_W + 0.6, CELL_H + 0.6);
        } else if (moist < 0.24) {
          ctx.fillStyle = `rgba(240, 224, 194, ${(0.28 - moist) * 0.45})`;
          ctx.fillRect(x, y, CELL_W + 0.6, CELL_H + 0.6);
        }

        if (bio > 0.36 && this.elevation[idx] > 0.25) {
          ctx.fillStyle = `rgba(88, 128, 72, ${(bio - 0.36) * 0.24})`;
          ctx.beginPath();
          ctx.ellipse(x + CELL_W * 0.5, y + CELL_H * 0.5, CELL_W * 0.45, CELL_H * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (crater > 0.05) {
          ctx.fillStyle = `rgba(48, 36, 24, ${crater * 0.35})`;
          ctx.beginPath();
          ctx.ellipse(x + CELL_W * 0.5, y + CELL_H * 0.5, 16, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(222, 198, 160, ${crater * 0.4})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  private renderTideWater(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.0014;
    const blend = this.getSeasonBlend();
    const sCurr = SEASON_INFO[blend.current];
    const sNext = SEASON_INFO[blend.next];

    if (this.isTerrariumMode()) {
      const pool = this.getTerrariumPool();
      ctx.save();

      // Stone/pebble rim around the terrarium water dish
      ctx.fillStyle = '#57534E';
      ctx.beginPath();
      ctx.ellipse(pool.cx, pool.cy, pool.rx + 10, pool.ry + 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#36322E';
      ctx.lineWidth = 2;
      ctx.stroke();

      const stoneCount = 24;
      for (let i = 0; i < stoneCount; i++) {
        const ang = (i / stoneCount) * Math.PI * 2;
        const sx = pool.cx + Math.cos(ang) * (pool.rx + 5);
        const sy = pool.cy + Math.sin(ang) * (pool.ry + 4);
        ctx.fillStyle = i % 3 === 0 ? '#78716C' : i % 3 === 1 ? '#A8A29E' : '#57534E';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8 + (i % 3) * 2, 5.5 + (i % 2) * 1.5, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Clear terrarium pond water fill
      const waterGrad = ctx.createRadialGradient(
        pool.cx - pool.rx * 0.25,
        pool.cy - pool.ry * 0.25,
        8,
        pool.cx,
        pool.cy,
        pool.rx
      );
      waterGrad.addColorStop(0, lerpRgbaStr(sCurr.waterStops[0], sNext.waterStops[0], blend.t));
      waterGrad.addColorStop(0.65, lerpRgbaStr(sCurr.waterStops[1], sNext.waterStops[1], blend.t));
      waterGrad.addColorStop(1, lerpRgbaStr(sCurr.waterStops[2], sNext.waterStops[2], blend.t));
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(pool.cx, pool.cy, pool.rx, pool.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gentle caustic shimmer inside the water dish
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(
        pool.cx + Math.sin(t) * 4,
        pool.cy + Math.cos(t * 0.9) * 2.5,
        pool.rx * 0.72,
        pool.ry * 0.68,
        0,
        0.2,
        Math.PI * 1.35
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(pool.cx, pool.cy, pool.rx - 1, pool.ry - 1, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
      return;
    }

    const advance = this.tideLevel * 225;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(WORLD_W, WORLD_H);
    ctx.lineTo(WORLD_W * 0.36 - advance * 0.75, WORLD_H);

    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const wx = WORLD_W * (0.36 + f * 0.64) - advance * 0.72;
      const wy = WORLD_H * (1.0 - f * 0.72) - advance * 0.52 + Math.sin(t + f * 7) * 9;
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(WORLD_W, WORLD_H * 0.14 - advance * 0.3);
    ctx.closePath();

    const waterGrad = ctx.createLinearGradient(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W, WORLD_H);
    waterGrad.addColorStop(0, lerpRgbaStr(sCurr.waterStops[0], sNext.waterStops[0], blend.t));
    waterGrad.addColorStop(0.45, lerpRgbaStr(sCurr.waterStops[1], sNext.waterStops[1], blend.t));
    waterGrad.addColorStop(1, lerpRgbaStr(sCurr.waterStops[2], sNext.waterStops[2], blend.t));
    ctx.fillStyle = waterGrad;
    ctx.fill();

    ctx.strokeStyle = blend.current === 'INVIERNO' ? 'rgba(226, 240, 252, 0.58)' : 'rgba(245, 250, 252, 0.58)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const wx = WORLD_W * (0.36 + f * 0.64) - advance * 0.72;
      const wy = WORLD_H * (1.0 - f * 0.72) - advance * 0.52 + Math.sin(t + f * 7) * 9;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderCalciumRocks(ctx: CanvasRenderingContext2D) {
    for (const rk of this.calciumRocks) {
      ctx.save();
      ctx.translate(rk.x, rk.y);
      if (rk.pulseTimer && rk.pulseTimer > 0) {
        const sc = 1 + Math.sin(rk.pulseTimer * 16) * 0.08;
        ctx.scale(sc, sc);
        ctx.strokeStyle = `rgba(254, 240, 138, ${Math.min(1, rk.pulseTimer * 1.4)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, rk.radius + 8, (rk.radius + 8) * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20, 18, 15, 0.22)';
      ctx.beginPath();
      ctx.ellipse(2, 6, rk.radius + 3, rk.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#EAE4D7';
      ctx.beginPath();
      ctx.ellipse(0, 0, rk.radius, rk.radius * 0.72, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9C9483';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#CBBFA9';
      ctx.beginPath();
      ctx.arc(-6, -3, 5, 0, Math.PI * 2);
      ctx.arc(6, 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderWaterRipples(ctx: CanvasRenderingContext2D) {
    if (this.waterRipples.length === 0) return;
    ctx.save();
    for (const r of this.waterRipples) {
      const t = clamp(r.life / Math.max(0.01, r.maxLife), 0, 1);
      const a = r.alpha * (1 - t);
      const rad = Math.max(0.5, r.radius);
      ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0, a)})`;
      ctx.lineWidth = 1.6 - t * 0.8;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderMarineLife(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const f of this.marineFish) {
      if (this.getWaterDepth(f.x, f.y) <= 0.06) continue;
      const ang = Math.atan2(f.vy, f.vx);
      const wiggle = Math.sin(f.phase) * 0.35;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-f.size * 0.75, 0);
      ctx.lineTo(-f.size * 1.45, -f.size * 0.45 + wiggle * 3);
      ctx.lineTo(-f.size * 1.45, f.size * 0.45 + wiggle * 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private renderTideFinds(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.003;
    for (const tf of this.tideFinds) {
      if (!this.isWithinUnlockedBounds(tf.x, tf.y)) continue;
      const bob = Math.sin(t + tf.bobOffset) * 2.2;
      const glint = 0.45 + Math.sin(t * 2 + tf.bobOffset) * 0.35;
      ctx.save();
      ctx.translate(tf.x, tf.y + bob);

      // Subtle interactive glint halo
      ctx.strokeStyle = `rgba(253, 230, 138, ${glint * 0.65})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 14, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (tf.kind === 'CONCH') {
        ctx.fillStyle = '#F5E6C8';
        ctx.strokeStyle = '#9A7B56';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(-2, 0, 9, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5, -3);
        ctx.lineTo(12, 0);
        ctx.lineTo(5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (tf.kind === 'STARFISH') {
        ctx.fillStyle = '#FB7185';
        ctx.strokeStyle = '#9F1239';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 10 : 4.2;
          const a = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.82;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (tf.kind === 'DRIFTWOOD') {
        ctx.rotate(-0.22);
        ctx.fillStyle = '#8C6A4A';
        ctx.strokeStyle = '#4A3422';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-12, -3.5, 24, 7, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.arc(6, -3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // PEARL_OYSTER
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 1, 10, 7, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDF2F8';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderSandTapRipples(ctx: CanvasRenderingContext2D) {
    if (this.sandTapRipples.length === 0) return;
    ctx.save();
    for (const sr of this.sandTapRipples) {
      const p = clamp(sr.life / Math.max(0.01, sr.maxLife), 0, 1);
      const r = Math.max(0.5, 6 + p * 28);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sr.x, sr.y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderDecorItems(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.0022;
    for (const d of this.decorItems) {
      ctx.save();
      ctx.translate(d.x, d.y);
      const pulseBounce = d.pulseTimer && d.pulseTimer > 0 ? Math.sin(d.pulseTimer * 18) * 0.12 : 0;
      if (pulseBounce !== 0) {
        ctx.scale(1 + pulseBounce, 1 - pulseBounce * 0.6);
      }
      const inWater = this.getWaterDepth(d.x, d.y) > 0;
      const sway =
        Math.sin(t + d.swayOffset) * (inWater ? 4.2 : 1.6) +
        (d.pulseTimer && d.pulseTimer > 0 ? Math.sin(d.pulseTimer * 28) * 5 : 0);

      ctx.fillStyle = inWater ? 'rgba(10, 42, 48, 0.34)' : 'rgba(20, 16, 12, 0.22)';
      ctx.beginPath();
      ctx.ellipse(2, 7, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (d.kind === 'CORAL') {
        const pal =
          d.variant === 0
            ? { main: '#E06D53', hi: '#F4A261', stroke: '#9B3D2C' }
            : d.variant === 1
            ? { main: '#D977A8', hi: '#F9A8D4', stroke: '#83335A' }
            : { main: '#F59E0B', hi: '#FDE68A', stroke: '#92400E' };

        ctx.lineCap = 'round';
        ctx.strokeStyle = pal.stroke;
        ctx.lineWidth = 5;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(b * 3, 5);
          ctx.quadraticCurveTo(b * 9 + sway * 0.5, -8, b * 14 + sway, -18 + Math.abs(b) * 3);
          ctx.stroke();
        }
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = 3.6;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(b * 3, 5);
          ctx.quadraticCurveTo(b * 9 + sway * 0.5, -8, b * 14 + sway, -18 + Math.abs(b) * 3);
          ctx.stroke();

          ctx.fillStyle = pal.hi;
          ctx.beginPath();
          ctx.arc(b * 14 + sway, -18 + Math.abs(b) * 3, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (d.kind === 'DECOR_ROCK') {
        ctx.fillStyle = '#6B7280';
        ctx.beginPath();
        ctx.ellipse(-4, 2, 16, 11, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#9CA3AF';
        ctx.beginPath();
        ctx.ellipse(6, -1, 10, 7.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#4D7C5D';
        ctx.beginPath();
        ctx.ellipse(-7, -3, 6.5, 3.5, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F3F4F6';
        ctx.beginPath();
        ctx.arc(3, 1, 1.8, 0, Math.PI * 2);
        ctx.arc(8, -2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const blades = [-10, -4, 2, 8];
        ctx.lineCap = 'round';
        for (let i = 0; i < blades.length; i++) {
          const bx = blades[i];
          const h = 18 + (i % 2) * 7;
          ctx.strokeStyle = i % 2 === 0 ? '#2D8A68' : '#52B788';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(bx, 6);
          ctx.quadraticCurveTo(bx + sway * 0.6, -h * 0.45, bx + sway * 1.25 + (i - 1.5) * 2.5, -h);
          ctx.stroke();
        }
      }

      if (inWater) {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 5, 19 + Math.sin(t + d.swayOffset) * 2, 9.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private renderHiddenClues(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.003;
    for (const h of this.hiddenSpots) {
      if (h.revealed || !this.isWithinUnlockedBounds(h.x, h.y) || this.isSubmerged(h.x, h.y)) continue;
      ctx.save();
      if (h.clueType === 'GLINT') {
        const pulse = 0.45 + 0.45 * Math.sin(t * 1.6 + h.x);
        ctx.fillStyle = `rgba(255, 248, 220, ${pulse})`;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, 4.5, 2.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.clueType === 'BUBBLES') {
        const r = 3 + ((t * 4 + h.y) % 5);
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(62, 47, 32, 0.34)';
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, 7, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderFootprints(ctx: CanvasRenderingContext2D) {
    if (this.footprints.length === 0) return;
    ctx.save();
    ctx.fillStyle = 'rgb(48, 34, 22)';
    for (const f of this.footprints) {
      ctx.globalAlpha = 0.3 * (1 - f.life / f.maxLife);
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.size * 1.4, f.size * 0.8, f.angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderMold(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.001;
    for (const m of this.moldPatches) {
      ctx.save();
      ctx.translate(m.x, m.y);
      const pulse = 1 + Math.sin(t * 1.5 + m.x) * 0.04;
      ctx.scale(pulse, pulse);
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, m.radius);
      grad.addColorStop(0, 'rgba(236, 252, 203, 0.85)');
      grad.addColorStop(0.55, 'rgba(190, 214, 150, 0.55)');
      grad.addColorStop(1, 'rgba(120, 140, 90, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.radius, m.radius * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fuzzy hyphae tufts
      ctx.fillStyle = 'rgba(248, 250, 240, 0.75)';
      const tufts = 4 + Math.floor(m.radius / 5);
      for (let i = 0; i < tufts; i++) {
        const a = i * 2.39 + m.x * 0.01;
        const r = (i / tufts) * m.radius * 0.7;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.7, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderRewardBottles(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.003;
    for (const bt of this.rewardBottles) {
      const bob = Math.sin(t + bt.bobOffset) * 2.5;
      const fade = bt.age > 38 ? Math.max(0.2, (45 - bt.age) / 7) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(bt.x, bt.y + bob);
      ctx.strokeStyle = `rgba(253, 230, 138, ${0.4 + Math.sin(t * 2 + bt.bobOffset) * 0.3})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 17, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (bt.kind === 'PEARL_CHEST') {
        ctx.fillStyle = '#92400E';
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-9, -5, 18, 11, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.roundRect(-9, -9, 18, 5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(-1.5, -6, 3, 4);
        ctx.fillStyle = '#FDF2F8';
        ctx.beginPath();
        ctx.arc(5, -9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(0.5);
        ctx.fillStyle = 'rgba(134, 239, 172, 0.75)';
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-5, -6, 10, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#A16207';
        ctx.fillRect(-2.5, -10, 5, 4);
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(-1.5, 0, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderPellets(ctx: CanvasRenderingContext2D) {
    for (const p of this.pellets) {
      if (p.r <= 0) continue;
      ctx.fillStyle = p.tone > 0.5 ? `rgba(224, 204, 168, ${p.alpha})` : `rgba(176, 152, 118, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.2, p.r), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderBurrows(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.003;
    for (const b of this.burrows) {
      ctx.save();
      const selected = this.selectedType === 'BURROW' && this.selectedId === b.id;
      const style = BURROW_STYLE[b.species];

      // Species-distinct excavated sand/mud mound base & shape
      if (b.species === 'GHOST') {
        // Asymmetric sand fan pushed out to the right/front like Ocypode dunes
        ctx.fillStyle = style.moundFill;
        ctx.beginPath();
        ctx.moveTo(b.x - b.radius * 0.7, b.y);
        ctx.quadraticCurveTo(b.x + b.radius * 0.4, b.y - b.radius * 0.9, b.x + b.radius * 1.9, b.y - b.radius * 0.2);
        ctx.quadraticCurveTo(b.x + b.radius * 1.5, b.y + b.radius * 0.95, b.x - b.radius * 0.5, b.y + b.radius * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = style.moundStroke;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else if (b.species === 'HERMIT') {
        // Crescent shell-flecked sand berm behind entrance
        ctx.fillStyle = style.moundFill;
        ctx.beginPath();
        ctx.ellipse(b.x - 2, b.y - 4, b.radius * 1.28, b.radius * 0.85, -0.2, Math.PI * 0.85, Math.PI * 2.15);
        ctx.fill();
        ctx.fillStyle = '#F7F1E5';
        ctx.beginPath();
        ctx.arc(b.x - b.radius * 0.65, b.y - b.radius * 0.55, 2.3, 0, Math.PI * 2);
        ctx.arc(b.x + b.radius * 0.45, b.y - b.radius * 0.65, 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.species === 'MANGROVE_TREE') {
        // Irregular organic humus mound with olive leaf flecks
        ctx.fillStyle = style.moundFill;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.radius * 1.25, b.radius * 0.88, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7C9B4B';
        ctx.beginPath();
        ctx.ellipse(b.x - 7, b.y - 5, 4.5, 2, 0.7, 0, Math.PI * 2);
        ctx.ellipse(b.x + 8, b.y + 4, 4, 1.8, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.species === 'BLUE_ESTUARY') {
        // Broad slate-blue wet clay volcano cone
        ctx.fillStyle = style.chimneyFill;
        ctx.beginPath();
        ctx.moveTo(b.x - b.radius * 1.35, b.y + b.radius * 0.45);
        ctx.lineTo(b.x - b.radius * 0.82, b.y - b.chimneyHeight * 0.65);
        ctx.lineTo(b.x + b.radius * 0.82, b.y - b.chimneyHeight * 0.65);
        ctx.lineTo(b.x + b.radius * 1.35, b.y + b.radius * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = style.moundStroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (b.species === 'LAND_RED' && b.chimneyHeight > 0) {
        // Stacked dark reddish-brown mud chimney
        ctx.fillStyle = style.chimneyFill;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 2, b.radius * 1.22, b.radius * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = style.moundFill;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y - b.chimneyHeight * 0.4, b.radius * 0.92, b.radius * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Fiddler crab neat golden sand collar
        ctx.fillStyle = style.moundFill;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 1, b.radius * 1.15, b.radius * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (b.sealProgress > 0.5) {
        const capY = b.chimneyHeight > 0 ? b.y - b.chimneyHeight * 0.35 : b.y;
        ctx.fillStyle = b.kind === 'TRAPPED' ? '#D6BC8E' : style.moundFill;
        ctx.beginPath();
        ctx.ellipse(b.x, capY, b.radius * 0.95, b.radius * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.kind === 'TRAPPED' ? '#78350F' : style.moundStroke;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (b.kind === 'TRAPPED') {
          const jitter = Math.sin(t * 7 + b.x) * 1.4;
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(b.x + jitter, capY, b.radius + 5, (b.radius + 5) * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (b.kind === 'MOLT') {
          const ringPulse = (Math.sin(t * 2 + b.y) + 1) * 0.5;
          ctx.strokeStyle = `rgba(253, 230, 138, ${0.35 + ringPulse * 0.35})`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.ellipse(b.x, capY, b.radius + 6, (b.radius + 6) * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (b.kind === 'REST') {
          const breath = Math.sin(t * 2.2 + b.x) * 2.5;
          ctx.strokeStyle = 'rgba(247, 241, 229, 0.25)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(b.x, capY, b.radius + 3 + breath, (b.radius + 3 + breath) * 0.7, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const holeY = b.chimneyHeight > 0 ? b.y - b.chimneyHeight * 0.35 : b.y;
        ctx.fillStyle = '#231A12';
        ctx.beginPath();
        ctx.ellipse(b.x, holeY, b.radius * 0.82, b.radius * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = style.moundStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (b.hasExuvia) {
          ctx.fillStyle = '#F5EDE0';
          ctx.beginPath();
          ctx.ellipse(b.x + b.radius * 0.75, holeY - 3, 7, 5, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Species-colored excavated pellets around the burrow
      for (let p = 0; p < Math.min(b.pellets, 8); p++) {
        const ang = (p / 8) * Math.PI * 2 + 0.4;
        const distMult = b.species === 'GHOST' ? 1.15 : 1.0;
        const px = b.x + Math.cos(ang) * (b.radius + 5) * distMult;
        const py = b.y + Math.sin(ang) * (b.radius * 0.72 + 4);
        ctx.fillStyle = style.pelletFill;
        ctx.beginPath();
        ctx.arc(px, py, b.species === 'BLUE_ESTUARY' ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (selected) {
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.radius + 9, (b.radius + 9) * 0.75, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderFood(ctx: CanvasRenderingContext2D) {
    const rotAge = this.getRotAge();
    const t = performance.now() * 0.004;
    for (const f of this.foodItems) {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.age > rotAge) {
        // Rotting leftovers: dark, with buzzing flies
        ctx.fillStyle = '#44403C';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#57534E';
        ctx.beginPath();
        ctx.arc(-3, -1, 2.5, 0, Math.PI * 2);
        ctx.arc(3, 1, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1C1917';
        for (let i = 0; i < 2; i++) {
          const a = t * (2 + i) + i * 3 + f.x;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 9, -6 + Math.sin(a * 1.7) * 4, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }
      if (f.byPlayer) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (f.kind === 'DETRITUS') {
        ctx.fillStyle = '#4D7C0F';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc((i - 1.5) * 3.5, Math.sin(i * 2) * 3, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (f.kind === 'MANGROVE_LEAF') {
        ctx.rotate(0.4);
        ctx.fillStyle = '#658C3B';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3F6212';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#F5F5F4';
        ctx.beginPath();
        ctx.moveTo(-6, 3);
        ctx.lineTo(0, -6);
        ctx.lineTo(7, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#D6D3D1';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderCourtshipFloor(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.004;
    for (const c of this.crabs) {
      if (c.behavior !== 'COURTING' || c.courtshipRole !== 'LEAD' || !c.courtshipPartnerId) continue;
      const partner = this.crabs.find((other) => other.id === c.courtshipPartnerId);
      if (!partner || partner.behavior !== 'COURTING') continue;

      const avgHappy = (c.happiness + partner.happiness) * 0.5;
      const avgHealth = (c.health + partner.health) * 0.5;
      const isComplex = avgHappy >= 76 && avgHealth >= 80;

      const ox = c.courtshipOriginX;
      const oy = c.courtshipOriginY;
      const pulse = (Math.sin(t * (isComplex ? 1.8 : 1.2)) + 1) * 0.5;
      const ringR = 30 + pulse * 10;

      ctx.save();
      // Pulsing sand-acoustics floor ring
      ctx.strokeStyle = isComplex
        ? `rgba(253, 164, 175, ${0.42 + pulse * 0.25})`
        : `rgba(253, 230, 138, ${0.35 + pulse * 0.22})`;
      ctx.lineWidth = isComplex ? 2.1 : 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(ox, oy + 4, ringR, ringR * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isComplex) {
        ctx.strokeStyle = `rgba(253, 230, 138, ${0.34 + (1 - pulse) * 0.2})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ox, oy + 4, ringR + 11, (ringR + 11) * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Delicate arc linking the two dancers
      ctx.strokeStyle = isComplex ? 'rgba(253, 164, 175, 0.5)' : 'rgba(253, 230, 138, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.quadraticCurveTo(ox, oy - 16 - pulse * 6, partner.x, partner.y);
      ctx.stroke();

      // Tiny stylized coral-rose courtship emblem floating above midpoint
      const hx = (c.x + partner.x) * 0.5;
      const hy = (c.y + partner.y) * 0.5 - 26 - Math.sin(t * 1.4) * 4;
      ctx.fillStyle = isComplex ? '#FDA4AF' : '#FDE68A';
      ctx.beginPath();
      ctx.arc(hx - 2.6, hy, 2.8, 0, Math.PI * 2);
      ctx.arc(hx + 2.6, hy, 2.8, 0, Math.PI * 2);
      ctx.moveTo(hx - 5.2, hy + 0.8);
      ctx.lineTo(hx, hy + 6.4);
      ctx.lineTo(hx + 5.2, hy + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private renderCrab(ctx: CanvasRenderingContext2D, c: Crab) {
    const arrival = computeArrivalVisualState(c.arrivalTimer, c.arrivalDuration, c.arrivalDelay);
    if (arrival.alpha <= 0.01) return;

    ctx.save();
    const isCourting = c.behavior === 'COURTING';
    const danceHop = isCourting ? -Math.abs(Math.sin(c.wavePhase * 0.85)) * 4.5 : 0;
    const danceTilt = isCourting ? Math.sin(c.wavePhase * 0.5) * 0.16 : 0;
    const bowScaleY =
      isCourting && c.courtshipProgress >= 0.72
        ? 1 - Math.abs(Math.sin(((c.courtshipProgress - 0.72) / 0.28) * Math.PI * 3)) * 0.18
        : 1;

    const subm = c.submersion ?? (c.waterDepth > 0 ? clamp(0.28 + c.waterDepth * 0.72, 0.28, 1) : 0);
    const pitch = c.waterPitch ?? 0;
    const bobOffset =
      subm > 0.02
        ? (Math.sin(performance.now() * 0.0052 + (c.swimPhase ?? c.legPhase) * 0.45) * (2.2 + subm * 2.8) + subm * 2.2)
        : 0;
    const napBreath = c.behavior === 'NAPPING' ? Math.sin(performance.now() * 0.003 + c.patternSeed * 9) * 0.03 : 0;
    const sc =
      stageScale(c.stage) *
      c.sizeVar *
      1.15 *
      (c.species === 'BLUE_ESTUARY'
        ? 1.15
        : c.species === 'GHOST'
        ? 0.94
        : c.species === 'COCONUT'
        ? 1.38
        : c.species === 'DECORATOR'
        ? 1.05
        : 1);
    const lift = c.z + arrival.hopHeight;

    // Ground-level decorations: selection ring, arrival ripple, courtship ring and contact shadow
    ctx.save();
    ctx.translate(c.x, c.y);
    const shadowShrink = 1 / (1 + lift * 0.03);
    ctx.fillStyle =
      subm > 0.05
        ? `rgba(10, 35, 42, ${(0.26 * (1 - subm * 0.45) * arrival.alpha).toFixed(3)})`
        : `rgba(20, 15, 10, ${(0.24 * shadowShrink * arrival.alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 7 * sc, 15 * sc * shadowShrink, 8 * sc * shadowShrink, 0, 0, Math.PI * 2);
    ctx.fill();
    if (arrival.active && arrival.ringAlpha > 0.02) {
      ctx.strokeStyle = getArrivalRingColor(c.arrivalSource);
      ctx.globalAlpha = arrival.ringAlpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4 * sc, arrival.ringRadius * sc, arrival.ringRadius * 0.62 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (this.selectedType === 'CRAB' && this.selectedId === c.id) {
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 3, 22 * sc, 15 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isCourting) {
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.68)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 3, 20 * sc, 12.5 * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Ground-level serene fantastical aura glow
    if (c.customAura !== 'NONE') {
      const auraInfo = CRAB_AURAS.find((a) => a.id === c.customAura);
      if (auraInfo?.hex) {
        const now = performance.now() * 0.0026;
        const pulse = 0.8 + Math.sin(now + c.patternSeed * 12) * 0.2;
        ctx.save();
        ctx.translate(c.x, c.y - lift * 0.5);
        const grad = ctx.createRadialGradient(0, 1, 4 * sc, 0, 1, 24 * sc);
        grad.addColorStop(0, `${auraInfo.hex}42`);
        grad.addColorStop(0.65, `${auraInfo.hex}18`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 2, 24 * sc, 16 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = auraInfo.sparkleHex ?? auraInfo.hex;
        ctx.globalAlpha = 0.65 * pulse * arrival.alpha;
        for (let k = 0; k < 2; k++) {
          const ang = now * 0.55 + k * Math.PI + c.patternSeed * 6;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 16.5 * sc, Math.sin(ang) * 9.5 * sc - 2, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.translate(c.x, c.y + bobOffset + danceHop - lift);
    ctx.save();
    ctx.rotate(c.heading + danceTilt + pitch * 0.35);
    const plungeCompression = 1 - Math.max(0, pitch) * 0.14;
    ctx.scale(
      sc * (1 + napBreath) * arrival.scale,
      sc * bowScaleY * plungeCompression * (1 - napBreath) * arrival.scale
    );
    const bodyAlpha = (c.behavior === 'NAPPING' ? 0.92 : 1) * arrival.alpha;
    if (bodyAlpha < 0.999) ctx.globalAlpha = bodyAlpha;

    const isSoft = c.softShellTimer > 0;
    const flash = c.hitFlash > 0;

    switch (c.species) {
      case 'HERMIT':
        this.drawHermitCrab(ctx, c, isSoft, flash);
        break;
      case 'FIDDLER':
        this.drawFiddlerCrab(ctx, c, isSoft, flash);
        break;
      case 'LAND_RED':
        this.drawLandRedCrab(ctx, c, isSoft, flash);
        break;
      case 'GHOST':
        this.drawGhostCrab(ctx, c, isSoft, flash);
        break;
      case 'MANGROVE_TREE':
        this.drawMangroveCrab(ctx, c, isSoft, flash);
        break;
      case 'BLUE_ESTUARY':
        this.drawBlueEstuaryCrab(ctx, c, isSoft, flash);
        break;
      case 'DECORATOR':
        this.drawDecoratorCrab(ctx, c, isSoft, flash);
        break;
      case 'COCONUT':
        this.drawCoconutCrab(ctx, c, isSoft, flash);
        break;
    }

    // Subtle individual shade so each crab feels distinct without noisy speckles
    if (!flash && c.species !== 'HERMIT' && !c.customGlaze) {
      const tintAlpha = Math.abs(c.tint) * 0.14;
      ctx.fillStyle = c.tint > 0 ? `rgba(255, 244, 225, ${tintAlpha})` : `rgba(20, 10, 5, ${tintAlpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10.2, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fantastical shell glaze
    if (!flash && c.customGlaze) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = c.customGlaze;
      ctx.beginPath();
      ctx.ellipse(0, c.species === 'HERMIT' ? 0 : -0.5, 11.2, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = c.customGlaze;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Wet specular shell sheen right after leaving the water
    if (!flash && (c.wetTimer ?? 0) > 0 && subm < 0.25) {
      const wetAlpha = clamp((c.wetTimer ?? 0) / 5.5, 0, 1) * 0.36;
      ctx.fillStyle = `rgba(224, 242, 254, ${wetAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(-3, -2.5, 5.2, 2.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    if (c.evolutionBranch !== 'NONE' && c.evolutionTier > 0) {
      this.drawCrabEvolutionVisuals(ctx, c);
    }

    // Fantastical ornament / crown / lantern
    if (!flash && c.customAccessory !== 'NONE') {
      this.drawCrabAccessory(ctx, c);
    }

    // Smooth translucent underwater refraction, animated meniscus & foam flecks
    if (subm > 0.04) {
      const shimmer = Math.sin(performance.now() * 0.008 + (c.swimPhase ?? 0)) * 0.08;
      ctx.fillStyle = `rgba(36, 132, 146, ${(0.18 + subm * 0.3).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 2.5, 18.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.42 + subm * 0.28 + shimmer).toFixed(3)})`;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 18.5, 9.5, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();

      ctx.fillStyle = `rgba(240, 249, 255, ${(subm * 0.45).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(-11, 6, 1.3, 0, Math.PI * 2);
      ctx.arc(10, 7, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Screen-aligned overlays above the crab (calm & uncluttered)
    const topY = -20 * sc - 4;
    if (c.emote) {
      this.drawEmote(ctx, c.emote, 0, topY - 8, c.emoteTimer);
    } else if (c.hunger < 15 || c.hydration < 15 || c.health < 30) {
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(0, topY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const isSelected = this.selectedType === 'CRAB' && this.selectedId === c.id;
    const isHovered = this.pointerInside && this.activeTool === 'OBSERVE' && dist(this.pointerX, this.pointerY, c.x, c.y) < 32;
    const showTag = c.isFavorite || c.behavior === 'CARRIED' || isSelected || isHovered;
    if (showTag) {
      ctx.font = '600 11.5px "Plus Jakarta Sans Variable", sans-serif';
      ctx.textAlign = 'center';
      const label = `${c.isFavorite ? '★ ' : ''}${c.name}`;
      const ty = 18 * sc + 9;
      if (isSelected || c.behavior === 'CARRIED') {
        const w = ctx.measureText(label).width + 12;
        ctx.fillStyle = 'rgba(11, 32, 37, 0.72)';
        ctx.beginPath();
        ctx.roundRect(-w / 2, ty - 10, w, 15, 5);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(9, 24, 28, 0.75)';
        ctx.fillText(label, 0, ty + 2);
      }
      ctx.fillStyle = c.isFavorite ? '#FDE68A' : '#F7F1E5';
      ctx.fillText(label, 0, ty + 1);
      const hearts = getBondTierIndex(c.bond);
      if (hearts > 0 || isSelected) {
        for (let h = 0; h < 4; h++) {
          ctx.fillStyle = h < hearts ? '#FDA4AF' : 'rgba(253, 164, 175, 0.2)';
          this.drawHeartShape(ctx, (h - 1.5) * 8, ty + 11, 2.5);
        }
      }
    }

    ctx.restore();
  }

  private drawHeartShape(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 1.1);
    ctx.bezierCurveTo(x - s * 1.8, y - s * 0.2, x - s * 0.9, y - s * 1.6, x, y - s * 0.5);
    ctx.bezierCurveTo(x + s * 0.9, y - s * 1.6, x + s * 1.8, y - s * 0.2, x, y + s * 1.1);
    ctx.fill();
  }

  private drawEmote(ctx: CanvasRenderingContext2D, kind: EmoteKind, x: number, y: number, timer: number) {
    const alpha = Math.min(1, timer * 2.5);
    const bob = Math.sin(performance.now() * 0.008) * 1.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(11, 32, 37, 0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(3, 7);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    switch (kind) {
      case 'HEART':
        ctx.fillStyle = '#FB7185';
        this.drawHeartShape(ctx, 0, 0.5, 3.6);
        break;
      case 'ZZZ':
        ctx.fillStyle = '#C4B5FD';
        ctx.font = '700 9px "Plus Jakarta Sans Variable", sans-serif';
        ctx.fillText('z', -2.5, 1.5);
        ctx.font = '700 7px "Plus Jakarta Sans Variable", sans-serif';
        ctx.fillText('z', 2.8, -2.5);
        break;
      case 'ALERT':
        ctx.fillStyle = '#FDE68A';
        ctx.font = '800 12px "Plus Jakarta Sans Variable", sans-serif';
        ctx.fillText('!', 0, 1);
        break;
      case 'THIRST':
        ctx.fillStyle = '#60A5FA';
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(4.5, 1, 0, 4.5);
        ctx.quadraticCurveTo(-4.5, 1, 0, -5);
        ctx.fill();
        break;
      case 'HUNGRY':
        ctx.fillStyle = '#A3E635';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 2.6, -0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'NOTE':
        ctx.fillStyle = '#FDE68A';
        ctx.font = '700 11px "Plus Jakarta Sans Variable", sans-serif';
        ctx.fillText('♪', 0, 1);
        break;
      case 'ANGRY':
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(-1, -1);
        ctx.moveTo(4, -4);
        ctx.lineTo(1, -1);
        ctx.moveTo(-4, 4);
        ctx.lineTo(-1, 1);
        ctx.moveTo(4, 4);
        ctx.lineTo(1, 1);
        ctx.stroke();
        break;
      case 'STAR':
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 5 : 2.2;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case 'SAD':
        ctx.fillStyle = '#93C5FD';
        ctx.beginPath();
        ctx.arc(-2.5, -1.5, 1.2, 0, Math.PI * 2);
        ctx.arc(2.5, -1.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 4, 3, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
    }
    ctx.restore();
  }

  private drawDecoratorCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#BFD8D2' : '#3F6B62';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#D3E8E3' : '#567D73';
    // Long spindly spider-crab legs (blending into sweeping swim strokes in water)
    const subm = c.submersion ?? 0;
    const swimP = c.swimPhase ?? c.legPhase;
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let leg = 0; leg < 4; leg++) {
        const walkSwing = Math.sin(c.legPhase + leg * 1.4 + (side > 0 ? Math.PI : 0)) * 3.6;
        const swimSweep = Math.sin(swimP - leg * 0.9 + (side > 0 ? 0.5 : 0)) * 6.5;
        const swing = walkSwing * (1 - subm) + swimSweep * subm;
        const by = -5 + leg * 3.4;
        ctx.beginPath();
        ctx.moveTo(side * 7, by);
        ctx.lineTo(side * (18 + leg + subm * 2), by - 6 + swing * 0.45);
        ctx.lineTo(side * (24 + leg * 0.5 + subm * 3), by + 6 + swing + subm * 3);
        ctx.stroke();
      }
    }
    // Pear-shaped carapace with a pointed rostrum
    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(11, -8, 9, 3);
    ctx.quadraticCurveTo(6, 9, 0, 9);
    ctx.quadraticCurveTo(-6, 9, -9, 3);
    ctx.quadraticCurveTo(-11, -8, 0, -14);
    ctx.fill();
    ctx.strokeStyle = '#28453E';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Hooked setae texture
    ctx.strokeStyle = 'rgba(40, 69, 62, 0.45)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + c.patternSeed;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 4);
      ctx.lineTo(Math.cos(a) * 7, Math.sin(a) * 5.5 - 1);
      ctx.stroke();
    }
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-3.5, -11, 1.7, 0, Math.PI * 2);
    ctx.arc(3.5, -11, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-3.9, -11.4, 0.6, 0, Math.PI * 2);
    ctx.arc(3.1, -11.4, 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Slender claws
    for (const side of [-1, 1]) {
      const liftC = c.behavior === 'COURTING' || c.behavior === 'SPARRING' ? Math.sin(c.wavePhase + (side > 0 ? 0 : Math.PI)) * 3 - 3 : 0;
      ctx.strokeStyle = legCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 6, -9);
      ctx.lineTo(side * 11, -15 + liftC);
      ctx.stroke();
      ctx.fillStyle = '#88B8AC';
      ctx.beginPath();
      ctx.ellipse(side * 12, -16 + liftC, 2.4, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Living camouflage stitched onto the back
    const decorCols = ['#E06D53', '#52B788', '#D977A8', '#2D8A68', '#F59E0B'];
    for (let i = 0; i < c.decorLoad; i++) {
      const a = c.patternSeed * 6 + i * 1.3;
      const px = Math.cos(a) * 4.5;
      const py = Math.sin(a) * 4 - 2;
      ctx.fillStyle = decorCols[i % decorCols.length];
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = decorCols[i % decorCols.length];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py + 2);
        ctx.quadraticCurveTo(px + 2, py - 2, px + 1, py - 5);
        ctx.stroke();
      }
    }
  }

  private drawCoconutCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#D8C2E8' : '#6B3F7A';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#E4D4F0' : '#7E4A8E';
    const clawCol = flash ? '#FFFFFF' : isSoft ? '#EDE0F5' : '#A35FB5';
    // Thick, segmented walking legs
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let leg = 0; leg < 3; leg++) {
        const swing = Math.sin(c.legPhase + leg * 1.6 + (side > 0 ? Math.PI : 0)) * 2.6;
        const by = -3 + leg * 4.5;
        ctx.beginPath();
        ctx.moveTo(side * 8, by);
        ctx.lineTo(side * 16, by - 2 + swing * 0.5);
        ctx.lineTo(side * 20, by + 6 + swing);
        ctx.stroke();
      }
    }
    // Calcified abdomen tucked behind
    ctx.fillStyle = flash ? '#FFFFFF' : '#5B3566';
    ctx.beginPath();
    ctx.ellipse(0, 10, 7.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Broad carapace with grooves
    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.ellipse(0, -1, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B1F45';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(59, 31, 69, 0.4)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.quadraticCurveTo(0, 1, 6, -3);
    ctx.moveTo(-5, 3);
    ctx.quadraticCurveTo(0, 6, 5, 3);
    ctx.stroke();
    // Long antennae
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1;
    const antWave = Math.sin(performance.now() * 0.004 + c.patternSeed * 8) * 2;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(-8, -20, -12 + antWave, -26);
    ctx.moveTo(2, -10);
    ctx.quadraticCurveTo(8, -20, 12 - antWave, -26);
    ctx.stroke();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-3.5, -10, 2, 0, Math.PI * 2);
    ctx.arc(3.5, -10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-4, -10.5, 0.7, 0, Math.PI * 2);
    ctx.arc(3, -10.5, 0.7, 0, Math.PI * 2);
    ctx.fill();
    // Massive asymmetric crushing claws
    for (const side of [-1, 1]) {
      const big = side < 0;
      const liftC = c.behavior === 'COURTING' || c.behavior === 'SPARRING' ? Math.sin(c.wavePhase + (side > 0 ? 0 : Math.PI)) * 3 - 3 : 0;
      ctx.fillStyle = clawCol;
      ctx.beginPath();
      ctx.ellipse(side * 11, -11 + liftC, big ? 6.5 : 5, big ? 5 : 3.8, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3B1F45';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  private drawCrabEvolutionVisuals(ctx: CanvasRenderingContext2D, c: Crab) {
    const pulse = 0.76 + Math.sin(performance.now() * 0.005 + c.legPhase) * 0.24;
    ctx.save();

    if (c.evolutionBranch === 'ARMORED') {
      ctx.strokeStyle = c.evolutionTier >= 3 ? '#FDE68A' : 'rgba(253, 230, 138, 0.85)';
      ctx.lineWidth = c.evolutionTier >= 3 ? 2.1 : c.evolutionTier >= 2 ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.2, 8.8, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (c.evolutionTier >= 2) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.beginPath();
        ctx.moveTo(-5.5, -3.5);
        ctx.lineTo(0, -7);
        ctx.lineTo(5.5, -3.5);
        ctx.lineTo(3.5, 2.5);
        ctx.lineTo(-3.5, 2.5);
        ctx.closePath();
        ctx.fill();
      }
      if (c.evolutionTier >= 3) {
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.moveTo(-13.5, -1);
        ctx.lineTo(-16.5, -3);
        ctx.lineTo(-13, -4);
        ctx.moveTo(13.5, -1);
        ctx.lineTo(16.5, -3);
        ctx.lineTo(13, -4);
        ctx.fill();
      }
    } else if (c.evolutionBranch === 'AMPHIBIOUS') {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.8 * pulse})`;
      ctx.lineWidth = c.evolutionTier >= 3 ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.arc(-4.5, -1, 3.2, 0, Math.PI * 2);
      ctx.arc(4.5, -1, 3.2, 0, Math.PI * 2);
      ctx.stroke();

      if (c.evolutionTier >= 2) {
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(-5, -13, 1.5, 0, Math.PI * 2);
        ctx.arc(5, -13, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (c.evolutionTier >= 3) {
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.65 * pulse})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15.5, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (c.evolutionBranch === 'AGILE') {
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, -2);
      ctx.lineTo(0, -5.5);
      ctx.lineTo(5.5, -2);
      ctx.stroke();

      if (c.evolutionTier >= 2) {
        ctx.fillStyle = `rgba(52, 211, 153, ${0.85 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, -4.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (c.evolutionTier >= 3) {
        ctx.fillStyle = '#6EE7B7';
        ctx.beginPath();
        ctx.arc(-6, -1.5, 1.4, 0, Math.PI * 2);
        ctx.arc(6, -1.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawCrabAccessory(ctx: CanvasRenderingContext2D, c: Crab) {
    ctx.save();
    const t = performance.now() * 0.0045;
    switch (c.customAccessory) {
      case 'PEARL_CROWN': {
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-5.5, -5.5);
        ctx.lineTo(-4.5, -10.5);
        ctx.lineTo(-1.5, -7.8);
        ctx.lineTo(0, -12);
        ctx.lineTo(1.5, -7.8);
        ctx.lineTo(4.5, -10.5);
        ctx.lineTo(5.5, -5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDF2F8';
        ctx.beginPath();
        ctx.arc(0, -9.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'SEA_FLOWER': {
        ctx.translate(-5.5, -5.5);
        ctx.fillStyle = '#F9A8D4';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + t * 0.2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2, 1.3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'MINI_LANTERN': {
        const sway = Math.sin(t + c.patternSeed * 6) * 1.4;
        ctx.strokeStyle = '#E6D5B8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(2, -5);
        ctx.quadraticCurveTo(9, -15, 11 + sway, -12);
        ctx.stroke();

        ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
        ctx.beginPath();
        ctx.arc(11 + sway, -11, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#A5F3FC';
        ctx.beginPath();
        ctx.arc(11 + sway, -11, 2.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'MYSTIC_HORNS': {
        ctx.fillStyle = 'rgba(196, 181, 253, 0.85)';
        ctx.strokeStyle = '#EDE9FE';
        ctx.lineWidth = 0.9;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 4, -5);
          ctx.quadraticCurveTo(side * 9, -14, side * 12, -16);
          ctx.quadraticCurveTo(side * 8, -10, side * 6.5, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'STAR_CAPE': {
        ctx.translate(0, 0.5);
        ctx.fillStyle = '#FDBA74';
        ctx.strokeStyle = '#9A3412';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 5.2 : 2.3;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'KELP_SCARF': {
        ctx.fillStyle = '#34D399';
        ctx.strokeStyle = '#065F46';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, 4.5, 9.2, 3.1, 0, 0.1, Math.PI - 0.1);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#10B981';
        ctx.stroke();
        // Trailing scarf ribbon
        ctx.fillStyle = '#6EE7B7';
        ctx.beginPath();
        ctx.moveTo(4.5, 5.2);
        ctx.quadraticCurveTo(9.5, 7 + Math.sin(t * 1.6) * 1.4, 8.5, 11.5);
        ctx.lineTo(5.2, 10.2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'PIRATE_BANDANA': {
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-8.5, -3.5);
        ctx.quadraticCurveTo(0, -10.5, 8.5, -3.5);
        ctx.quadraticCurveTo(0, -1.5, -8.5, -3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Knot + fluttering ribbon tails
        ctx.fillStyle = '#FCA5A5';
        ctx.beginPath();
        ctx.arc(-8.5, -3.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-9, -3.5);
        ctx.lineTo(-13.5, -5.5 + Math.sin(t * 2) * 1.1);
        ctx.moveTo(-9, -3.5);
        ctx.lineTo(-13, -1 + Math.cos(t * 2) * 1.1);
        ctx.stroke();
        break;
      }
      case 'CAPTAIN_HAT': {
        // Navy visor + gold emblem
        ctx.fillStyle = '#1E3A8A';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, -5.2, 8.5, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1D4ED8';
        ctx.beginPath();
        ctx.roundRect(-6.5, -11.2, 13, 6.2, 2.8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(-6, -6.4, 12, 1.4);
        ctx.beginPath();
        ctx.arc(0, -8.6, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'SHELL_CLOAK': {
        ctx.fillStyle = 'rgba(249, 168, 212, 0.78)';
        ctx.strokeStyle = '#BE185D';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-7.5, -2.5);
        ctx.quadraticCurveTo(-13, 5.5, -8.5, 11.5);
        ctx.quadraticCurveTo(0, 14, 8.5, 11.5);
        ctx.quadraticCurveTo(13, 5.5, 7.5, -2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Pearl clasp
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(0, -2.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  private drawWalkingLegs(ctx: CanvasRenderingContext2D, c: Crab, color: string) {
    const subm = c.submersion ?? 0;
    const swimP = c.swimPhase ?? c.legPhase;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let leg = 0; leg < 4; leg++) {
        const walkSwing = Math.sin(c.legPhase + leg * 1.4 + (side > 0 ? Math.PI : 0)) * 3.2;
        const swimSweep = Math.sin(swimP - leg * 0.85 + (side > 0 ? 0.45 : 0)) * 5.8;
        const swing = walkSwing * (1 - subm) + swimSweep * subm;
        const bx = side * 9;
        const by = -4 + leg * 3.2;
        const mx = side * (16 + leg * 0.6 + subm * 2.2);
        const my = by - 2 + swing * 0.45;
        const tx = side * (19 + (leg === 1 || leg === 2 ? 2 : 0) + subm * 3.4);
        const ty = by + 5 + swing + subm * 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(mx, my);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }
  }

  private drawFiddlerCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#E7C8B5' : '#9E472A';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#F3D8C7' : '#C87A53';
    const clawCol = flash ? '#FFFFFF' : isSoft ? '#F9DFCE' : '#E05A36';

    this.drawWalkingLegs(ctx, c, legCol);
    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(11, -7);
    ctx.lineTo(8, 6);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5C2C18';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = '#3B1E12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(-5, -13);
    ctx.moveTo(4, -7);
    ctx.lineTo(5, -13);
    ctx.stroke();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-5, -13.5, 2.0, 0, Math.PI * 2);
    ctx.arc(5, -13.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-5.5, -14, 0.7, 0, Math.PI * 2);
    ctx.arc(4.5, -14, 0.7, 0, Math.PI * 2);
    ctx.fill();

    const isDancing = c.behavior === 'WAVING' || c.behavior === 'COURTING';
    const leftClawLift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase + Math.PI) * 4 - 4 : 0;
    ctx.fillStyle = clawCol;
    ctx.beginPath();
    ctx.ellipse(-12, -2 + leftClawLift, 4, 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    const waveOffset = isDancing ? Math.sin(c.wavePhase) * 6 - 5 : 0;
    ctx.save();
    ctx.translate(12, -3 + waveOffset);
    if (c.sex === 'M') {
      ctx.rotate(isDancing ? Math.sin(c.wavePhase) * 0.35 - 0.25 : -0.1);
      ctx.fillStyle = clawCol;
      ctx.beginPath();
      ctx.ellipse(6, 0, 10.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(16, -2);
      ctx.stroke();
    } else {
      ctx.rotate(c.behavior === 'COURTING' ? Math.sin(c.wavePhase) * 0.28 : 0);
      ctx.fillStyle = clawCol;
      ctx.beginPath();
      ctx.ellipse(2, 1, 4.2, 2.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLandRedCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#E5B2A8' : '#7F1D1D';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#F2C6BD' : '#A83232';
    const clawCol = flash ? '#FFFFFF' : isSoft ? '#F6D5CE' : '#C2410C';

    this.drawWalkingLegs(ctx, c, legCol);
    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(69, 10, 10, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -1, 5, 0.2, Math.PI - 0.2);
    ctx.stroke();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-5, -10, 2.1, 0, Math.PI * 2);
    ctx.arc(5, -10, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-5.5, -10.5, 0.75, 0, Math.PI * 2);
    ctx.arc(4.5, -10.5, 0.75, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const lift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase + (side > 0 ? 0 : Math.PI)) * 4.5 - 4.5 : 0;
      ctx.fillStyle = clawCol;
      ctx.beginPath();
      ctx.ellipse(side * 14, -5 + lift, 5.5, 4, side * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  private drawHermitCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#F0CEB6' : '#C25934';
    this.drawWalkingLegs(ctx, c, legCol);

    ctx.save();
    ctx.translate(-1, 1 + (1 - c.shellFit) * 3);
    const shellScale = 0.72 + 0.28 * c.shellFit;
    ctx.scale(shellScale, shellScale);
    const shellHue = c.tint > 0.3 ? '#EBDCC0' : c.tint < -0.3 ? '#D8C3A0' : '#E5D3B3';
    ctx.fillStyle = flash ? '#FFFFFF' : shellHue;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.5, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#785A3C';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = '#8C6D4B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-3, -1, 5.5, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, -2, 2.5, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();

    const hermitBob = c.behavior === 'COURTING' ? Math.sin(c.wavePhase) * 2.5 - 2 : 0;
    ctx.fillStyle = legCol;
    ctx.beginPath();
    ctx.ellipse(4, -7 + hermitBob, 5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(2, -10 + hermitBob * 0.5, 1.8, 0, Math.PI * 2);
    ctx.arc(6, -10 + hermitBob * 0.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(1.6, -10.4 + hermitBob * 0.5, 0.65, 0, Math.PI * 2);
    ctx.arc(5.6, -10.4 + hermitBob * 0.5, 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawGhostCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#F5EFE2' : '#D6C4A3';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#FAF6EE' : '#EFE2C8';
    this.drawWalkingLegs(ctx, c, legCol);

    // Square-ish pale sand carapace
    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#8C7A5B';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Tall clubbed dark eyestalks characteristic of Ocypode
    ctx.strokeStyle = '#6E5E44';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-5, -16);
    ctx.moveTo(4, -8);
    ctx.lineTo(5, -16);
    ctx.stroke();
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.ellipse(-5, -16, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(5, -16, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-5.6, -16.8, 0.75, 0, Math.PI * 2);
    ctx.arc(4.4, -16.8, 0.75, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const lift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase + (side > 0 ? 0 : Math.PI)) * 4 - 4 : 0;
      ctx.fillStyle = '#E5D3B3';
      ctx.beginPath();
      ctx.ellipse(side * 12.5, -4 + lift, 4.8, 3.2, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawMangroveCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#B8D4B8' : '#3B5E42';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#CDE4CE' : '#4E8A5B';
    this.drawWalkingLegs(ctx, c, legCol);

    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(11, -7);
    ctx.lineTo(9, 7);
    ctx.lineTo(-9, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1E3A24';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Bark-like mottling
    ctx.fillStyle = 'rgba(30, 58, 36, 0.35)';
    ctx.beginPath();
    ctx.arc(-4, -1, 2.5, 0, Math.PI * 2);
    ctx.arc(4, 1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-5, -9, 2.0, 0, Math.PI * 2);
    ctx.arc(5, -9, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-5.5, -9.5, 0.7, 0, Math.PI * 2);
    ctx.arc(4.5, -9.5, 0.7, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const lift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase + (side > 0 ? 0 : Math.PI)) * 4 - 4 : 0;
      ctx.fillStyle = '#6FA678';
      ctx.beginPath();
      ctx.ellipse(side * 12.5, -4 + lift, 4.5, 3.2, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBlueEstuaryCrab(ctx: CanvasRenderingContext2D, c: Crab, isSoft: boolean, flash: boolean) {
    const legCol = flash ? '#FFFFFF' : isSoft ? '#B8CEE0' : '#355A7A';
    const shellCol = flash ? '#FFFFFF' : isSoft ? '#CFE0EE' : '#4F7FA8';
    const clawCol = flash ? '#FFFFFF' : isSoft ? '#DCE8F2' : '#73A2C9';
    this.drawWalkingLegs(ctx, c, legCol);

    ctx.fillStyle = shellCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E3A52';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-5, -11, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -11, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(-5.5, -11.5, 0.75, 0, Math.PI * 2);
    ctx.arc(4.5, -11.5, 0.75, 0, Math.PI * 2);
    ctx.fill();

    const leftLift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase + Math.PI) * 4 - 3.5 : 0;
    const rightLift = c.behavior === 'COURTING' ? Math.sin(c.wavePhase) * 5.5 - 5 : 0;

    // One large crusher claw + one smaller claw
    ctx.fillStyle = clawCol;
    ctx.beginPath();
    ctx.ellipse(-13, -4 + leftLift, 5, 3.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(15, -4 + rightLift, 8, 5, 0.2 - (c.behavior === 'COURTING' ? Math.sin(c.wavePhase) * 0.2 : 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E3A52';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  private renderShadeZones(ctx: CanvasRenderingContext2D) {
    const highlightShade = this.predator.active || this.activeTool === 'PLANT';
    ctx.save();
    for (const m of this.mangroves) {
      const r = this.getMangroveShadeRadius(m);
      const sx = m.x + 8;
      const sy = m.y + 8;

      ctx.fillStyle = highlightShade ? 'rgba(14, 52, 42, 0.28)' : 'rgba(18, 36, 26, 0.20)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      if (highlightShade) {
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  private renderMangroves(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.0012;
    const blend = this.getSeasonBlend();
    const palA = SEASON_INFO[blend.current].foliagePalette;
    const palB = SEASON_INFO[blend.next].foliagePalette;
    const cDark = lerpHex(palA[0], palB[0], blend.t);
    const cMid = lerpHex(palA[1], palB[1], blend.t);
    const cLight = lerpHex(palA[2], palB[2], blend.t);

    for (const m of this.mangroves) {
      ctx.save();
      ctx.translate(m.x, m.y);
      const s = m.maturity;
      ctx.scale(s, s);

      ctx.strokeStyle = '#4A3A2A';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      for (let r = -2; r <= 2; r++) {
        ctx.beginPath();
        ctx.moveTo(r * 3, -6);
        ctx.quadraticCurveTo(r * 16, -2, r * 22, 20 + Math.abs(r) * 3);
        ctx.stroke();
      }

      const activeShake = m.shakeTimer && m.shakeTimer > 0 ? Math.sin(m.shakeTimer * 42) * 6.5 : 0;
      const sway = Math.sin(t + m.swayOffset) * 3 + activeShake;
      const clusters = [
        { x: -16 + sway, y: -24, r: 22, c: cDark },
        { x: 16 + sway, y: -22, r: 20, c: cMid },
        { x: 0 + sway, y: -34, r: 25, c: cLight },
      ];
      for (const cl of clusters) {
        ctx.fillStyle = cl.c;
        ctx.beginPath();
        ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle spring coastal blossoms
      if (blend.current === 'PRIMAVERA' || (blend.next === 'PRIMAVERA' && blend.t > 0.4)) {
        ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
        const blossoms = [
          [-14 + sway, -28],
          [8 + sway, -38],
          [16 + sway, -24],
        ];
        for (const [bx, by] of blossoms) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  private renderPredator(ctx: CanvasRenderingContext2D) {
    const p = this.predator;
    const wing = Math.sin(p.wingPhase) * 24;
    const facingRight = p.vx >= 0 ? 1 : -1;
    const target = p.targetCrabId ? this.crabs.find((c) => c.id === p.targetCrabId) : null;

    // Telegraph reticle around targeted exposed crab
    if (target && (p.state === 'CIRCLING' || p.state === 'DIVING')) {
      ctx.save();
      const pulse = 22 + Math.sin(performance.now() * 0.012) * 4;
      ctx.strokeStyle = p.state === 'DIVING' ? '#EF4444' : '#F59E0B';
      ctx.lineWidth = p.state === 'DIVING' ? 2.6 : 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Ground shadow (grows & sharpens as predator descends)
    const shadowScale = 0.7 + (1 - p.diveAltitude) * 0.35;
    const shadowAlpha = 0.22 + (1 - p.diveAltitude) * 0.2;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(facingRight * shadowScale, shadowScale);
    ctx.fillStyle = `rgba(12, 22, 26, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.quadraticCurveTo(10, -12, -20, -42 - wing * 0.7);
    ctx.quadraticCurveTo(-8, -8, -32, 0);
    ctx.quadraticCurveTo(-8, 8, -20, 42 + wing * 0.7);
    ctx.quadraticCurveTo(10, 12, 42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Elevated coastal bird silhouette (clickable target to scare away)
    const birdY = p.y - p.diveAltitude * 78;
    const birdScale = p.species === 'GULL' ? 0.86 : 1.05;
    ctx.save();
    ctx.translate(p.x, birdY);
    ctx.scale(facingRight * birdScale, birdScale);

    // Wings
    ctx.fillStyle = p.species === 'GULL' ? '#F8FAFC' : '#E2E8F0';
    ctx.strokeStyle = p.species === 'GULL' ? '#475569' : '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(-4, -18 - wing, -30, -38 - wing);
    ctx.quadraticCurveTo(-18, -8, -26, 0);
    ctx.quadraticCurveTo(-18, 8, -30, 38 + wing);
    ctx.quadraticCurveTo(-4, 18 + wing, 14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wingtip accent for gull
    if (p.species === 'GULL') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(-26, -34 - wing, 5, 0, Math.PI * 2);
      ctx.arc(-26, 34 + wing, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body & neck
    ctx.fillStyle = p.species === 'GULL' ? '#FFFFFF' : '#F1F5F9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head & pointed bill
    const headX = p.species === 'HERON' ? 25 : 19;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(headX, -2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(headX + 4, -4);
    ctx.lineTo(headX + (p.species === 'HERON' ? 18 : 11), -1);
    ctx.lineTo(headX + 4, 1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      if (p.size <= 0) continue;
      const a = p.alpha * (1 - p.life / Math.max(0.01, p.maxLife));
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, a);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.2, p.size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private renderTerrariumRoomBackdrop(ctx: CanvasRenderingContext2D, b: MapBounds) {
    ctx.save();
    const theme = TERRARIUM_STYLES[this.activeTerrariumStyle] ?? TERRARIUM_STYLES.CLASSIC_WOOD;
    // Indoor workbench / tabletop surface extending cleanly across tall portrait viewports
    const padX = 800;
    const padY = 1200;
    const fullW = WORLD_W + padX * 2;
    const fullH = WORLD_H + padY * 2;
    const tableGrad = ctx.createLinearGradient(0, -padY, 0, WORLD_H + padY);
    tableGrad.addColorStop(0, theme.tableStops[0]);
    tableGrad.addColorStop(0.5, theme.tableStops[1]);
    tableGrad.addColorStop(1, theme.tableStops[2]);
    ctx.fillStyle = tableGrad;
    ctx.fillRect(-padX, -padY, fullW, fullH);

    // Table planks & subtle grain lines
    ctx.strokeStyle = 'rgba(10, 7, 5, 0.35)';
    ctx.lineWidth = 2;
    for (let y = -padY + 40; y < WORLD_H + padY; y += 92) {
      ctx.beginPath();
      ctx.moveTo(-padX, y);
      ctx.lineTo(WORLD_W + padX, y);
      ctx.stroke();
    }
    ctx.strokeStyle = `${theme.accentHex}12`;
    ctx.lineWidth = 1.4;
    for (let y = -padY + 26; y < WORLD_H + padY; y += 34) {
      ctx.beginPath();
      ctx.moveTo(-padX, y);
      ctx.bezierCurveTo(WORLD_W * 0.3, y + 6, WORLD_W * 0.7, y - 6, WORLD_W + padX, y + 2);
      ctx.stroke();
    }

    // Soft overhead desk lamp glow behind the terrarium
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    const lampGlow = ctx.createRadialGradient(cx, b.minY - 20, 40, cx, cy, (b.maxX - b.minX) * 0.75);
    lampGlow.addColorStop(0, theme.lampGlow);
    lampGlow.addColorStop(1, 'rgba(254, 240, 199, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(-padX, -padY, fullW, fullH);

    // Drop shadow cast by the glass terrarium onto the table
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    ctx.fillStyle = 'rgba(7, 5, 4, 0.58)';
    ctx.beginPath();
    ctx.roundRect(b.minX - 6, b.minY + 10, w + 20, h + 32, 10);
    ctx.fill();
    ctx.restore();
  }

  private renderTerrariumEnclosure(ctx: CanvasRenderingContext2D, b: MapBounds) {
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const theme = TERRARIUM_STYLES[this.activeTerrariumStyle] ?? TERRARIUM_STYLES.CLASSIC_WOOD;
    ctx.save();

    // 3D front cutaway wall showing layered terrarium substrate (sand, peat humus, drainage gravel)
    const cutH = 26;
    const cutY = b.maxY;
    ctx.fillStyle = '#C6AC80';
    ctx.fillRect(b.minX, cutY, w, 9);
    ctx.fillStyle = '#58412F';
    ctx.fillRect(b.minX, cutY + 9, w, 9);
    ctx.fillStyle = '#3F4449';
    ctx.fillRect(b.minX, cutY + 18, w, 8);

    for (let px = b.minX + 10; px < b.maxX - 8; px += 18) {
      ctx.fillStyle = px % 36 === 0 ? '#687078' : '#525860';
      ctx.beginPath();
      ctx.ellipse(px, cutY + 22, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Translucent glass pane over cutaway
    ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
    ctx.fillRect(b.minX, cutY, w, cutH);
    ctx.strokeStyle = theme.glassStroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(b.minX, cutY, w, cutH);

    // Glass wall reflections & frame border
    ctx.strokeStyle = theme.glassStroke;
    ctx.lineWidth = 6;
    ctx.strokeRect(b.minX, b.minY, w, h);

    ctx.strokeStyle = theme.frameColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(b.minX - 3, b.minY - 3, w + 6, h + cutH + 6);

    ctx.fillStyle = theme.cornerColor;
    const corners = [
      [b.minX - 7, b.minY - 7],
      [b.maxX - 2, b.minY - 7],
      [b.minX - 7, b.maxY + cutH - 2],
      [b.maxX - 2, b.maxY + cutH - 2],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, 9, 9);
    }

    // Specular glass reflections on corners
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(b.minX + 14, b.minY + 14);
    ctx.lineTo(b.minX + 92, b.minY + 14);
    ctx.moveTo(b.minX + 14, b.minY + 14);
    ctx.lineTo(b.minX + 14, b.minY + 62);
    ctx.moveTo(b.maxX - 18, b.minY + 20);
    ctx.lineTo(b.maxX - 56, b.minY + 58);
    ctx.stroke();

    // Terrarium top UV/heat lamp hood
    const hoodW = Math.min(240, w * 0.44);
    const hoodX = (b.minX + b.maxX) * 0.5 - hoodW * 0.5;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(hoodX, b.minY - 12, hoodW, 11, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.timeOfDay >= 0.78 ? theme.lampBarNight : theme.lampBarDay;
    ctx.fillRect(hoodX + 12, b.minY - 4, hoodW - 24, 3);

    ctx.restore();
  }

  private renderWeatherOverlay(ctx: CanvasRenderingContext2D) {
    const terrarium = this.isTerrariumMode();
    if (this.weather === 'TORMENTA_VERANO') {
      ctx.fillStyle = terrarium ? 'rgba(205, 232, 245, 0.14)' : 'rgba(18, 42, 52, 0.26)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      ctx.strokeStyle = terrarium ? 'rgba(224, 242, 254, 0.35)' : 'rgba(205, 232, 245, 0.45)';
      ctx.lineWidth = terrarium ? 1.1 : 1.4;
      ctx.beginPath();
      for (const r of this.rainStreaks) {
        ctx.moveTo(r.x, r.y);
        if (terrarium) {
          ctx.lineTo(r.x - 1, r.y + r.len * 0.35);
        } else {
          ctx.lineTo(r.x - r.len * 0.28, r.y + r.len);
        }
      }
      ctx.stroke();

      if (!terrarium && this.lightningFlash > 0) {
        ctx.fillStyle = `rgba(240, 249, 255, ${this.lightningFlash * 0.32})`;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }
    } else if (this.weather === 'OLA_CALOR') {
      ctx.fillStyle = 'rgba(234, 154, 62, 0.12)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else if (this.weather === 'MAREA_EXCEPCIONAL') {
      ctx.fillStyle = 'rgba(20, 74, 88, 0.14)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  private renderLockedMistBorder(ctx: CanvasRenderingContext2D) {
    const style =
      this.mapLevel >= 4
        ? 'OPEN_ESTUARY'
        : this.mapLevel === 1
        ? 'ROCK_POOL'
        : 'MANGROVE_PEN';
    if (this.mapLevel >= 4 && style === 'OPEN_ESTUARY') return;

    const b = this.getCurrentBounds();
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    ctx.save();

    if (this.mapLevel < 4) {
      ctx.fillStyle =
        style === 'ROCK_POOL'
          ? 'rgba(13, 32, 38, 0.64)'
          : 'rgba(13, 40, 46, 0.56)';
      ctx.fillRect(0, 0, WORLD_W, b.minY);
      ctx.fillRect(0, b.maxY, WORLD_W, WORLD_H - b.maxY);
      ctx.fillRect(0, b.minY, b.minX, h);
      ctx.fillRect(b.maxX, b.minY, WORLD_W - b.maxX, h);
    }

    if (style === 'ROCK_POOL') {
      // Slate rock wall border around beach tide pool
      ctx.strokeStyle = '#4B5563';
      ctx.lineWidth = 7;
      ctx.strokeRect(b.minX, b.minY, w, h);

      ctx.fillStyle = '#6B7280';
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1.5;
      for (let x = b.minX; x <= b.maxX; x += 48) {
        ctx.beginPath();
        ctx.ellipse(x, b.minY, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x, b.maxY, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      for (let y = b.minY + 36; y < b.maxY; y += 48) {
        ctx.beginPath();
        ctx.ellipse(b.minX, y, 6, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(b.maxX, y, 6, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (style === 'MANGROVE_PEN') {
      // Timber pilings & coastal rope enclosure
      ctx.strokeStyle = 'rgba(214, 190, 152, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(b.minX, b.minY, w, h);

      ctx.fillStyle = '#6E5035';
      for (let x = b.minX; x <= b.maxX; x += 64) {
        ctx.fillRect(x - 4, b.minY - 5, 8, 10);
        ctx.fillRect(x - 4, b.maxY - 5, 8, 10);
      }
      for (let y = b.minY + 56; y < b.maxY; y += 64) {
        ctx.fillRect(b.minX - 5, y - 4, 10, 8);
        ctx.fillRect(b.maxX - 5, y - 4, 10, 8);
      }
    } else {
      // Open estuary expansion boundary
      ctx.strokeStyle = 'rgba(230, 213, 184, 0.42)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.strokeRect(b.minX, b.minY, w, h);
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private renderNotes(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.font = '600 13px "Plus Jakarta Sans Variable", sans-serif';
    ctx.textAlign = 'center';
    for (const n of this.notes) {
      const alpha = Math.min(1, (1 - n.life / n.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(15, 29, 34, 0.85)';
      const w = ctx.measureText(n.text).width + 18;
      ctx.beginPath();
      ctx.roundRect(n.x - w * 0.5, n.y - 14, w, 22, 6);
      ctx.fill();
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y + 1);
    }
    ctx.restore();
  }

  private renderAtmosphere(ctx: CanvasRenderingContext2D) {
    const blend = this.getSeasonBlend();
    const wA = SEASON_INFO[blend.current].ambientWash;
    const wB = SEASON_INFO[blend.next].ambientWash;
    const wr = Math.round(wA[0] + (wB[0] - wA[0]) * blend.t);
    const wg = Math.round(wA[1] + (wB[1] - wA[1]) * blend.t);
    const wb = Math.round(wA[2] + (wB[2] - wA[2]) * blend.t);
    const wa = (wA[3] + (wB[3] - wA[3]) * blend.t).toFixed(3);
    ctx.fillStyle = `rgba(${wr}, ${wg}, ${wb}, ${wa})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    if (this.timeOfDay > 0.56 && this.timeOfDay < 0.78) {
      const f = Math.sin(((this.timeOfDay - 0.56) / 0.22) * Math.PI);
      ctx.fillStyle = `rgba(217, 93, 57, ${f * 0.14})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else if (this.timeOfDay >= 0.78) {
      const f = Math.sin(((this.timeOfDay - 0.78) / 0.22) * Math.PI);
      ctx.fillStyle = `rgba(12, 32, 48, ${f * 0.24})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  private renderToolCursor(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const x = this.pointerX;
    const y = this.pointerY;

    if (this.activeTool === 'DIG') {
      const digR = 26 + (this.shovelLevel - 1) * 10;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(x, y, digR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shovel upgrade Lv2+ detects underground tremors near cursor!
      if (this.shovelLevel >= 2) {
        const scanRadius = 115;
        for (const h of this.hiddenSpots) {
          if (!h.revealed && this.isWithinUnlockedBounds(h.x, h.y) && dist(x, y, h.x, h.y) < scanRadius) {
            ctx.strokeStyle = 'rgba(134, 239, 172, 0.7)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(h.x, h.y, 13, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    } else if (this.activeTool === 'MIST') {
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, 65, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.activeTool === 'FEED') {
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.activeTool === 'PLANT') {
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.activeTool === 'DECOR') {
      const decorCol =
        this.activeDecorKind === 'CORAL'
          ? 'rgba(244, 162, 97, 0.85)'
          : this.activeDecorKind === 'SEAGRASS'
          ? 'rgba(82, 183, 136, 0.85)'
          : 'rgba(209, 213, 219, 0.85)';
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, 135, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = decorCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.hoveredHint) {
      ctx.strokeStyle = this.hoveredHint.color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.hoveredHint.x, this.hoveredHint.y, this.hoveredHint.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 12px "Plus Jakarta Sans Variable", sans-serif';
      const label = this.hoveredHint.label;
      const tw = ctx.measureText(label).width + 16;
      const tx = clamp(x + 14, 10, WORLD_W - tw - 10);
      const ty = clamp(y - 32, 12, WORLD_H - 36);
      ctx.fillStyle = 'rgba(11, 32, 37, 0.92)';
      ctx.strokeStyle = 'rgba(230, 213, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = this.hoveredHint.color;
      ctx.textAlign = 'left';
      ctx.fillText(label, tx + 8, ty + 16);
    }

    ctx.restore();
  }
}
