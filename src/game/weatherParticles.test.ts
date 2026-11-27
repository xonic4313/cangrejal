import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWeatherParticles,
  getWeatherOverlayProfile,
  stepWeatherParticles,
} from './weatherParticles';

test('getWeatherOverlayProfile maps every weather and habitat pair to distinct effects', () => {
  const beachRain = getWeatherOverlayProfile('TORMENTA_VERANO', 'BEACH', 1440, 900);
  assert.equal(beachRain.effect, 'RAIN');
  assert.ok(beachRain.particleCount >= 20);

  const terrariumMist = getWeatherOverlayProfile('TORMENTA_VERANO', 'TERRARIUM', 1440, 900);
  assert.equal(terrariumMist.effect, 'MIST');
  assert.ok(terrariumMist.particleCount >= 16);

  const fog = getWeatherOverlayProfile('MAREA_EXCEPCIONAL', 'BEACH', 1440, 900);
  assert.equal(fog.effect, 'FOG');
  assert.ok(fog.fogOpacity > 0.15);

  const heat = getWeatherOverlayProfile('OLA_CALOR', 'TERRARIUM', 1440, 900);
  assert.equal(heat.effect, 'HEAT');

  const clear = getWeatherOverlayProfile('DESPEJADO', 'TERRARIUM', 1440, 900);
  assert.equal(clear.effect, 'CLEAR');
  assert.equal(clear.fogOpacity, 0);
});

test('getWeatherOverlayProfile scales counts down cleanly for mobile viewports and handles zero size', () => {
  const desktop = getWeatherOverlayProfile('TORMENTA_VERANO', 'BEACH', 1440, 900);
  const mobile = getWeatherOverlayProfile('TORMENTA_VERANO', 'BEACH', 390, 844);
  assert.ok(mobile.particleCount < desktop.particleCount);
  assert.ok(mobile.particleCount >= 20);

  const empty = getWeatherOverlayProfile('TORMENTA_VERANO', 'BEACH', 0, 0);
  assert.equal(empty.particleCount, 0);
});

test('createWeatherParticles and stepWeatherParticles stay strictly within viewport bounds', () => {
  const width = 390;
  const height = 844;
  const profile = getWeatherOverlayProfile('TORMENTA_VERANO', 'BEACH', width, height);
  const particles = createWeatherParticles(profile, width, height);
  assert.equal(particles.length, profile.particleCount);

  for (const p of particles) {
    assert.ok(p.x >= 0 && p.x <= width);
    assert.ok(p.y >= 0 && p.y <= height);
  }

  for (let i = 0; i < 120; i++) {
    stepWeatherParticles(particles, profile, width, height, 0.03, false);
  }

  for (const p of particles) {
    assert.ok(p.x >= 0 && p.x < width);
    assert.ok(p.y >= 0 && p.y < height);
  }
});

test('stepWeatherParticles freezes motion while paused and advances fog horizontally when active', () => {
  const width = 1280;
  const height = 800;
  const profile = getWeatherOverlayProfile('MAREA_EXCEPCIONAL', 'BEACH', width, height);
  const particles = createWeatherParticles(profile, width, height, () => 0.4);
  const initialX = particles[0].x;

  stepWeatherParticles(particles, profile, width, height, 0.05, true);
  assert.equal(particles[0].x, initialX);

  stepWeatherParticles(particles, profile, width, height, 0.05, false);
  assert.notEqual(particles[0].x, initialX);
});
