import { useState } from 'react';
import { Dna, X } from 'lucide-react';
import { EVOLUTION_TREE } from '../game/speciesInfo';
import type { EvolutionFocus, HudSnapshot } from '../game/types';

interface EvolutionModalProps {
  hud: HudSnapshot;
  onSetFocus: (focus: EvolutionFocus) => void;
  onBoostMutation: () => { ok: boolean; message: string };
  onClose: () => void;
}

const FOCUS_OPTIONS: { id: EvolutionFocus; label: string }[] = [
  { id: 'AUTO', label: 'Natural' },
  { id: 'ARMORED', label: 'Coraza' },
  { id: 'AMPHIBIOUS', label: 'Branquial' },
  { id: 'AGILE', label: 'Ágil' },
];

const BRANCH_KEYS = ['ARMORED', 'AMPHIBIOUS', 'AGILE'] as const;

export function EvolutionModal({ hud, onSetFocus, onBoostMutation, onClose }: EvolutionModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const stats = hud.evolutionStats;

  const handleBoost = () => {
    const res = onBoostMutation();
    setFeedback(res.message);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end pointer-events-none">
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar evolución"
        className="hidden sm:block pointer-events-auto flex-1 bg-transparent cursor-default"
      />

      <aside
        aria-label="Árbol evolutivo y mutaciones"
        className="pointer-events-auto w-full sm:max-w-lg h-full flex flex-col bg-[#0F2D33]/96 backdrop-blur-md sm:border-l border-[#E6D5B8]/20 text-[#F7F1E5] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pb-3.5 border-b border-[#E6D5B8]/14 safe-drawer-pad-top">
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-[#F7F1E5]">
              Árbol evolutivo
            </h2>
            <p className="mt-0.5 text-xs text-[#E6D5B8]/80 leading-relaxed">
              Los cangrejos mutan al completar 2 y 4 mudas exitosas, o puedes inducir una mutación en vivo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar árbol evolutivo"
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 bg-[#0C252A]/90 border-b border-[#E6D5B8]/12 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#E6D5B8]/75 mr-1">Enfoque:</span>
            {FOCUS_OPTIONS.map((opt) => {
              const active = stats.focus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetFocus(opt.id)}
                  className={`px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D95D39] text-[#FFFDF9]'
                      : 'text-[#E6D5B8]/85 hover:bg-[#173E46] hover:text-[#F7F1E5]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={hud.nacar < 35 || stats.eligibleForBoost === 0}
            onClick={handleBoost}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-colors text-center ${
              hud.nacar < 35 || stats.eligibleForBoost === 0
                ? 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                : 'bg-[#1D4E56] hover:bg-[#25626C] border border-[#E6D5B8]/25 text-[#FDE68A] cursor-pointer'
            }`}
          >
            <Dna className="w-4 h-4 shrink-0" />
            <span>Inducir mutación · 35 nácar ({hud.nacar} disponibles)</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 safe-drawer-pad-bottom">
          {feedback && (
            <div className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/20 px-3.5 py-2 text-xs text-[#FDE68A]">
              {feedback}
            </div>
          )}

          {BRANCH_KEYS.map((bKey) => {
            const branch = EVOLUTION_TREE[bKey];
            const counts = stats.branchCounts[bKey];
            const isFocused = stats.focus === bKey;

            return (
              <div
                key={bKey}
                className={`rounded-xl bg-[#14373E] border p-3.5 flex flex-col gap-2.5 ${
                  isFocused ? 'border-[#D95D39]/80' : 'border-[#E6D5B8]/16'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#F7F1E5]">{branch.name}</h3>
                    {isFocused && <span className="text-[11px] font-semibold text-[#FDE68A]">Enfoque activo</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-[#E6D5B8]/80">{branch.focusDesc}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E6D5B8]/12">
                  {branch.nodes.map((node) => {
                    const unlocked = stats.unlockedNodes.includes(node.id);
                    const activeCount = node.tier === 1 ? counts.tier1 : counts.tier2;
                    return (
                      <div
                        key={node.id}
                        className={`rounded-lg p-3 border ${
                          unlocked
                            ? 'bg-[#0E2A30] border-[#E6D5B8]/25'
                            : 'bg-[#0C2328]/70 border-[#E6D5B8]/10 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono tabular-nums text-[#E6D5B8]/75">
                            Nivel {node.tier} · {node.moltsRequired} mudas
                          </span>
                          <span
                            className="font-mono tabular-nums font-semibold"
                            style={{ color: unlocked ? node.accentHex : '#94A3B8' }}
                          >
                            {activeCount > 0 ? `${activeCount} activos` : unlocked ? 'Descubierta' : 'Bloqueada'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#F7F1E5]">{node.title}</div>
                        <p className="mt-0.5 text-xs text-[#E6D5B8]/82 leading-relaxed">{node.visualDesc}</p>
                        <p className="mt-1 text-xs font-medium text-[#86EFAC] leading-relaxed">{node.survivalEffect}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
