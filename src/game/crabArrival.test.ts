import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArrivalVisualState,
  computeLocatePingVisual,
  getArrivalRingColor,
  pickWildArrivalSpecies,
  planSpeciesPurchaseDistribution,
  selectArrivalSpot,
  shouldTriggerWildArrival,
} from './crabArrival';

test('computeArrivalVisualState stays hidden during stagger delay then animates scale, alpha, hop, and ring cleanly', () => {
  const delayed = computeArrivalVisualState(1.1, 1.1, 0.3);
  assert.equal(delayed.active, true);
  assert.equal(delayed.alpha, 0);
  assert.equal(delayed.scale, 0);

  const mid = computeArrivalVisualState(0.55, 1.1, 0);
  assert.equal(mid.active, true);
  assert.equal(mid.alpha, 1);
  assert.ok(mid.scale > 0.8 && mid.scale <= 1.07);
  assert.ok(mid.hopHeight > 10);
  assert.ok(mid.ringRadius > 20);
  assert.ok(mid.ringAlpha > 0 && mid.ringAlpha < 0.85);

  const done = computeArrivalVisualState(0, 1.1, 0);
  assert.equal(done.active, false);
  assert.equal(done.scale, 1);
  assert.equal(done.alpha, 1);
  assert.equal(done.hopHeight, 0);
});

test('planSpeciesPurchaseDistribution splits pairs gracefully between active and secondary habitat', () => {
  assert.deepEqual(planSpeciesPurchaseDistribution(2, 5, 6, 12), {
    ok: true,
    activeCountToSpawn: 2,
    otherCountToSpawn: 0,
  });

  // 1 slot left in Terrarium, room in Beach -> 1 here + 1 in Beach
  assert.deepEqual(planSpeciesPurchaseDistribution(4, 5, 6, 12), {
    ok: true,
    activeCountToSpawn: 1,
    otherCountToSpawn: 1,
  });

  // Terrarium full, Beach has room -> 2 in Beach
  assert.deepEqual(planSpeciesPurchaseDistribution(5, 5, 6, 12), {
    ok: true,
    activeCountToSpawn: 0,
    otherCountToSpawn: 2,
  });

  // Both full -> blocked cleanly
  assert.deepEqual(planSpeciesPurchaseDistribution(5, 5, 11, 12), {
    ok: false,
    activeCountToSpawn: 0,
    otherCountToSpawn: 0,
  });
});

test('shouldTriggerWildArrival enforces health, population cap, predator safety, and timer', () => {
  assert.equal(
    shouldTriggerWildArrival({
      wildArrivalTimer: 0,
      crabCount: 4,
      maxPopulation: 5,
      ecosystemHealth: 75,
      predatorActive: false,
      paused: false,
    }),
    true
  );

  // Blocked when full
  assert.equal(
    shouldTriggerWildArrival({
      wildArrivalTimer: 0,
      crabCount: 5,
      maxPopulation: 5,
      ecosystemHealth: 90,
      predatorActive: false,
      paused: false,
    }),
    false
  );

  // Blocked when ecosystem health is poor or predator active
  assert.equal(
    shouldTriggerWildArrival({
      wildArrivalTimer: 0,
      crabCount: 3,
      maxPopulation: 5,
      ecosystemHealth: 45,
      predatorActive: false,
      paused: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerWildArrival({
      wildArrivalTimer: 0,
      crabCount: 3,
      maxPopulation: 5,
      ecosystemHealth: 85,
      predatorActive: true,
      paused: false,
    }),
    false
  );
});

test('selectArrivalSpot picks shoreline spawn when preferWaterEdge is true and gives valid inland walk target', () => {
  let seed = 1;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const plan = selectArrivalSpot({
    bounds: { minX: 200, maxX: 900, minY: 150, maxY: 550 },
    existingPoints: [{ x: 300, y: 300 }],
    isValidLand: (x) => x < 720,
    isShallowShore: (x) => x >= 725 && x <= 775,
    preferWaterEdge: true,
    rng,
  });

  assert.equal(plan.fromWater, true);
  assert.ok(plan.spawnX >= 725 && plan.spawnX <= 775);
  assert.ok(plan.targetX < 720);
});

test('getArrivalRingColor and pickWildArrivalSpecies return valid domain values', () => {
  assert.equal(getArrivalRingColor('PURCHASE'), '#FDE68A');
  assert.equal(getArrivalRingColor('WILD_TIDE'), '#67E8F9');
  const sp = pickWildArrivalSpecies(3, 2, new Set(['FIDDLER', 'DECORATOR']), () => 0.99);
  assert.equal(sp, 'DECORATOR');
});

test('computeLocatePingVisual keeps radius positive across 1.8s and 2.0s ping lifetimes', () => {
  const frame1Wild = computeLocatePingVisual(1.9833, 2.0);
  assert.ok(frame1Wild.radius >= 14, `Expected radius >= 14, got ${frame1Wild.radius}`);
  assert.ok(frame1Wild.alpha >= 0 && frame1Wild.alpha <= 1);

  const oversizedLife = computeLocatePingVisual(2.5, 2.0);
  assert.equal(oversizedLife.radius, 14);
  assert.equal(oversizedLife.alpha, 1);

  const ending = computeLocatePingVisual(0, 2.0);
  assert.equal(ending.radius, 74);
  assert.equal(ending.alpha, 0);
});
