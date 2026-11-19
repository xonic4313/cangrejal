import { Lightbulb, X } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  done: (hud: HudSnapshot, ctx: { shopOpened: boolean }) => boolean;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'inspect',
    title: 'Conoce a tu colonia',
    body: 'Con Observar [1], haz clic en un cangrejo. Cada uno tiene nombre, personalidad y comida favorita.',
    done: (h) => h.counters.inspected >= 1,
  },
  {
    id: 'pet',
    title: 'Gánate su confianza',
    body: 'Haz clic otra vez sobre el cangrejo seleccionado para limpiar sus branquias. Sube su vínculo (corazones).',
    done: (h) => h.counters.petted >= 1,
  },
  {
    id: 'carry',
    title: 'Llévalo a la poza',
    body: 'Mantén pulsado sobre un cangrejo y arrástralo. Suéltalo en el agua para que se hidrate. A los tímidos no les gusta mucho…',
    done: (h) => h.counters.carried >= 1,
  },
  {
    id: 'rescue',
    title: 'Rescata al atrapado',
    body: 'Hay una madriguera con anillo ámbar vibrante: la arena seca la selló. Usa Excavar [2] sobre ella.',
    done: (h) => h.rescuedCount >= 1,
  },
  {
    id: 'feed',
    title: 'Alimenta con cariño',
    body: 'Usa Alimentar [3]. Si un cangrejo come tu comida gana vínculo; con su favorita, aún más.',
    done: (h) => h.counters.fed >= 2,
  },
  {
    id: 'balance',
    title: 'Equilibrio de humedad',
    body: 'Rociar [4] hidrata, pero el sustrato empapado y sin oxígeno cría hongos. Excavar airea el suelo y limpia el moho.',
    done: (h) => h.counters.misted >= 1 && h.counters.dug >= 2,
  },
  {
    id: 'shop',
    title: 'Haz crecer el santuario',
    body: 'Abre la Tienda [T] para expandir el recinto y adoptar especies nuevas. Completa los encargos para ganar Perlas.',
    done: (_h, ctx) => ctx.shopOpened,
  },
];

interface TutorialCoachProps {
  stepIndex: number;
  onSkip: () => void;
}

export function TutorialCoach({ stepIndex, onSkip }: TutorialCoachProps) {
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[9.5rem] z-[15] flex justify-center px-4">
      <div className="pointer-events-auto max-w-md rounded-xl bg-[#0E2429]/95 border border-[#FDE68A]/40 px-4 py-3 text-[#F7F1E5] shadow-lg">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-[#FDE68A] shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#FDE68A]">
                {step.title}
                <span className="ml-2 font-mono text-[11px] text-[#E6D5B8]/60">
                  {stepIndex + 1}/{TUTORIAL_STEPS.length}
                </span>
              </div>
              <button
                type="button"
                onClick={onSkip}
                aria-label="Omitir tutorial"
                title="Omitir tutorial"
                className="p-0.5 rounded text-[#E6D5B8]/60 hover:text-[#F7F1E5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#E6D5B8]/90 leading-relaxed">{step.body}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
