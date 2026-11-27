import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CloudRain, Compass, Dna, Heart, Sun, Waves, X } from 'lucide-react';
import { motion } from 'motion/react';
import { detectNewSpecialEvents } from '../game/specialEvents';
import type { SpecialEventKind, SpecialEventNotice } from '../game/types';

interface SpecialEventToastProps {
  events: SpecialEventNotice[];
  onAction?: (notice: SpecialEventNotice) => void;
}

interface ActiveSpecialToast extends SpecialEventNotice {
  durationMs: number;
  exiting: boolean;
}

const MAX_VISIBLE_TOASTS = 2;
const EXIT_ANIMATION_MS = 190;

const TOAST_INITIAL = { opacity: 0, y: -14, scale: 0.96 };
const TOAST_VISIBLE = { opacity: 1, y: 0, scale: 1 };
const TOAST_EXITING = { opacity: 0, y: -10, scale: 0.96 };
const TOAST_ENTER_TRANSITION = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };
const TOAST_EXIT_TRANSITION = { duration: 0.18, ease: 'easeOut' as const };
const SHIMMER_INITIAL = { x: '-120%', opacity: 0.7 };
const SHIMMER_ANIMATE = { x: '220%', opacity: 0 };
const SHIMMER_TRANSITION = { duration: 0.85, ease: 'easeOut' as const };
const RING_INITIAL = { scale: 0.8, opacity: 0.75 };
const RING_ANIMATE = { scale: 1.75, opacity: 0 };
const RING_TRANSITION = { duration: 0.75, ease: 'easeOut' as const };
const ICON_INITIAL = { scale: 0.78 };
const ICON_ANIMATE = { scale: [1.16, 0.96, 1] };
const ICON_TRANSITION = { duration: 0.42, ease: 'easeOut' as const };
const BAR_INITIAL = { scaleX: 1 };
const BAR_ANIMATE = { scaleX: 0 };

const EVENT_THEMES: Record<
  SpecialEventKind,
  {
    icon: typeof Waves;
    containerCls: string;
    iconWrapCls: string;
    ringCls: string;
    shimmerCls: string;
    barCls: string;
    eyebrow: string;
    durationMs: number;
  }
> = {
  EXCEPTIONAL_TIDE: {
    icon: Waves,
    containerCls: 'bg-[#092732]/96 border-[#38BDF8]/55 text-[#E0F2FE]',
    iconWrapCls: 'bg-[#0F3F52] text-[#38BDF8]',
    ringCls: 'border-[#38BDF8]',
    shimmerCls: 'via-[#38BDF8]/24',
    barCls: 'bg-[#38BDF8]',
    eyebrow: 'Marea especial',
    durationMs: 5800,
  },
  BIRTH: {
    icon: Heart,
    containerCls: 'bg-[#0B2E27]/96 border-[#86EFAC]/55 text-[#ECFDF5]',
    iconWrapCls: 'bg-[#14473A] text-[#86EFAC]',
    ringCls: 'border-[#86EFAC]',
    shimmerCls: 'via-[#86EFAC]/24',
    barCls: 'bg-[#86EFAC]',
    eyebrow: 'Nacimiento',
    durationMs: 5800,
  },
  STORM: {
    icon: CloudRain,
    containerCls: 'bg-[#0E2434]/96 border-[#93C5FD]/50 text-[#EFF6FF]',
    iconWrapCls: 'bg-[#173A54] text-[#93C5FD]',
    ringCls: 'border-[#93C5FD]',
    shimmerCls: 'via-[#93C5FD]/22',
    barCls: 'bg-[#93C5FD]',
    eyebrow: 'Clima',
    durationMs: 4800,
  },
  HEAT_WAVE: {
    icon: Sun,
    containerCls: 'bg-[#2B1D0C]/96 border-[#FBBF24]/50 text-[#FEF3C7]',
    iconWrapCls: 'bg-[#452D12] text-[#FBBF24]',
    ringCls: 'border-[#FBBF24]',
    shimmerCls: 'via-[#FBBF24]/22',
    barCls: 'bg-[#FBBF24]',
    eyebrow: 'Clima',
    durationMs: 4800,
  },
  COASTAL_SIGHTING: {
    icon: Compass,
    containerCls: 'bg-[#112A30]/96 border-[#FDE68A]/55 text-[#FEFCE8]',
    iconWrapCls: 'bg-[#292713] text-[#FDE68A]',
    ringCls: 'border-[#FDE68A]',
    shimmerCls: 'via-[#FDE68A]/22',
    barCls: 'bg-[#FDE68A]',
    eyebrow: 'Avistamiento',
    durationMs: 5200,
  },
  PREDATOR: {
    icon: AlertTriangle,
    containerCls: 'bg-[#341218]/96 border-[#FCA5A5]/55 text-[#FEE2E2]',
    iconWrapCls: 'bg-[#541D25] text-[#FCA5A5]',
    ringCls: 'border-[#FCA5A5]',
    shimmerCls: 'via-[#FCA5A5]/22',
    barCls: 'bg-[#FCA5A5]',
    eyebrow: 'Alerta costera',
    durationMs: 5000,
  },
  EVOLUTION: {
    icon: Dna,
    containerCls: 'bg-[#191B34]/96 border-[#C4B5FD]/55 text-[#F5F3FF]',
    iconWrapCls: 'bg-[#2B2854] text-[#C4B5FD]',
    ringCls: 'border-[#C4B5FD]',
    shimmerCls: 'via-[#C4B5FD]/24',
    barCls: 'bg-[#C4B5FD]',
    eyebrow: 'Evolución',
    durationMs: 5000,
  },
};

