import { EVOLUTION_TREE } from './speciesInfo';
import type { EvolutionBranch, EvolutionStats, EvolutionTier } from './types';

export type ActiveEvolutionBranch = Exclude<EvolutionBranch, 'NONE'>;
export type ActiveEvolutionTier = Exclude<EvolutionTier, 0>;

export interface ConstellationNodeLayout {
  id: string;
  branch: ActiveEvolutionBranch;
  tier: ActiveEvolutionTier;
  x: number;
  y: number;
  angleDeg: number;
  labelAlign: 'top' | 'bottom-left' | 'bottom-right';
}

export const CONSTELLATION_WIDTH = 560;
export const CONSTELLATION_HEIGHT = 480;
export const CONSTELLATION_CENTER = { x: 280, y: 240 } as const;

export const EVOLUTION_REORIENT_COST = 40;
export const COLONY_SYNERGY_PCT_PER_NODE = 5;
export const TOTAL_CONSTELLATION_NODES = 9;

export function getEvolutionTierCost(nextTier: ActiveEvolutionTier): number {
  if (nextTier === 1) return 35;
  if (nextTier === 2) return 55;
  return 85;
}

export function getColonySynergyPct(unlockedNodesCount: number): number {
  const clamped = Math.max(0, Math.min(TOTAL_CONSTELLATION_NODES, unlockedNodesCount));
  return clamped * COLONY_SYNERGY_PCT_PER_NODE;
}

export function getColonySynergyMultiplier(unlockedNodesCount: number): number {
  return 1 + getColonySynergyPct(unlockedNodesCount) / 100;
}

export const CONSTELLATION_NODES: readonly ConstellationNodeLayout[] = [
  // Top curved arc (Rama Coraza)
  {
    id: 'ARMORED_1',
    branch: 'ARMORED',
    tier: 1,
    x: 251,
    y: 140,
    angleDeg: -106,
    labelAlign: 'top',
  },
  {
    id: 'ARMORED_2',
    branch: 'ARMORED',
    tier: 2,
    x: 286,
    y: 82,
    angleDeg: -88,
    labelAlign: 'top',
  },
  {
    id: 'ARMORED_3',
    branch: 'ARMORED',
    tier: 3,
    x: 344,
    y: 44,
    angleDeg: -72,
    labelAlign: 'top',
  },
  // Bottom-left curved arc (Rama Branquial)
  {
    id: 'AMPHIBIOUS_1',
    branch: 'AMPHIBIOUS',
    tier: 1,
    x: 204,
    y: 314,
    angleDeg: 136,
    labelAlign: 'bottom-left',
  },
  {
    id: 'AMPHIBIOUS_2',
    branch: 'AMPHIBIOUS',
    tier: 2,
    x: 135,
    y: 317,
    angleDeg: 152,
    labelAlign: 'bottom-left',
  },
  {
    id: 'AMPHIBIOUS_3',
    branch: 'AMPHIBIOUS',
    tier: 3,
    x: 70,
    y: 292,
    angleDeg: 166,
    labelAlign: 'bottom-left',
  },
  // Bottom-right mirrored arc (Rama Ágil)
  {
    id: 'AGILE_1',
    branch: 'AGILE',
    tier: 1,
    x: 356,
    y: 314,
    angleDeg: 44,
    labelAlign: 'bottom-right',
  },
  {
    id: 'AGILE_2',
    branch: 'AGILE',
    tier: 2,
    x: 425,
    y: 317,
    angleDeg: 28,
    labelAlign: 'bottom-right',
  },
  {
    id: 'AGILE_3',
    branch: 'AGILE',
    tier: 3,
    x: 490,
    y: 292,
    angleDeg: 14,
    labelAlign: 'bottom-right',
  },
] as const;

