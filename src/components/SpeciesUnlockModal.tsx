import { Gem, Sparkles } from 'lucide-react';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { CrabSpecies } from '../game/types';

interface SpeciesUnlockModalProps {
  species: CrabSpecies;
  onClose: () => void;
}

export function SpeciesUnlockModal({ species, onClose }: SpeciesUnlockModalProps) {
  const info = SPECIES_GUIDE[species];
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08171A]/80 safe-pad">
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border p-5 sm:p-6 md:p-7 text-[#F7F1E5]"
        style={{ borderColor: `${info.accentHex}88` }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: info.accentHex }}>
          <Sparkles className="w-4 h-4 shrink-0" /> Nueva especie descubierta · {info.rarity}
        </div>
        <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">{info.commonName}</h2>
        <div className="text-sm italic text-[#E6D5B8]/75">{info.scientificName}</div>
        <p className="mt-3 text-sm text-[#E6D5B8]/90 leading-relaxed">{info.story}</p>

        <div className="mt-4 space-y-2">
          {info.curiosities.map((c, i) => (
            <div key={i} className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/12 px-3 py-2 text-xs text-[#E6D5B8]/90 leading-relaxed">
              <span className="font-semibold" style={{ color: info.accentHex }}>
                Dato {i + 1}:
              </span>{' '}
              {c}
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs text-[#E6D5B8]/85">
          <div>
            <span className="font-semibold text-[#F7F1E5]">Dieta:</span> {info.diet}
          </div>
          <div>
            <span className="font-semibold text-[#F7F1E5]">Hábitat:</span> {info.habitatOrigin}
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F9A8D4]">
            <Gem className="w-4 h-4 shrink-0" /> +{info.pearlReward} Perlas por descubrimiento
          </span>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] font-semibold text-sm cursor-pointer"
          >
            ¡Bienvenido!
          </button>
        </div>
      </div>
    </div>
  );
}
