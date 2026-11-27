import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTELLATION_CENTER,
  CONSTELLATION_NODES,
  EVOLUTION_REORIENT_COST,
  getColonySynergyMultiplier,
  getColonySynergyPct,
  getConstellationNodeViewState,
  getEvolutionTierCost,
  pickMutationCandidate,
  type EvolutionSpecimenSummary,
} from './evolutionTree';
import type { EvolutionStats } from './types';

const SAMPLE_STATS: EvolutionStats = {
  focus: 'ARMORED',
  unlockedNodes: ['ARMORED_1', 'ARMORED_2'],
  branchCounts: {
    ARMORED: { tier1: 1, tier2: 1, tier3: 0 },
    AMPHIBIOUS: { tier1: 0, tier2: 0, tier3: 0 },
    AGILE: { tier1: 0, tier2: 0, tier3: 0 },
  },
  eligibleForBoost: 3,
  synergyBonusPct: 10,
};

test('CONSTELLATION_NODES forms 9 non-overlapping stars across 3 curved arms', () => {
  assert.equal(CONSTELLATION_NODES.length, 9);
  for (let i = 0; i < CONSTELLATION_NODES.length; i++) {
    const a = CONSTELLATION_NODES[i];
    const distFromCenter = Math.hypot(a.x - CONSTELLATION_CENTER.x, a.y - CONSTELLATION_CENTER.y);
    assert.ok(distFromCenter >= 100, `Node ${a.id} too close to central crab (${distFromCenter.toFixed(1)}px)`);
    for (let j = i + 1; j < CONSTELLATION_NODES.length; j++) {
      const b = CONSTELLATION_NODES[j];
      const sep = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(sep >= 64, `Nodes ${a.id} and ${b.id} overlap (${sep.toFixed(1)}px)`);
    }
  }
});

test('evolution tier costs and colony synergy scale cleanly across 9 nodes', () => {
  assert.equal(getEvolutionTierCost(1), 35);
  assert.equal(getEvolutionTierCost(2), 55);
  assert.equal(getEvolutionTierCost(3), 85);
  assert.equal(EVOLUTION_REORIENT_COST, 40);
  assert.equal(getColonySynergyPct(0), 0);
  assert.equal(getColonySynergyPct(4), 20);
  assert.equal(getColonySynergyPct(9), 45);
  assert.equal(getColonySynergyPct(15), 45);
  assert.equal(getColonySynergyMultiplier(6), 1.3);
});

test('getConstellationNodeViewState supports Tier 1, Tier 2, and Tier 3 progression states', () => {
  const tier2ArmoredCrab: EvolutionSpecimenSummary = {
    id: 'c1',
    name: 'Coral',
    evolutionBranch: 'ARMORED',
    evolutionTier: 2,
    moltCount: 4,
  };
  const freshCrab: EvolutionSpecimenSummary = {
    id: 'c2',
    name: 'Brisa',
    evolutionBranch: 'NONE',
    evolutionTier: 0,
    moltCount: 0,
  };

  assert.equal(getConstellationNodeViewState('ARMORED_1', SAMPLE_STATS, tier2ArmoredCrab).status, 'SPECIMEN_ACTIVE');
  assert.equal(getConstellationNodeViewState('ARMORED_2', SAMPLE_STATS, tier2ArmoredCrab).status, 'SPECIMEN_ACTIVE');
  assert.equal(getConstellationNodeViewState('ARMORED_3', SAMPLE_STATS, tier2ArmoredCrab).status, 'READY');

  assert.equal(getConstellationNodeViewState('ARMORED_2', SAMPLE_STATS, freshCrab).status, 'COLONY_DISCOVERED');
  assert.equal(getConstellationNodeViewState('AGILE_1', SAMPLE_STATS, freshCrab).status, 'READY');
  assert.equal(getConstellationNodeViewState('AGILE_3', SAMPLE_STATS, freshCrab).status, 'LOCKED');
});

test('pickMutationCandidate promotes to Tier 3 and handles explicit branch re-orientation', () => {
  const roster: EvolutionSpecimenSummary[] = [
    { id: 'c1', name: 'Coral', evolutionBranch: 'ARMORED', evolutionTier: 2, moltCount: 4 },
    { id: 'c2', name: 'Brisa', evolutionBranch: 'NONE', evolutionTier: 0, moltCount: 1 },
    { id: 'c3', name: 'Marea', evolutionBranch: 'AGILE', evolutionTier: 3, moltCount: 6 },
  ];

  // Advancing c1 along ARMORED reaches Tier 3
  assert.deepEqual(pickMutationCandidate(roster, 'c1', 'ARMORED'), {
    crabId: 'c1',
    branch: 'ARMORED',
    nextTier: 3,
    isReorient: false,
  });

  // Without allowReorient, selecting AMPHIBIOUS picks c2 (Tier 0) cleanly
  assert.deepEqual(pickMutationCandidate(roster, 'c1', 'AMPHIBIOUS'), {
    crabId: 'c2',
    branch: 'AMPHIBIOUS',
    nextTier: 1,
    isReorient: false,
  });

  // With allowReorient, specialized c3 (Tier 3 AGILE) can re-orient to AMPHIBIOUS Tier 3
  assert.deepEqual(pickMutationCandidate(roster, 'c3', 'AMPHIBIOUS', undefined, true), {
    crabId: 'c3',
    branch: 'AMPHIBIOUS',
    nextTier: 3,
    isReorient: true,
  });

  // All Tier 3 with allowReorient=false returns null
  assert.equal(
    pickMutationCandidate([{ id: 'c3', name: 'Marea', evolutionBranch: 'AGILE', evolutionTier: 3, moltCount: 6 }]),
    null
  );
});
