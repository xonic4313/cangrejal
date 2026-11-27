import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPEDITION_BAITS,
  EXPEDITION_BIOMES,
  createInitialExpeditionState,
  generateCoastalSightingCandidates,
  generateExpeditionCandidates,
  getExpeditionTotalCost,
} from './expedition';

function makeDeterministicRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('createInitialExpeditionState initializes clean idle state', () => {
  const st = createInitialExpeditionState();
  assert.equal(st.status, 'IDLE');
  assert.equal(st.candidates.length, 0);
  assert.equal(st.biomeId, 'MARSH');
  assert.equal(st.baitId, 'NONE');
});

test('getExpeditionTotalCost sums biome and bait prices cleanly', () => {
  assert.equal(getExpeditionTotalCost('MARSH', 'NONE'), 25);
  assert.equal(getExpeditionTotalCost('MARSH', 'ALGAE'), 35);
  assert.equal(getExpeditionTotalCost('REEF', 'FRUIT_CALCIUM'), 90);
  assert.equal(getExpeditionTotalCost('PALM_GROVE', 'FRUIT_CALCIUM'), 135);
});

test('generateExpeditionCandidates returns 3 distinct named candidates with valid bait perks', () => {
  const rng = makeDeterministicRng(42);
  const candidates = generateExpeditionCandidates({
    biomeId: 'REEF',
    baitId: 'FRUIT_CALCIUM',
    discoveredSpecies: new Set(['FIDDLER', 'LAND_RED', 'HERMIT']),
    existingNames: new Set(['Coral', 'Mangle']),
    rng,
  });

  assert.equal(candidates.length, 3);
  const names = new Set(candidates.map((c) => c.name));
  assert.equal(names.size, 3);
  assert.ok(!names.has('Coral') && !names.has('Mangle'));

  const reefPool = new Set(EXPEDITION_BIOMES.REEF.speciesWeights.map((w) => w.species));
  for (const c of candidates) {
    assert.ok(reefPool.has(c.species), `Unexpected species ${c.species} in REEF`);
    assert.ok(c.calcium >= 66 + EXPEDITION_BAITS.FRUIT_CALCIUM.calciumBonus);
    assert.ok(c.growthProgress >= 0.49);
    assert.equal(c.isNewSpecies, true);
  }
});

test('generateCoastalSightingCandidates respects habitat tier gating', () => {
  const rng = makeDeterministicRng(99);
  const early = generateCoastalSightingCandidates({
    habitatTier: 1,
    mapLevel: 1,
    discoveredSpecies: new Set(['FIDDLER', 'LAND_RED', 'HERMIT']),
    existingNames: new Set(),
    rng,
  });
  assert.ok(early.biomeId === 'MARSH' || early.biomeId === 'DUNES');
  assert.equal(early.candidates.length, 3);
});
