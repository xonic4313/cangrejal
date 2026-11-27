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
    body: 'Abre Acciones → Tienda [T] para ampliar el recinto o adoptar especies. Revisa Misiones para ganar nácar y Perlas.',
    done: (_h, ctx) => ctx.shopOpened,
  },
];

interface TutorialCoachProps {
  stepIndex: number;
  onSkip: () => void;
  compact?: boolean;
  isTouch?: boolean;
}

const TOUCH_INSTRUCTIONS: Record<string, string> = {
  inspect: 'Selecciona Observar en la barra inferior y toca un cangrejo para conocerlo.',
  pet: 'Toca de nuevo al cangrejo seleccionado para limpiar sus branquias y ganar corazones.',
  carry: 'Mantén el dedo sobre un cangrejo y deslízalo hasta la poza. Suéltalo en el agua.',
  rescue: 'Selecciona Excavar y toca la madriguera con el anillo ámbar para rescatar al atrapado.',
  feed: 'Selecciona Alimentar y toca el suelo cerca de los cangrejos. Su comida favorita mejora el vínculo.',
  balance: 'Usa Rociar para hidratar y Excavar para airear el suelo y limpiar hongos.',
  shop: 'Abre Acciones y entra a Tienda. Completa misiones para ganar nácar y perlas.',
};

export function TutorialCoach({ stepIndex, onSkip, compact = false, isTouch = false }: TutorialCoachProps) {
  const step = TUTORIAL_STEPS[stepIndex];
  if (!step) return null;
  return (
    <div className="pointer-events-none flex justify-center w-full px-1 sm:px-2">
      <div
        className={`pointer-events-auto w-full max-w-[min(27rem,calc(100vw-1.5rem))] rounded-xl bg-[#0E2429]/92 backdrop-blur-sm border border-[#FDE68A]/35 text-[#F7F1E5] shadow-lg ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2 sm:px-3.5 sm:py-2.5'
        }`}
      >
        <div className="flex items-start gap-2">
          <Lightbulb className="w-4 h-4 text-[#FDE68A] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#FDE68A] truncate">
                {step.title}
                <span className="ml-2 font-mono text-[10px] text-[#E6D5B8]/60">
                  {stepIndex + 1}/{TUTORIAL_STEPS.length}
                </span>
              </div>
              <button
                type="button"
                onClick={onSkip}
                aria-label="Omitir tutorial"
                title="Omitir tutorial"
                className="-mr-1 -mt-1 flex items-center justify-center w-7 h-7 rounded-md text-[#E6D5B8]/65 hover:text-[#F7F1E5] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-0.5 text-[11px] text-[#E6D5B8]/88 leading-snug">{isTouch ? TOUCH_INSTRUCTIONS[step.id] ?? step.body : step.body}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
