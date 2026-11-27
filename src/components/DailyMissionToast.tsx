import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  detectDailyMissionProgressEvents,
  type DailyMissionProgressEvent,
} from '../game/dailyMissions';
import type { DailyMissionsSnapshot } from '../game/types';

interface DailyMissionToastProps {
  dailyMissions: DailyMissionsSnapshot;
  onInspectMissions?: () => void;
}

interface ActiveToast extends DailyMissionProgressEvent {
  updatedAt: number;
}

const PROGRESS_DISPLAY_MS = 2800;
const COMPLETED_DISPLAY_MS = 3500;
const MAX_VISIBLE_TOASTS = 2;

export function DailyMissionToast({ dailyMissions, onInspectMissions }: DailyMissionToastProps) {
  const prevSnapshotRef = useRef<DailyMissionsSnapshot | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());
  const [toasts, setToasts] = useState<ActiveToast[]>([]);

  useEffect(() => {
    const prev = prevSnapshotRef.current;
    prevSnapshotRef.current = dailyMissions;
    if (!prev) return;

    const events = detectDailyMissionProgressEvents(prev, dailyMissions);
    if (events.length === 0) return;

    const now = Date.now();
    setToasts((current) => {
      const next = [...current];
      for (const ev of events) {
        const idx = next.findIndex((item) => item.missionId === ev.missionId);
        const entry: ActiveToast = { ...ev, updatedAt: now };
        if (idx >= 0) {
          next[idx] = entry;
        } else {
          next.push(entry);
        }
      }
      return next.slice(-MAX_VISIBLE_TOASTS);
    });

    for (const ev of events) {
      const existingTimer = timersRef.current.get(ev.missionId);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }
      const duration = ev.completed ? COMPLETED_DISPLAY_MS : PROGRESS_DISPLAY_MS;
      const timerId = window.setTimeout(() => {
        timersRef.current.delete(ev.missionId);
        setToasts((current) => current.filter((item) => item.missionId !== ev.missionId));
      }, duration);
      timersRef.current.set(ev.missionId, timerId);
    }
  }, [dailyMissions]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers.values()) {
        window.clearTimeout(id);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = (missionId: string) => {
    const timer = timersRef.current.get(missionId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(missionId);
    }
    setToasts((current) => current.filter((item) => item.missionId !== missionId));
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none flex flex-col items-center gap-1.5"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const pct = Math.min(100, Math.max(0, Math.round((toast.progress / toast.target) * 100)));
          const prevPct = Math.min(100, Math.max(0, Math.round((toast.previousProgress / toast.target) * 100)));

          return (
            <motion.button
              key={toast.missionId}
              type="button"
              layout
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 430, damping: 26 }}
              onClick={() => {
                dismissToast(toast.missionId);
                onInspectMissions?.();
              }}
              title="Ver misiones diarias"
              aria-label={`Progreso de misión diaria: ${toast.label}`}
              className={`pointer-events-auto relative overflow-hidden flex items-center gap-2.5 rounded-xl px-3 py-1.5 shadow-lg backdrop-blur-md border cursor-pointer max-w-[min(19.5rem,calc(100vw-1.5rem))] text-left ${
                toast.completed
                  ? 'bg-[#0F322E]/94 border-[#4ADE80]/50 text-[#ECFDF5]'
                  : 'bg-[#0E2429]/92 border-[#67E8F9]/35 text-[#F7F1E5]'
              }`}
            >
              {/* Shimmer attention sweep triggered on every progress increment */}
              <motion.span
                key={`sweep-${toast.missionId}-${toast.progress}`}
                aria-hidden="true"
                initial={{ x: '-115%', opacity: 0.65 }}
                animate={{ x: '215%', opacity: 0 }}
                transition={{ duration: 0.72, ease: 'easeOut' }}
                className={`pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 ${
                  toast.completed
                    ? 'bg-gradient-to-r from-transparent via-[#4ADE80]/28 to-transparent'
                    : 'bg-gradient-to-r from-transparent via-[#67E8F9]/22 to-transparent'
                }`}
              />

              {/* Animated icon with ripple ping to draw attention */}
              <span className="relative flex items-center justify-center w-6 h-6 shrink-0">
                <motion.span
                  key={`ping-${toast.missionId}-${toast.progress}`}
                  aria-hidden="true"
                  initial={{ scale: 0.85, opacity: 0.7 }}
                  animate={{ scale: 1.85, opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className={`absolute inset-0 rounded-full border ${
                    toast.completed ? 'border-[#4ADE80]' : 'border-[#67E8F9]'
                  }`}
                />
                <motion.span
                  key={`icon-${toast.missionId}-${toast.progress}`}
                  initial={{ scale: 0.72, rotate: -10 }}
                  animate={{ scale: [1.24, 0.95, 1], rotate: [8, -4, 0] }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className={`relative flex items-center justify-center w-6 h-6 rounded-lg ${
                    toast.completed ? 'bg-[#14532D]/80 text-[#4ADE80]' : 'bg-[#153942] text-[#67E8F9]'
                  }`}
                >
                  {toast.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
                </motion.span>
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold truncate">{toast.label}</span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-semibold px-1.5 py-px rounded shrink-0 ${
                      toast.completed
                        ? 'bg-[#14532D]/80 text-[#86EFAC]'
                        : 'bg-[#163B43] text-[#67E8F9]'
                    }`}
                  >
                    {toast.completed ? `✓ +${toast.rewardNacar}n` : `${toast.progress}/${toast.target}`}
                  </span>
                </div>

                {/* Animated bottom progress bar */}
                <div className="mt-1 h-1 w-full rounded-full bg-[#1C3D45] overflow-hidden">
                  <motion.div
                    initial={{ width: `${prevPct}%` }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.38, ease: 'easeOut' }}
                    className={`h-full rounded-full ${toast.completed ? 'bg-[#4ADE80]' : 'bg-[#67E8F9]'}`}
                  />
                </div>
              </div>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
