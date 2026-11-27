import type { CrabArrivalSource, CrabSpecies, HabitatTier, MapLevel } from './types';

export interface ArrivalVisualState {
  active: boolean;
  progress: number;
  scale: number;
  alpha: number;
  hopHeight: number;
  ringRadius: number;
  ringAlpha: number;
}

export interface ArrivalBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface PlannedArrivalSpot {
  spawnX: number;
  spawnY: number;
  targetX: number;
  targetY: number;
  fromWater: boolean;
}

export interface PurchaseDistribution {
  ok: boolean;
  activeCountToSpawn: number;
  otherCountToSpawn: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes smooth pop-in scale, fade-in alpha, parabolic arrival hop,
 * and expanding ground ripple/ring for any newly arriving crab.
 */
export function computeArrivalVisualState(
  arrivalTimer = 0,
  arrivalDuration = 0,
  arrivalDelay = 0
): ArrivalVisualState {
  if (arrivalDelay > 0) {
    return {
      active: true,
      progress: 0,
      scale: 0,
      alpha: 0,
      hopHeight: 0,
      ringRadius: 0,
      ringAlpha: 0,
    };
  }
  if (arrivalTimer <= 0 || arrivalDuration <= 0) {
    return {
      active: false,
      progress: 1,
      scale: 1,
      alpha: 1,
      hopHeight: 0,
      ringRadius: 0,
      ringAlpha: 0,
    };
  }

  const progress = clamp(1 - arrivalTimer / arrivalDuration, 0, 1);
  const alpha = clamp(progress / 0.28, 0, 1);

  // Subtle ease-out pop from 0.36 -> 1.07 -> 1.0
  let scale: number;
  if (progress < 0.65) {
    const t = progress / 0.65;
    const eased = 1 - Math.pow(1 - t, 3);
    scale = 0.36 + (1.07 - 0.36) * eased;
  } else {
    const t = (progress - 0.65) / 0.35;
    scale = 1.07 - 0.07 * t;
  }

  const hopHeight = Math.sin(progress * Math.PI) * 14;
  const ringRadius = 10 + progress * 34;
  const ringAlpha = (1 - progress) * 0.82;

  return {
    active: true,
    progress,
    scale,
    alpha,
    hopHeight,
    ringRadius,
    ringAlpha,
  };
}

export function computeLocatePingVisual(
  life: number,
  maxLife: number
): { progress: number; radius: number; alpha: number } {
  const safeMax = Math.max(0.05, maxLife);
  const progress = clamp(1 - life / safeMax, 0, 1);
  return {
    progress,
    radius: Math.max(1, 14 + progress * 60),
    alpha: Math.max(0, 1 - progress),
  };
}

export function getArrivalRingColor(source: CrabArrivalSource = 'PURCHASE'): string {
  switch (source) {
    case 'PURCHASE':
      return '#FDE68A';
    case 'EXPEDITION':
      return '#67E8F9';
    case 'WILD_TIDE':
      return '#67E8F9';
    case 'EXCAVATION':
      return '#86EFAC';
    case 'HATCH':
      return '#FDA4AF';
    case 'TRANSFER':
      return '#93C5FD';
  }
}

/**
 * Plans how a 2-crab species purchase distributes across active and secondary habitats
 * so players aren't blocked when one zone has 1 slot left and the other has space.
 */
export function planSpeciesPurchaseDistribution(
  activeCount: number,
  activeMax: number,
  otherCount: number,
  otherMax: number,
  pairSize = 2
): PurchaseDistribution {
  const activeSpace = Math.max(0, activeMax - activeCount);
  const otherSpace = Math.max(0, otherMax - otherCount);
  if (activeSpace + otherSpace < pairSize) {
    return { ok: false, activeCountToSpawn: 0, otherCountToSpawn: 0 };
  }
  const activeCountToSpawn = Math.min(pairSize, activeSpace);
  const otherCountToSpawn = pairSize - activeCountToSpawn;
  return {
    ok: true,
    activeCountToSpawn,
    otherCountToSpawn,
  };
}

export function shouldTriggerWildArrival(params: {
  wildArrivalTimer: number;
  crabCount: number;
  maxPopulation: number;
  ecosystemHealth: number;
  predatorActive: boolean;
  paused: boolean;
}): boolean {
  if (params.paused || params.predatorActive) return false;
  if (params.wildArrivalTimer > 0) return false;
  if (params.crabCount >= params.maxPopulation) return false;
  return params.ecosystemHealth >= 58;
}

export function pickWildArrivalSpecies(
  mapLevel: MapLevel,
  habitatTier: HabitatTier,
  discoveredSpecies: ReadonlySet<CrabSpecies>,
  rng: () => number = Math.random
): CrabSpecies {
  const pool: CrabSpecies[] = ['FIDDLER', 'LAND_RED', 'HERMIT'];
  if (mapLevel >= 2 || discoveredSpecies.has('GHOST')) pool.push('GHOST');
  if (mapLevel >= 3 || discoveredSpecies.has('MANGROVE_TREE')) pool.push('MANGROVE_TREE');
  if (mapLevel >= 4 || discoveredSpecies.has('BLUE_ESTUARY')) pool.push('BLUE_ESTUARY');
  if (habitatTier >= 2 && discoveredSpecies.has('DECORATOR')) pool.push('DECORATOR');
  const idx = clamp(Math.floor(rng() * pool.length), 0, pool.length - 1);
  return pool[idx];
}

/**
 * Picks a non-overlapping arrival coordinate and inland walk-in target.
 * When `preferWaterEdge` is true (e.g. wild tidal arrivals), tries to start right at the
 * shallow water's edge and walk inward onto dry sand.
 */
export function selectArrivalSpot(params: {
  bounds: ArrivalBounds;
  existingPoints: readonly Point2D[];
  isValidLand: (x: number, y: number) => boolean;
  isShallowShore?: (x: number, y: number) => boolean;
  preferredPoint?: Point2D;
  preferWaterEdge?: boolean;
  rng?: () => number;
}): PlannedArrivalSpot {
  const {
    bounds,
    existingPoints,
    isValidLand,
    isShallowShore,
    preferredPoint,
    preferWaterEdge = false,
    rng = Math.random,
  } = params;

  const safeMinX = bounds.minX + 28;
  const safeMaxX = Math.max(safeMinX + 20, bounds.maxX - 88);
  const safeMinY = bounds.minY + 28;
  const safeMaxY = Math.max(safeMinY + 20, bounds.maxY - 38);

  const minDistFromExisting = (x: number, y: number): number => {
    if (existingPoints.length === 0) return 999;
    let minD = 999;
    for (const p of existingPoints) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < minD) minD = d;
    }
    return minD;
  };

  let bestSpawn: Point2D = {
    x: clamp(preferredPoint?.x ?? (safeMinX + safeMaxX) * 0.5, safeMinX, safeMaxX),
    y: clamp(preferredPoint?.y ?? (safeMinY + safeMaxY) * 0.5, safeMinY, safeMaxY),
  };
  let bestScore = -1;
  let fromWater = false;

  if (preferWaterEdge && isShallowShore) {
    for (let i = 0; i < 40; i++) {
      const cx = bounds.minX + 24 + rng() * Math.max(20, bounds.maxX - bounds.minX - 48);
      const cy = bounds.minY + 24 + rng() * Math.max(20, bounds.maxY - bounds.minY - 48);
      if (!isShallowShore(cx, cy)) continue;
      const clearance = Math.min(minDistFromExisting(cx, cy), 90);
      if (clearance > bestScore) {
        bestScore = clearance;
        bestSpawn = { x: cx, y: cy };
        fromWater = true;
      }
    }
  }

  if (!fromWater) {
    for (let i = 0; i < 40; i++) {
      const cx = preferredPoint && i < 16
        ? clamp(preferredPoint.x + (rng() - 0.5) * 120, safeMinX, safeMaxX)
        : safeMinX + rng() * (safeMaxX - safeMinX);
      const cy = preferredPoint && i < 16
        ? clamp(preferredPoint.y + (rng() - 0.5) * 100, safeMinY, safeMaxY)
        : safeMinY + rng() * (safeMaxY - safeMinY);
      if (!isValidLand(cx, cy)) continue;
      const clearance = Math.min(minDistFromExisting(cx, cy), 90);
      if (clearance > bestScore) {
        bestScore = clearance;
        bestSpawn = { x: cx, y: cy };
      }
    }
  }

  // Pick a clear inland walk-in target so the crab immediately scuttles smoothly into the habitat
  let targetX = clamp(bestSpawn.x + (rng() - 0.5) * 70, safeMinX, safeMaxX);
  let targetY = clamp(bestSpawn.y + (rng() - 0.5) * 60, safeMinY, safeMaxY);
  let foundValidTarget = false;
  let bestTargetScore = -1;
  for (let i = 0; i < 40; i++) {
    const tx = fromWater
      ? safeMinX + rng() * (safeMaxX - safeMinX) * 0.85
      : clamp(bestSpawn.x + (rng() - 0.5) * 140, safeMinX, safeMaxX);
    const ty = clamp(bestSpawn.y + (rng() - 0.5) * 120, safeMinY, safeMaxY);
    if (!isValidLand(tx, ty)) continue;
    const travel = Math.hypot(tx - bestSpawn.x, ty - bestSpawn.y);
    const maxTravel = fromWater ? 220 : 120;
    const clearance = Math.min(minDistFromExisting(tx, ty), 80);
    const rangeBonus = travel >= 22 && travel <= maxTravel ? 100 : 0;
    const score = rangeBonus + clearance - Math.abs(travel - 65) * 0.25;
    if (!foundValidTarget || score > bestTargetScore) {
      foundValidTarget = true;
      bestTargetScore = score;
      targetX = tx;
      targetY = ty;
    }
  }

  return {
    spawnX: bestSpawn.x,
    spawnY: bestSpawn.y,
    targetX,
    targetY,
    fromWater,
  };
}