export function buildCurvedConnectorPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  bendPx: number
): string {
  const mx = (from.x + to.x) * 0.5;
  const my = (from.y + to.y) * 0.5;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = mx + nx * bendPx;
  const cy = my + ny * bendPx;
  return `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
}

export interface EvolutionSpecimenSummary {
  id: string;
  name: string;
  evolutionBranch: EvolutionBranch;
  evolutionTier: EvolutionTier;
  moltCount: number;
  growthProgress?: number;
}

export type ConstellationNodeStatus = 'SPECIMEN_ACTIVE' | 'COLONY_DISCOVERED' | 'READY' | 'LOCKED';

export interface ConstellationNodeViewState {
  nodeId: string;
  branch: ActiveEvolutionBranch;
  tier: ActiveEvolutionTier;
  colonyUnlocked: boolean;
  colonyActiveCount: number;
  specimenUnlocked: boolean;
  status: ConstellationNodeStatus;
}

export function getConstellationNodeViewState(
  nodeId: string,
  stats: EvolutionStats,
  specimen: EvolutionSpecimenSummary | null
): ConstellationNodeViewState {
  const branch = (nodeId.startsWith('ARMORED')
    ? 'ARMORED'
    : nodeId.startsWith('AMPHIBIOUS')
    ? 'AMPHIBIOUS'
    : 'AGILE') as ActiveEvolutionBranch;
  const tier: ActiveEvolutionTier = nodeId.endsWith('_3') ? 3 : nodeId.endsWith('_2') ? 2 : 1;

  const colonyUnlocked = stats.unlockedNodes.includes(nodeId);
  const counts = stats.branchCounts[branch];
  const colonyActiveCount = tier === 1 ? counts.tier1 : tier === 2 ? counts.tier2 : counts.tier3;

  const specimenUnlocked = Boolean(
    specimen && specimen.evolutionBranch === branch && specimen.evolutionTier >= tier
  );

  let status: ConstellationNodeStatus = 'LOCKED';
  if (specimenUnlocked) {
    status = 'SPECIMEN_ACTIVE';
  } else if (colonyUnlocked) {
    status = 'COLONY_DISCOVERED';
  } else if (tier === 1 && specimen && specimen.evolutionTier === 0) {
    status = 'READY';
  } else if (tier === 2 && specimen && specimen.evolutionBranch === branch && specimen.evolutionTier === 1) {
    status = 'READY';
  } else if (tier === 3 && specimen && specimen.evolutionBranch === branch && specimen.evolutionTier === 2) {
    status = 'READY';
  }

  return {
    nodeId,
    branch,
    tier,
    colonyUnlocked,
    colonyActiveCount,
    specimenUnlocked,
    status,
  };
}

export interface MutationCandidateResult {
  crabId: string;
  branch: ActiveEvolutionBranch;
  nextTier: ActiveEvolutionTier;
  isReorient: boolean;
}

/**
 * Selects the best eligible crab and target evolutionary branch when inducing a mutation or re-orienting a branch.
 * Honors explicit crab + branch choices while keeping 0 -> 1 -> 2 -> 3 progression valid.
 */
export function pickMutationCandidate(
  specimens: readonly EvolutionSpecimenSummary[],
  preferredCrabId?: string,
  targetBranch?: ActiveEvolutionBranch,
  fallbackBranchResolver?: (crabId: string) => ActiveEvolutionBranch,
  allowReorient = false
): MutationCandidateResult | null {
  const sorted = [...specimens].sort(
    (a, b) => b.moltCount - a.moltCount || (b.growthProgress ?? 0) - (a.growthProgress ?? 0)
  );
  if (sorted.length === 0) return null;

  const preferred = preferredCrabId ? sorted.find((c) => c.id === preferredCrabId) ?? null : null;

  // Explicit branch re-orientation on an already specialized specimen
  if (
    allowReorient &&
    preferred &&
    targetBranch &&
    preferred.evolutionTier >= 1 &&
    preferred.evolutionBranch !== 'NONE' &&
    preferred.evolutionBranch !== targetBranch
  ) {
    return {
      crabId: preferred.id,
      branch: targetBranch,
      nextTier: preferred.evolutionTier as ActiveEvolutionTier,
      isReorient: true,
    };
  }

  const eligible = sorted.filter((c) => c.evolutionTier < 3);
  if (eligible.length === 0) return null;

  if (targetBranch) {
    // 1. Chosen specimen can advance directly on targetBranch (Tier 0->1 or Tier 1/2->next)
    if (preferred && preferred.evolutionTier < 3 && (preferred.evolutionTier === 0 || preferred.evolutionBranch === targetBranch)) {
      return {
        crabId: preferred.id,
        branch: targetBranch,
        nextTier: (preferred.evolutionTier + 1) as ActiveEvolutionTier,
        isReorient: false,
      };
    }

    // 2. Best eligible specimen already on targetBranch (highest tier < 3 first)
    const sameBranch = eligible
      .filter((c) => c.evolutionBranch === targetBranch && c.evolutionTier < 3)
      .sort((a, b) => b.evolutionTier - a.evolutionTier || b.moltCount - a.moltCount)[0];
    if (sameBranch) {
      return {
        crabId: sameBranch.id,
        branch: targetBranch,
        nextTier: (sameBranch.evolutionTier + 1) as ActiveEvolutionTier,
        isReorient: false,
      };
    }

    // 3. Otherwise any Tier 0 specimen
    const tier0Match = eligible.find((c) => c.evolutionTier === 0);
    if (tier0Match) {
      return {
        crabId: tier0Match.id,
        branch: targetBranch,
        nextTier: 1,
        isReorient: false,
      };
    }
  }

  // Fallback: mutate preferred eligible specimen or top candidate along its own/resolved branch
  const chosen = preferred && preferred.evolutionTier < 3 ? preferred : eligible[0];
  const resolvedBranch: ActiveEvolutionBranch =
    chosen.evolutionBranch !== 'NONE'
      ? chosen.evolutionBranch
      : fallbackBranchResolver
      ? fallbackBranchResolver(chosen.id)
      : 'ARMORED';

  return {
    crabId: chosen.id,
    branch: resolvedBranch,
    nextTier: (chosen.evolutionTier + 1) as ActiveEvolutionTier,
    isReorient: false,
  };
}

export function getBranchAccentHex(branch: ActiveEvolutionBranch): string {
  return EVOLUTION_TREE[branch].nodes[0].accentHex;
}

export function getNodeInfoById(nodeId: string) {
  for (const branchKey of ['ARMORED', 'AMPHIBIOUS', 'AGILE'] as const) {
    const found = EVOLUTION_TREE[branchKey].nodes.find((n) => n.id === nodeId);
    if (found) {
      return { branch: EVOLUTION_TREE[branchKey], node: found };
    }
  }
  return {
    branch: EVOLUTION_TREE.ARMORED,
    node: EVOLUTION_TREE.ARMORED.nodes[0],
  };
}
