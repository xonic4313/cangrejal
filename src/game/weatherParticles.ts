import type { HabitatMode, WeatherType } from './types';

export type WeatherParticleEffect = 'CLEAR' | 'RAIN' | 'MIST' | 'FOG' | 'HEAT';

export interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  alpha: number;
  phase: number;
}

export interface WeatherOverlayProfile {
  weather: WeatherType;
  habitat: HabitatMode;
  effect: WeatherParticleEffect;
  particleCount: number;
  fogTint: string;
  fogOpacity: number;
  particleColor: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function wrapCoord(v: number, bound: number): number {
  if (bound <= 0) return 0;
  let next = v % bound;
  if (next < 0) next += bound;
  return next;
}

export function getWeatherOverlayProfile(
  weather: WeatherType,
  habitat: HabitatMode,
  viewportWidth: number,
  viewportHeight: number
): WeatherOverlayProfile {
  const safeW = Math.max(0, viewportWidth);
  const safeH = Math.max(0, viewportHeight);
  const areaRatio = safeW > 0 && safeH > 0 ? clamp((safeW * safeH) / (1280 * 720), 0.35, 1.35) : 0;

  const scaleCount = (min: number, base: number, max: number) => {
    if (areaRatio === 0) return 0;
    return clamp(Math.round(base * areaRatio), min, max);
  };

  if (weather === 'TORMENTA_VERANO') {
    if (habitat === 'BEACH') {
      return {
        weather,
        habitat,
        effect: 'RAIN',
        particleCount: scaleCount(20, 42, 56),
        fogTint: 'rgba(148, 197, 214, 0.16)',
        fogOpacity: 0.14,
        particleColor: '214, 241, 252',
      };
    }
    return {
      weather,
      habitat,
      effect: 'MIST',
      particleCount: scaleCount(16, 30, 42),
      fogTint: 'rgba(207, 236, 247, 0.18)',
      fogOpacity: 0.16,
      particleColor: '224, 244, 252',
    };
  }

  if (weather === 'MAREA_EXCEPCIONAL') {
    return {
      weather,
      habitat,
      effect: 'FOG',
      particleCount: scaleCount(8, 14, 20),
      fogTint: 'rgba(176, 224, 230, 0.22)',
      fogOpacity: 0.22,
      particleColor: '209, 240, 245',
    };
  }

  if (weather === 'OLA_CALOR') {
    return {
      weather,
      habitat,
      effect: 'HEAT',
      particleCount: scaleCount(10, 20, 28),
      fogTint: 'rgba(251, 191, 108, 0.14)',
      fogOpacity: 0.12,
      particleColor: '253, 224, 138',
    };
  }

  return {
    weather,
    habitat,
    effect: 'CLEAR',
    particleCount: scaleCount(5, 8, 12),
    fogTint: 'rgba(226, 244, 247, 0.06)',
    fogOpacity: 0,
    particleColor: '238, 247, 245',
  };
}

export function createWeatherParticles(
  profile: WeatherOverlayProfile,
  viewportWidth: number,
  viewportHeight: number,
  rng: () => number = Math.random
): WeatherParticle[] {
  const width = Math.max(0, viewportWidth);
  const height = Math.max(0, viewportHeight);
  if (width === 0 || height === 0 || profile.particleCount <= 0) {
    return [];
  }

  const particles: WeatherParticle[] = [];
  for (let i = 0; i < profile.particleCount; i++) {
    const u = rng();
    const v = rng();
    const w = rng();
    const p = rng() * Math.PI * 2;

    if (profile.effect === 'RAIN') {
      particles.push({
        x: u * width,
        y: v * height,
        vx: -48 - w * 26,
        vy: 280 + w * 140,
        size: 1.0 + w * 0.5,
        length: 11 + w * 9,
        alpha: 0.22 + w * 0.18,
        phase: p,
      });
    } else if (profile.effect === 'MIST') {
      particles.push({
        x: u * width,
        y: v * height,
        vx: -8 + (w - 0.5) * 14,
        vy: 56 + w * 42,
        size: 1.1 + w * 1.1,
        length: 4 + w * 4,
        alpha: 0.18 + w * 0.18,
        phase: p,
      });
    } else if (profile.effect === 'FOG') {
      particles.push({
        x: u * width,
        y: (0.18 + v * 0.74) * height,
        vx: 14 + w * 18,
        vy: 0,
        size: 58 + w * 76,
        length: 1,
        alpha: 0.045 + w * 0.055,
        phase: p,
      });
    } else if (profile.effect === 'HEAT') {
      particles.push({
        x: u * width,
        y: v * height,
        vx: (w - 0.5) * 14,
        vy: -(18 + w * 22),
        size: 1.4 + w * 1.6,
        length: 1,
        alpha: 0.15 + w * 0.18,
        phase: p,
      });
    } else {
      particles.push({
        x: u * width,
        y: v * height,
        vx: 7 + w * 9,
        vy: -3 + (v - 0.5) * 5,
        size: 1.2 + w * 1.1,
        length: 1,
        alpha: 0.12 + w * 0.12,
        phase: p,
      });
    }
  }

  return particles;
}

export function stepWeatherParticles(
  particles: WeatherParticle[],
  profile: WeatherOverlayProfile,
  viewportWidth: number,
  viewportHeight: number,
  dt: number,
  paused = false
): void {
  if (paused || viewportWidth <= 0 || viewportHeight <= 0 || dt <= 0) {
    return;
  }

  const safeDt = Math.min(dt, 0.05);

  for (const p of particles) {
    p.phase += safeDt * 1.4;

    let dx = p.vx * safeDt;
    let dy = p.vy * safeDt;

    if (profile.effect === 'FOG') {
      dy += Math.sin(p.phase) * 4 * safeDt;
    } else if (profile.effect === 'HEAT' || profile.effect === 'CLEAR') {
      dx += Math.sin(p.phase) * 8 * safeDt;
    }

    p.x = wrapCoord(p.x + dx, viewportWidth);
    p.y = wrapCoord(p.y + dy, viewportHeight);
  }
}
