import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTutorialStep } from './playerPreferences';

test('tutorial restores valid integer progress and a completed tutorial', () => {
  assert.equal(parseTutorialStep('3', 7), 3);
  assert.equal(parseTutorialStep('7', 7), 7);
});

test('invalid or missing local tutorial data restarts onboarding safely', () => {
  for (const value of [null, '', '-1', '1.5', 'Infinity', 'abc', '8']) {
    assert.equal(parseTutorialStep(value, 7), 0);
  }
});
