import { useEffect, useMemo, useRef, useState } from 'react';
import type { HabitatMode, WeatherType } from '../game/types';
import {
  createWeatherParticles,
  getWeatherOverlayProfile,
  stepWeatherParticles,
  type WeatherParticle,
} from '../game/weatherParticles';

interface WeatherOverlayProps {
  weather: WeatherType;
  activeHabitat: HabitatMode;
  paused: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function WeatherOverlay({
  weather,
  activeHabitat,
  paused,
  viewportWidth,
  viewportHeight,
}: WeatherOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<WeatherParticle[]>([]);
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const profile = useMemo(
    () => getWeatherOverlayProfile(weather, activeHabitat, viewportWidth, viewportHeight),
    [weather, activeHabitat, viewportWidth, viewportHeight]
  );

  useEffect(() => {
    particlesRef.current = createWeatherParticles(profile, viewportWidth, viewportHeight);
  }, [profile, viewportWidth, viewportHeight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = Math.max(0, Math.round(viewportWidth));
    const height = Math.max(0, Math.round(viewportHeight));
    if (width === 0 || height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      if (particles.length === 0) return;

      if (profile.effect === 'RAIN') {
        ctx.lineCap = 'round';
        for (const p of particles) {
          ctx.strokeStyle = `rgba(${profile.particleColor}, ${p.alpha.toFixed(3)})`;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.length * 0.2, p.y + p.length);
          ctx.stroke();
        }
      } else if (profile.effect === 'MIST') {
        ctx.lineCap = 'round';
        for (const p of particles) {
          ctx.strokeStyle = `rgba(${profile.particleColor}, ${p.alpha.toFixed(3)})`;
          ctx.lineWidth = p.size * 0.75;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 0.5, p.y + p.length);
          ctx.stroke();
        }
      } else if (profile.effect === 'FOG') {
        for (const p of particles) {
          const rx = p.size * 1.45;
          const ry = p.size * 0.55;
          const grad = ctx.createRadialGradient(p.x, p.y, ry * 0.1, p.x, p.y, rx);
          grad.addColorStop(0, `rgba(${profile.particleColor}, ${p.alpha.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${profile.particleColor}, ${(p.alpha * 0.45).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${profile.particleColor}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (const p of particles) {
          ctx.fillStyle = `rgba(${profile.particleColor}, ${p.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    drawFrame();
    if (paused || reducedMotion) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;
      stepWeatherParticles(particlesRef.current, profile, width, height, dt, paused);
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [profile, viewportWidth, viewportHeight, paused, reducedMotion]);

  const edgeGradientStyle = useMemo(() => {
    if (profile.fogOpacity <= 0) return undefined;
    if (profile.effect === 'HEAT') {
      return {
        background: `radial-gradient(circle at 50% 0%, ${profile.fogTint}, transparent 68%)`,
      };
    }
    return {
      background: `linear-gradient(180deg, ${profile.fogTint} 0%, transparent 26%, transparent 74%, ${profile.fogTint} 100%)`,
    };
  }, [profile]);

  return (
    <div
      aria-hidden="true"
      data-testid="weather-overlay"
      data-weather={weather}
      data-habitat={activeHabitat}
      data-effect={profile.effect}
      data-particles={profile.particleCount}
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden select-none"
    >
      {edgeGradientStyle && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={edgeGradientStyle}
        />
      )}
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
      />
    </div>
  );
}
