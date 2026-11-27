import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_MISSIONS_COUNT,
  advanceDailyMission,
  buildDailyMissionsSnapshot,
  createDailyMissionsState,
  detectDailyMissionProgressEvents,
  formatDailyMissionProgressTitle,
  rolloverDailyMissions,
  sanitizeDailyMissionsState,
} from './dailyMissions';

test('createDailyMissionsState generates 3 unique objectives on Day 1 including Feed and Clean', () => {
  const state = createDailyMissionsState(1);
  assert.equal(state.day, 1);
  assert.equal(state.missions.length, DAILY_MISSIONS_COUNT);

  const kinds = new Set(state.missions.map((m) => m.kind));
  assert.equal(kinds.size, 3);
  assert.equal(kinds.has('FEED_CRABS'), true);
  assert.equal(kinds.has('CLEAN_HABITATS'), true);

  for (const m of state.missions) {
    assert.equal(m.progress, 0);
    assert.equal(m.completed, false);
    assert.ok(m.rewardNacar > 0);
  }
});

test('advanceDailyMission increments progress, clamps at target, and awards Nacar exactly once', () => {
  const initial = createDailyMissionsState(1);

  const step1 = advanceDailyMission(initial, 'CLEAN_HABITATS', 1);
  assert.equal(step1.rewardNacar, 0);
  assert.equal(step1.completedMissions.length, 0);
  assert.equal(step1.next.missions.find((m) => m.kind === 'CLEAN_HABITATS')?.progress, 1);

  const step2 = advanceDailyMission(step1.next, 'CLEAN_HABITATS', 3);
  assert.equal(step2.completedMissions.length, 1);
  assert.equal(step2.rewardNacar, step2.completedMissions[0].rewardNacar);
  const cleanMission = step2.next.missions.find((m) => m.kind === 'CLEAN_HABITATS');
  assert.equal(cleanMission?.progress, 2);
  assert.equal(cleanMission?.completed, true);

  // Subsequent triggers must not double-award Nacar
  const step3 = advanceDailyMission(step2.next, 'CLEAN_HABITATS', 1);
  assert.equal(step3.rewardNacar, 0);
  assert.equal(step3.completedMissions.length, 0);
});

test('rolloverDailyMissions generates 3 fresh objectives when the day advances', () => {
  const day1 = advanceDailyMission(createDailyMissionsState(1), 'CLEAN_HABITATS', 2).next;
  assert.equal(buildDailyMissionsSnapshot(day1).completedCount, 1);

  // Same day does not reset progress
  const stillDay1 = rolloverDailyMissions(day1, 1);
  assert.equal(buildDailyMissionsSnapshot(stillDay1).completedCount, 1);

  // New day generates 3 fresh uncompleted missions
  const day2 = rolloverDailyMissions(day1, 2);
  assert.equal(day2.day, 2);
  assert.equal(day2.missions.length, 3);
  assert.equal(buildDailyMissionsSnapshot(day2).completedCount, 0);
  const day2Kinds = new Set(day2.missions.map((m) => m.kind));
  assert.equal(day2Kinds.size, 3);
});

test('sanitizeDailyMissionsState safely restores valid saves and resets mismatched/corrupt saves', () => {
  const baseDay3 = createDailyMissionsState(3);
  const activeKind = baseDay3.missions[0].kind;
  const valid = advanceDailyMission(baseDay3, activeKind, 1).next;
  const restored = sanitizeDailyMissionsState(JSON.parse(JSON.stringify(valid)), 3);
  assert.equal(restored.day, 3);
  assert.equal(restored.missions.find((m) => m.kind === activeKind)?.progress, 1);

  // Day mismatch regenerates cleanly for current day
  const mismatched = sanitizeDailyMissionsState(valid, 4);
  assert.equal(mismatched.day, 4);
  assert.equal(buildDailyMissionsSnapshot(mismatched).completedCount, 0);

  // Legacy/null save regenerates cleanly
  const legacy = sanitizeDailyMissionsState(null, 5);
  assert.equal(legacy.day, 5);
  assert.equal(legacy.missions.length, 3);
});

test('formatDailyMissionProgressTitle formats inline ratio cleanly', () => {
  assert.equal(
    formatDailyMissionProgressTitle({ title: 'Alimenta 5 cangrejos', progress: 1, target: 5 }),
    'Alimenta 1/5 cangrejos'
  );
  assert.equal(
    formatDailyMissionProgressTitle({ title: 'Limpia 2 hábitats', progress: 2, target: 2 }),
    'Limpia 2/2 hábitats'
  );
  assert.equal(
    formatDailyMissionProgressTitle({ title: 'Objetivo especial', progress: 1, target: 3 }),
    'Objetivo especial (1/3)'
  );
});

test('detectDailyMissionProgressEvents emits incremental and completion events without false triggers', () => {
  const s0 = createDailyMissionsState(1);
  const snap0 = buildDailyMissionsSnapshot(s0);

  // Initial null snapshot emits nothing
  assert.equal(detectDailyMissionProgressEvents(null, snap0).length, 0);

  // Progress 0 -> 1 on FEED_CRABS
  const s1 = advanceDailyMission(s0, 'FEED_CRABS', 1).next;
  const snap1 = buildDailyMissionsSnapshot(s1);
  const ev1 = detectDailyMissionProgressEvents(snap0, snap1);
  assert.equal(ev1.length, 1);
  assert.equal(ev1[0].kind, 'FEED_CRABS');
  assert.equal(ev1[0].label, 'Alimenta 1/5 cangrejos');
  assert.equal(ev1[0].completed, false);

  // Completion 1 -> 5
  const s2 = advanceDailyMission(s1, 'FEED_CRABS', 4).next;
  const snap2 = buildDailyMissionsSnapshot(s2);
  const ev2 = detectDailyMissionProgressEvents(snap1, snap2);
  assert.equal(ev2.length, 1);
  assert.equal(ev2[0].label, 'Alimenta 5/5 cangrejos');
  assert.equal(ev2[0].completed, true);
  assert.equal(ev2[0].rewardNacar, 16);

  // Unchanged snapshot emits nothing
  assert.equal(detectDailyMissionProgressEvents(snap2, snap2).length, 0);

  // Day rollover emits nothing
  const day2Snap = buildDailyMissionsSnapshot(rolloverDailyMissions(s2, 2));
  assert.equal(detectDailyMissionProgressEvents(snap2, day2Snap).length, 0);
});

