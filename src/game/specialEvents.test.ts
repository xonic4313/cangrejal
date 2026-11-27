import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBirthEventNotice,
  createCoastalSightingNotice,
  createEvolutionEventNotice,
  createPredatorEventNotice,
  createWeatherEventNotice,
  detectNewSpecialEvents,
  pushSpecialEventNotice,
} from './specialEvents';

test('createWeatherEventNotice emits distinct notices for special weather and null for DESPEJADO', () => {
  assert.equal(createWeatherEventNotice('DESPEJADO', false, 'w0', 1000), null);

  const tideBeach = createWeatherEventNotice('MAREA_EXCEPCIONAL', false, 'w1', 1000);
  assert.ok(tideBeach);
  assert.equal(tideBeach.kind, 'EXCEPTIONAL_TIDE');
  assert.equal(tideBeach.title, 'Marea excepcional');

  const tideTerrarium = createWeatherEventNotice('MAREA_EXCEPCIONAL', true, 'w2', 1000);
  assert.ok(tideTerrarium);
  assert.equal(tideTerrarium.kind, 'EXCEPTIONAL_TIDE');
  assert.equal(tideTerrarium.title, 'Humedad de pleamar');

  const storm = createWeatherEventNotice('TORMENTA_VERANO', false, 'w3', 1000);
  assert.equal(storm?.kind, 'STORM');

  const heat = createWeatherEventNotice('OLA_CALOR', false, 'w4', 1000);
  assert.equal(heat?.kind, 'HEAT_WAVE');
});

test('createBirthEventNotice, sighting, predator, and evolution notices format cleanly', () => {
  const birth = createBirthEventNotice('Coralito', 'Cangrejo Violinista', true, 'cr_9', 'b1', 2000);
  assert.equal(birth.kind, 'BIRTH');
  assert.equal(birth.actionTarget, 'CRAB');
  assert.equal(birth.targetCrabId, 'cr_9');
  assert.ok(birth.title.includes('Coralito'));

  const sighting = createCoastalSightingNotice('Marisma Baja', 3, true, 's1', 2100);
  assert.equal(sighting.kind, 'COASTAL_SIGHTING');
  assert.equal(sighting.actionTarget, 'EXPEDITION');

  const pred = createPredatorEventNotice('Garza blanca', 'Alga', 'p1', 2200);
  assert.equal(pred.kind, 'PREDATOR');

  const evo = createEvolutionEventNotice('Delta', 'Bastión Nacarado', 3, 'e1', 2300);
  assert.equal(evo.kind, 'EVOLUTION');
  assert.equal(evo.actionTarget, 'EVOLUTION');
  assert.ok(evo.title.includes('Ápice evolutivo'));
});

test('pushSpecialEventNotice enforces ring buffer limit and deduplicates by id', () => {
  let queue = [] as ReturnType<typeof createBirthEventNotice>[];
  for (let i = 0; i < 6; i++) {
    queue = pushSpecialEventNotice(
      queue,
      createBirthEventNotice(`Cría ${i}`, 'Violinista', false, `c_${i}`, `ev_${i}`, 1000 + i),
      4
    );
  }
  assert.equal(queue.length, 4);
  assert.deepEqual(
    queue.map((item) => item.id),
    ['ev_2', 'ev_3', 'ev_4', 'ev_5']
  );
});

test('detectNewSpecialEvents emits fresh events on mount, skips stale mount history, and never double-fires', () => {
  const seen = new Set<string>();
  const stale = createWeatherEventNotice('MAREA_EXCEPCIONAL', false, 'ev_old', 1000)!;
  const fresh = createBirthEventNotice('Marea', 'Ermitaño', false, 'c1', 'ev_fresh', 9000);

  const initial = detectNewSpecialEvents(seen, [stale, fresh], true, 10000, 3500);
  assert.deepEqual(
    initial.map((e) => e.id),
    ['ev_fresh']
  );

  // Subsequent check with same list emits nothing
  const second = detectNewSpecialEvents(seen, [stale, fresh], false, 10500, 3500);
  assert.equal(second.length, 0);

  // New event added after mount emits immediately regardless of age
  const later = createWeatherEventNotice('MAREA_EXCEPCIONAL', false, 'ev_tide', 11000)!;
  const third = detectNewSpecialEvents(seen, [stale, fresh, later], false, 11100, 3500);
  assert.deepEqual(
    third.map((e) => e.id),
    ['ev_tide']
  );
});