export function SpecialEventToast({ events, onAction }: SpecialEventToastProps) {
  const seenIdsRef = useRef<Set<string>>(new Set());
  const isInitialMountRef = useRef(true);
  const timersRef = useRef<Map<string, number>>(new Map());
  const exitTimersRef = useRef<Map<string, number>>(new Map());
  const [toasts, setToasts] = useState<ActiveSpecialToast[]>([]);

  const startExitToast = (id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setToasts((current) => {
      if (!current.some((item) => item.id === id && !item.exiting)) return current;
      return current.map((item) => (item.id === id ? { ...item, exiting: true } : item));
    });

    if (exitTimersRef.current.has(id)) return;
    const exitId = window.setTimeout(() => {
      exitTimersRef.current.delete(id);
      setToasts((current) => current.filter((item) => item.id !== id));
    }, EXIT_ANIMATION_MS);
    exitTimersRef.current.set(id, exitId);
  };

  useEffect(() => {
    const incoming = detectNewSpecialEvents(
      seenIdsRef.current,
      events,
      isInitialMountRef.current,
      Date.now()
    );
    isInitialMountRef.current = false;
    if (incoming.length === 0) return;

    const prepared: ActiveSpecialToast[] = incoming.map((ev) => ({
      ...ev,
      durationMs: EVENT_THEMES[ev.kind].durationMs,
      exiting: false,
    }));

    setToasts((current) => [...current.filter((t) => !t.exiting), ...prepared].slice(-MAX_VISIBLE_TOASTS));

    for (const item of prepared) {
      const existing = timersRef.current.get(item.id);
      if (existing !== undefined) window.clearTimeout(existing);
      const timerId = window.setTimeout(() => {
        timersRef.current.delete(item.id);
        startExitToast(item.id);
      }, item.durationMs);
      timersRef.current.set(item.id, timerId);
    }
  }, [events]);

  useEffect(() => {
    const timers = timersRef.current;
    const exitTimers = exitTimersRef.current;
    return () => {
      for (const id of timers.values()) {
        window.clearTimeout(id);
      }
      timers.clear();
      for (const id of exitTimers.values()) {
        window.clearTimeout(id);
      }
      exitTimers.clear();
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      data-testid="special-event-toasts"
      className="pointer-events-none flex flex-col items-center gap-2"
    >
      {toasts.map((toast) => {
        const theme = EVENT_THEMES[toast.kind];
        const Icon = theme.icon;

        return (
          <motion.div
            key={toast.id}
            initial={TOAST_INITIAL}
            animate={toast.exiting ? TOAST_EXITING : TOAST_VISIBLE}
            transition={toast.exiting ? TOAST_EXIT_TRANSITION : TOAST_ENTER_TRANSITION}
            className={`${
              toast.exiting ? 'pointer-events-none' : 'pointer-events-auto'
            } relative overflow-hidden flex items-center gap-2.5 rounded-xl border px-3 py-2 shadow-xl w-[min(22rem,calc(100vw-1.5rem))] ${theme.containerCls}`}
          >
            {/* Soft shimmer entrance sweep */}
            <motion.span
              aria-hidden="true"
              initial={SHIMMER_INITIAL}
              animate={SHIMMER_ANIMATE}
              transition={SHIMMER_TRANSITION}
              className={`pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent ${theme.shimmerCls} to-transparent`}
            />

            {/* Animated icon pulse */}
            <span className="relative flex items-center justify-center w-8 h-8 shrink-0">
              <motion.span
                aria-hidden="true"
                initial={RING_INITIAL}
                animate={RING_ANIMATE}
                transition={RING_TRANSITION}
                className={`absolute inset-0 rounded-full border ${theme.ringCls}`}
              />
              <motion.span
                initial={ICON_INITIAL}
                animate={ICON_ANIMATE}
                transition={ICON_TRANSITION}
                className={`relative flex items-center justify-center w-8 h-8 rounded-lg ${theme.iconWrapCls}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
              </motion.span>
            </span>

            <button
              type="button"
              onClick={() => {
                startExitToast(toast.id);
                onAction?.(toast);
              }}
              aria-label={`${theme.eyebrow}: ${toast.title}. ${toast.detail}`}
              className="min-w-0 flex-1 text-left cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[11px] opacity-80 leading-tight">
                <span>{theme.eyebrow}</span>
              </div>
              <div className="text-xs sm:text-sm font-semibold leading-snug truncate">
                {toast.title}
              </div>
              <div className="text-[11px] opacity-80 leading-snug line-clamp-2">
                {toast.detail}
              </div>
            </button>

            <button
              type="button"
              onClick={() => startExitToast(toast.id)}
              aria-label={`Cerrar alerta ${toast.title}`}
              className="flex items-center justify-center w-7 h-7 rounded-lg opacity-65 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Subtle bottom timer progress bar (GPU scaleX, zero layout thrash) */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
              <motion.div
                initial={BAR_INITIAL}
                animate={BAR_ANIMATE}
                transition={{ duration: toast.durationMs / 1000, ease: 'linear' }}
                className={`h-full w-full origin-left ${theme.barCls}`}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
