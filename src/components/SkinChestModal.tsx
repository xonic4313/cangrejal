import { useEffect, useState } from 'react';
import { Gem, PackageOpen, Sparkles, X } from 'lucide-react';
import { CRAB_GLAZES, RARITY_META } from '../game/crabTraits';
import { TERRARIUM_STYLES } from '../game/speciesInfo';
import type { CrabAccessory, CrabAura, HudSnapshot, TerrariumStyleId } from '../game/types';
import { CrabAvatar } from './CrabAvatar';

interface SkinChestModalProps {
  hud: HudSnapshot;
  onOpenChest: (payment: 'FREE' | 'NACAR' | 'PERLAS') => { ok: boolean; message: string };
  onApplyNow: () => void;
  onDismiss: () => void;
}

const CATEGORY_TITLES: Record<string, string> = {
  GLAZE: 'Piel / Matiz nacarado',
  ACCESSORY: 'Ropa y adorno',
  AURA: 'Aura mística',
  TERRARIUM: 'Nuevo terrario',
  JACKPOT: 'Colección completa',
};

export function SkinChestModal({ hud, onOpenChest, onApplyNow, onDismiss }: SkinChestModalProps) {
  const { inventory } = hud;
  const reward = inventory.pendingChestReward;
  const [revealing, setRevealing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!reward) {
      setRevealing(false);
      return;
    }
    setRevealing(true);
    const t = window.setTimeout(() => setRevealing(false), 380);
    return () => window.clearTimeout(t);
  }, [reward?.id]);

  const handleOpen = (payment: 'FREE' | 'NACAR' | 'PERLAS') => {
    setFeedback(null);
    const res = onOpenChest(payment);
    if (!res.ok) setFeedback(res.message);
  };

  const rarity = reward ? RARITY_META[reward.rarity] : null;
  const progressPct =
    inventory.totalCosmeticsPool > 0
      ? Math.round((inventory.totalUnlockedCosmetics / inventory.totalCosmeticsPool) * 100)
      : 100;

  const previewCrabSpecies = hud.selectedInspect?.crab?.species ?? hud.unlockedSpecies[0] ?? 'FIDDLER';
  const rewardTerrarium =
    reward?.category === 'TERRARIUM' ? TERRARIUM_STYLES[reward.itemId as TerrariumStyleId] : null;
  const rewardGlazeHex =
    reward?.category === 'GLAZE' ? CRAB_GLAZES.find((g) => g.id === reward.itemId)?.hex ?? null : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061418]/78 backdrop-blur-sm p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cofre de estilo del santuario"
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#0F2D33] border border-[#FDE68A]/35 p-4 sm:p-5 text-[#F7F1E5] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#FDE68A]">
              Cofre del Santuario
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F7F1E5]">
              {reward ? (revealing ? 'Abriendo cofre...' : '¡Tesoro desbloqueado!') : 'Desbloquea pieles y ropa'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar cofre"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Collection progress */}
        <div className="mt-3 rounded-lg bg-[#0C252A] border border-[#E6D5B8]/14 px-3 py-2">
          <div className="flex items-center justify-between text-[11px] text-[#E6D5B8]/80">
            <span>Colección desbloqueada</span>
            <span className="font-mono tabular-nums font-semibold text-[#FDE68A]">
              {inventory.totalUnlockedCosmetics}/{inventory.totalCosmeticsPool} ({progressPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#1C3D45] overflow-hidden">
            <div className="h-full bg-[#FDE68A] transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {feedback && (
          <div className="mt-3 rounded-lg bg-[#3B1D1D] border border-[#FCA5A5]/35 px-3 py-2 text-xs text-[#FCA5A5]">
            {feedback}
          </div>
        )}

        {/* Interactive Chest Stage */}
        {!reward ? (
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center w-36 h-32 rounded-2xl bg-[#091A1E] border border-[#FDE68A]/30 shadow-inner">
              <div
                className="absolute inset-3 rounded-xl opacity-35 blur-md"
                style={{ background: 'radial-gradient(circle, #FDE68A 0%, transparent 70%)' }}
              />
              <svg viewBox="0 0 96 84" className="relative w-28 h-24" aria-hidden="true">
                {/* Chest base */}
                <rect x="16" y="38" width="64" height="34" rx="5" fill="#92400E" stroke="#451A03" strokeWidth="2.5" />
                <rect x="22" y="38" width="6" height="34" fill="#FBBF24" opacity="0.85" />
                <rect x="68" y="38" width="6" height="34" fill="#FBBF24" opacity="0.85" />
                {/* Chest lid */}
                <path
                  d="M14 38 C14 20, 82 20, 82 38 Z"
                  fill="#B45309"
                  stroke="#451A03"
                  strokeWidth="2.5"
                />
                <path d="M22 26 L28 24 L28 38 L22 38 Z" fill="#FDE68A" opacity="0.85" />
                <path d="M68 24 L74 26 L74 38 L68 38 Z" fill="#FDE68A" opacity="0.85" />
                {/* Lock */}
                <rect x="42" y="33" width="12" height="14" rx="3" fill="#FDE68A" stroke="#78350F" strokeWidth="2" />
                <circle cx="48" cy="40" r="2.2" fill="#78350F" />
                {/* Sparkles */}
                <circle cx="14" cy="18" r="2.2" fill="#FDE68A" />
                <circle cx="82" cy="16" r="2" fill="#67E8F9" />
                <circle cx="48" cy="11" r="2.4" fill="#F9A8D4" />
              </svg>
            </div>

            <p className="mt-3 text-xs text-[#E6D5B8]/85 leading-relaxed">
              Cada cofre revela al azar un objeto nuevo: <span className="text-[#F7F1E5] font-medium">piel nacarada, ropa marinera o aura mística</span>. Nunca salen repetidos mientras queden piezas por descubrir.
            </p>

            <div className="mt-4 w-full space-y-2">
              <button
                type="button"
                disabled={inventory.chestsAvailable <= 0}
                onClick={() => handleOpen('FREE')}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                  inventory.chestsAvailable > 0
                    ? 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] cursor-pointer shadow-md'
                    : 'bg-[#173A42] text-[#E6D5B8]/40 cursor-not-allowed'
                }`}
              >
                <PackageOpen className="w-4 h-4" />
                <span>
                  {inventory.chestsAvailable > 0
                    ? `Abrir cofre gratis (${inventory.chestsAvailable} disponible${inventory.chestsAvailable > 1 ? 's' : ''})`
                    : 'Sin cofres gratis (encuentra en el agua o compra abajo)'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={hud.nacar < inventory.chestNacarCost}
                  onClick={() => handleOpen('NACAR')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                    hud.nacar >= inventory.chestNacarCost
                      ? 'bg-[#17464F] hover:bg-[#1E5964] border border-[#E6D5B8]/25 text-[#FDE68A] cursor-pointer'
                      : 'bg-[#14373E] text-[#E6D5B8]/35 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Abrir · {inventory.chestNacarCost}n</span>
                </button>

                <button
                  type="button"
                  disabled={hud.pearls < inventory.chestPearlsCost}
                  onClick={() => handleOpen('PERLAS')}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                    hud.pearls >= inventory.chestPearlsCost
                      ? 'bg-[#4A1D3A] hover:bg-[#5E2549] border border-[#F9A8D4]/35 text-[#FBCFE8] cursor-pointer'
                      : 'bg-[#14373E] text-[#E6D5B8]/35 cursor-not-allowed'
                  }`}
                >
                  <Gem className="w-3.5 h-3.5" />
                  <span>Abrir · {inventory.chestPearlsCost} Perlas</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center text-center">
            {/* Chest reveal card */}
            <div
              className={`w-full rounded-xl bg-[#091A1E] border p-4 flex flex-col items-center transition-all duration-300 ${
                revealing ? 'scale-95 opacity-75' : 'scale-100 opacity-100'
              }`}
              style={{
                borderColor: `${reward.accentHex}88`,
                boxShadow: `0 0 26px ${reward.accentHex}26`,
              }}
            >
              {rarity && (
                <span
                  className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide"
                  style={{ color: rarity.colorHex, backgroundColor: rarity.badgeBg }}
                >
                  {rarity.label} · {CATEGORY_TITLES[reward.category]}
                </span>
              )}

              <div className="my-3.5">
                {reward.category === 'TERRARIUM' && rewardTerrarium ? (
                  <div
                    className="w-36 h-20 rounded-lg border-4 flex flex-col justify-between p-2"
                    style={{
                      borderColor: rewardTerrarium.frameColor,
                      background: `linear-gradient(180deg, ${rewardTerrarium.tableStops[1]} 0%, #58412F 100%)`,
                      boxShadow: `0 0 18px ${rewardTerrarium.accentHex}33`,
                    }}
                  >
                    <div
                      className="mx-auto w-14 h-1.5 rounded-full"
                      style={{ backgroundColor: rewardTerrarium.lampBarDay }}
                    />
                    <div className="h-3 rounded bg-[#C6AC80]/70 border-t border-[#E6D5B8]/30" />
                  </div>
                ) : reward.category === 'JACKPOT' ? (
                  <div className="w-16 h-16 rounded-full bg-[#173E46] border border-[#FDE68A]/50 flex items-center justify-center">
                    <Gem className="w-8 h-8 text-[#FDE68A]" />
                  </div>
                ) : (
                  <CrabAvatar
                    species={previewCrabSpecies}
                    customGlaze={rewardGlazeHex}
                    customAccessory={reward.category === 'ACCESSORY' ? (reward.itemId as CrabAccessory) : 'NONE'}
                    customAura={reward.category === 'AURA' ? (reward.itemId as CrabAura) : 'NONE'}
                    happy
                    sizeClass="w-20 h-20"
                  />
                )}
              </div>

              <div className="font-display text-lg font-bold text-[#F7F1E5]">{reward.title}</div>
              <p className="mt-1 text-xs text-[#E6D5B8]/85">{reward.subtitle}</p>
              <div className="mt-2 flex items-center gap-2 text-xs font-mono tabular-nums">
                {reward.bonusNacar > 0 && <span className="text-[#FDE68A]">+{reward.bonusNacar} nácar</span>}
                {reward.bonusPearls > 0 && <span className="text-[#F9A8D4]">+{reward.bonusPearls} Perlas</span>}
              </div>
            </div>

            <div className="mt-4 w-full space-y-2">
              {reward.category !== 'JACKPOT' && (
                <button
                  type="button"
                  onClick={onApplyNow}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {reward.category === 'TERRARIUM'
                      ? 'Aplicar terrario ahora'
                      : hud.selectedInspect?.crab
                      ? `Equipar en ${hud.selectedInspect.crab.name}`
                      : 'Equipar ahora'}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2">
                {inventory.chestsAvailable > 0 && (
                  <button
                    type="button"
                    onClick={() => handleOpen('FREE')}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#17464F] hover:bg-[#1E5964] border border-[#FDE68A]/30 text-[#FDE68A] text-xs font-semibold cursor-pointer"
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    <span>Otro cofre ({inventory.chestsAvailable})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDismiss}
                  className="flex-1 px-3 py-2 min-h-[40px] rounded-xl bg-[#14373E] hover:bg-[#1B4952] text-[#E6D5B8] text-xs font-semibold cursor-pointer"
                >
                  Guardar y cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
