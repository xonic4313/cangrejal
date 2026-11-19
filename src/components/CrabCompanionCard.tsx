import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Heart,
  Lock,
  PackageOpen,
  Pencil,
  Shovel,
  Sparkles,
  Star,
  Utensils,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  CRAB_ACCESSORIES,
  CRAB_AURAS,
  CRAB_GLAZES,
  PERSONALITY_INFO,
  getGlazeIdByHex,
} from '../game/crabTraits';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { CrabAccessory, CrabAura, HabitatMode, InventorySnapshot, SelectedInspect } from '../game/types';
import { CrabAvatar } from './CrabAvatar';

interface CrabCompanionCardProps {
  inspect: SelectedInspect;
  nacar: number;
  inventory: InventorySnapshot;
  activeHabitat: HabitatMode;
  destCount: number;
  destMax: number;
  canTransfer: boolean;
  transferBlockedReason?: string;
  onCare: () => void;
  onOfferTreat: () => void;
  onCall: () => void;
  onDig: () => void;
  onToggleFavorite: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onCustomize: (id: string, patch: { glaze?: string | null; accessory?: CrabAccessory; aura?: CrabAura }) => void;
  onOpenChest: () => void;
  onTransferCrab: (id: string, destination: HabitatMode) => void;
  onClose: () => void;
}

function Hearts({ bond, size = 'w-3 h-3' }: { bond: number; size?: string }) {
  const filled = bond >= 80 ? 4 : bond >= 60 ? 3 : bond >= 40 ? 2 : bond >= 20 ? 1 : 0;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Vínculo ${bond}%`}>
      {[0, 1, 2, 3].map((i) => (
        <Heart key={i} className={`${size} ${i < filled ? 'fill-[#FDA4AF] text-[#FDA4AF]' : 'text-[#FDA4AF]/30'}`} />
      ))}
    </span>
  );
}

export function CrabCompanionCard({
  inspect,
  nacar,
  inventory,
  activeHabitat,
  destCount,
  destMax,
  canTransfer,
  transferBlockedReason,
  onCare,
  onOfferTreat,
  onCall,
  onDig,
  onToggleFavorite,
  onRename,
  onCustomize,
  onOpenChest,
  onTransferCrab,
  onClose,
}: CrabCompanionCardProps) {
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [panel, setPanel] = useState<'NONE' | 'CUSTOMIZE' | 'VITALS'>('NONE');

  useEffect(() => {
    setRenaming(false);
  }, [inspect.id]);

  const crabInfo = inspect.crab;

  if (!crabInfo) {
    return (
      <div className="pointer-events-auto w-full max-w-[min(21rem,calc(100vw-1.25rem))] sm:w-72 rounded-xl bg-[#0E2429]/86 backdrop-blur-sm border border-[#E6D5B8]/18 p-2.5 sm:p-3 text-[#F7F1E5] shadow-lg max-h-[45dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-[#F7F1E5]">{inspect.title}</div>
            <div className="text-xs text-[#E6D5B8]/75">{inspect.subtitle}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspección"
            className="p-1.5 rounded text-[#E6D5B8]/65 hover:text-[#F7F1E5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-xs text-[#E6D5B8]/85 leading-relaxed">{inspect.note}</p>
        {inspect.canDig && (
          <button
            type="button"
            onClick={onDig}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Shovel className="w-3.5 h-3.5" />
            <span>Excavar ahora</span>
          </button>
        )}
      </div>
    );
  }

  const personaAccent = PERSONALITY_INFO[crabInfo.personality].accentHex;
  const canAffordTreat = nacar >= crabInfo.favoriteFoodCost;

  const unlockedGlazeSet = new Set(inventory.unlockedGlazes);
  const unlockedAccSet = new Set(inventory.unlockedAccessories);
  const unlockedAuraSet = new Set(inventory.unlockedAuras);

  const handleMagicRandom = () => {
    const glazes = CRAB_GLAZES.filter((g) => unlockedGlazeSet.has(g.id));
    const accessories = CRAB_ACCESSORIES.filter((a) => unlockedAccSet.has(a.id));
    const auras = CRAB_AURAS.filter((a) => unlockedAuraSet.has(a.id));
    onCustomize(inspect.id, {
      glaze: glazes[Math.floor(Math.random() * glazes.length)]?.hex ?? null,
      accessory: accessories[Math.floor(Math.random() * accessories.length)]?.id ?? 'NONE',
      aura: auras[Math.floor(Math.random() * auras.length)]?.id ?? 'NONE',
    });
  };

  return (
    <div className="pointer-events-auto w-full max-w-[min(21.5rem,calc(100vw-1.25rem))] sm:w-72 md:w-80 rounded-xl bg-[#0E2429]/88 backdrop-blur-sm border border-[#E6D5B8]/20 p-2.5 sm:p-3 text-[#F7F1E5] shadow-lg max-h-[48dvh] sm:max-h-[64dvh] overflow-y-auto">
      {/* Header with portrait + name + quick actions */}
      <div className="flex items-start gap-2.5">
        <CrabAvatar
          species={crabInfo.species}
          evolutionBranch={crabInfo.evolutionBranch}
          evolutionTier={crabInfo.evolutionTier}
          customGlaze={crabInfo.customGlaze}
          customAccessory={crabInfo.customAccessory}
          customAura={crabInfo.customAura}
          happy={crabInfo.bond >= 40}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            {renaming ? (
              <form
                className="flex items-center gap-1 flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  onRename(inspect.id, nameDraft);
                  setRenaming(false);
                }}
              >
                <input
                  autoFocus
                  value={nameDraft}
                  maxLength={18}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Escape') setRenaming(false);
                  }}
                  className="flex-1 min-w-0 rounded-md bg-[#173A42] border border-[#E6D5B8]/25 px-2 py-0.5 text-xs text-[#F7F1E5] outline-none focus:border-[#FDE68A]"
                  aria-label="Nuevo nombre"
                />
                <button type="submit" className="px-2 py-0.5 rounded bg-[#D95D39] text-[11px] font-semibold cursor-pointer">
                  OK
                </button>
              </form>
            ) : (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-[#F7F1E5] truncate">{crabInfo.name}</span>
                  <span className="text-[11px] font-medium shrink-0" style={{ color: personaAccent }}>
                    {crabInfo.personalityLabel}
                  </span>
                </div>
                <div className="text-[11px] text-[#E6D5B8]/75 truncate">
                  {SPECIES_GUIDE[crabInfo.species].commonName} · {inspect.subtitle}
                </div>
              </div>
            )}

            <div className="flex items-center gap-0.5 shrink-0">
              {!renaming && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(crabInfo.name);
                      setRenaming(true);
                    }}
                    aria-label="Renombrar"
                    title="Renombrar"
                    className="p-1 rounded text-[#E6D5B8]/65 hover:text-[#F7F1E5] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(inspect.id)}
                    aria-label={crabInfo.isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
                    title="Favorito"
                    className="p-1 rounded cursor-pointer"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        crabInfo.isFavorite ? 'fill-[#FDE68A] text-[#FDE68A]' : 'text-[#E6D5B8]/65 hover:text-[#FDE68A]'
                      }`}
                    />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar tarjeta"
                className="p-1 rounded text-[#E6D5B8]/65 hover:text-[#F7F1E5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bond Hearts */}
          <div className="mt-1.5 flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#FDA4AF] font-semibold">
              <Hearts bond={crabInfo.bond} />
              <span>{crabInfo.bondLabel}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Expressive mood voice */}
      <p className="mt-2.5 text-xs italic text-[#F7F1E5]/90 leading-snug">“{crabInfo.moodVoice}”</p>
      {inspect.evolutionLabel && (
        <div className="mt-1 text-[11px] font-semibold text-[#67E8F9]">Mutación: {inspect.evolutionLabel}</div>
      )}

      {/* Direct Companion Actions */}
      <div className="mt-2 sm:mt-2.5 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={!inspect.canCare}
          onClick={onCare}
          title={crabInfo.careCooldown <= 0 ? 'Limpiar branquias y subir vínculo' : 'Acariciar con suavidad'}
          className={`flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1.5 min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
            inspect.canCare
              ? crabInfo.careCooldown <= 0
                ? 'bg-[#1D545E] hover:bg-[#256975] text-[#86EFAC] cursor-pointer'
                : 'bg-[#193F48] hover:bg-[#22515C] text-[#FDA4AF] cursor-pointer'
              : 'bg-[#1D434B] text-[#E6D5B8]/40 cursor-not-allowed'
          }`}
        >
          {crabInfo.careCooldown <= 0 ? <Sparkles className="w-3.5 h-3.5 shrink-0" /> : <Heart className="w-3.5 h-3.5 shrink-0" />}
          <span>{crabInfo.careCooldown <= 0 ? 'Cuidar' : 'Acariciar'}</span>
        </button>

        <button
          type="button"
          disabled={!canAffordTreat}
          onClick={onOfferTreat}
          title={`Ofrecer su favorita: ${crabInfo.favoriteFoodLabel}`}
          className={`flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1.5 min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
            canAffordTreat
              ? 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] cursor-pointer'
              : 'bg-[#1D434B] text-[#E6D5B8]/40 cursor-not-allowed'
          }`}
        >
          <Utensils className="w-3 h-3 shrink-0" />
          <span>Premio · {crabInfo.favoriteFoodCost}n</span>
        </button>

        <button
          type="button"
          onClick={onCall}
          title="Llamar su atención en la arena"
          className="flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1.5 min-h-[38px] rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#FDE68A] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span>Llamar</span>
        </button>
      </div>

      {/* Expandable toggles: Chest-Unlocked Customization + Vitals */}
      <div className="mt-2 pt-2 border-t border-[#E6D5B8]/12 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setPanel((p) => (p === 'CUSTOMIZE' ? 'NONE' : 'CUSTOMIZE'))}
          className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            panel === 'CUSTOMIZE'
              ? 'bg-[#312E81]/70 text-[#E0E7FF] border border-[#C4B5FD]/40'
              : 'bg-[#14373E]/80 hover:bg-[#1B4952] text-[#E9D5FF]'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5 shrink-0" />
          <span>Estilo</span>
        </button>
        <button
          type="button"
          onClick={() => setPanel((p) => (p === 'VITALS' ? 'NONE' : 'VITALS'))}
          className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            panel === 'VITALS'
              ? 'bg-[#1B4952] text-[#F7F1E5]'
              : 'bg-[#14373E]/65 hover:bg-[#1B4952] text-[#E6D5B8]/85'
          }`}
        >
          <span>Estado</span>
          {panel === 'VITALS' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {(() => {
          const dest: HabitatMode = activeHabitat === 'TERRARIUM' ? 'BEACH' : 'TERRARIUM';
          const destFull = destCount >= destMax;
          const disabled = !canTransfer || destFull;
          const destLabel = dest === 'BEACH' ? 'A la playa' : 'Al terrario';
          const title = transferBlockedReason
            ? transferBlockedReason
            : destFull
            ? `${dest === 'BEACH' ? 'Playa llena' : 'Terrario lleno'} (${destCount}/${destMax})`
            : dest === 'BEACH'
            ? `Enviar a la Playa (${destCount}/${destMax})`
            : `Enviar al Terrario (${destCount}/${destMax})`;
          return (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onTransferCrab(inspect.id, dest)}
              title={title}
              className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                !disabled
                  ? 'bg-[#14373E]/80 hover:bg-[#1B4952] text-[#67E8F9] cursor-pointer'
                  : 'bg-[#14373E]/40 text-[#E6D5B8]/35 cursor-not-allowed'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{destLabel}</span>
            </button>
          );
        })()}
      </div>

      {panel === 'CUSTOMIZE' && (
        <div className="mt-2.5 pt-2 border-t border-[#E6D5B8]/12 space-y-2.5 max-h-[34vh] overflow-y-auto pr-0.5">
          {/* Chest Unlocker CTA */}
          <button
            type="button"
            onClick={onOpenChest}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#2B1D0E]/90 hover:bg-[#3A2713] border border-[#FDE68A]/35 text-[#FDE68A] text-[11px] font-semibold cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <PackageOpen className="w-3.5 h-3.5" />
              <span>Abrir cofre de pieles y ropa</span>
            </span>
            <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#D95D39] text-[#FFFDF9] text-[10px]">
              {inventory.chestsAvailable > 0 ? `${inventory.chestsAvailable} gratis` : `${inventory.chestNacarCost}n`}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleMagicRandom}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FDE68A] hover:text-[#FEF08A] cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Combinar desbloqueados</span>
            </button>
            <button
              type="button"
              onClick={() => onCustomize(inspect.id, { glaze: null, accessory: 'NONE', aura: 'NONE' })}
              className="text-[11px] text-[#E6D5B8]/65 hover:text-[#F7F1E5] cursor-pointer"
            >
              Restaurar
            </button>
          </div>

          {/* Shell Glaze */}
          <div>
            <div className="text-[11px] font-medium text-[#E6D5B8]/80 mb-1">Piel y matiz nacarado</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CRAB_GLAZES.map((g) => {
                const unlocked = unlockedGlazeSet.has(g.id);
                const active = getGlazeIdByHex(crabInfo.customGlaze) === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    title={unlocked ? g.label : `${g.label} (Bloqueado · Abre un cofre)`}
                    aria-label={g.label}
                    onClick={() => (unlocked ? onCustomize(inspect.id, { glaze: g.hex }) : onOpenChest())}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer flex items-center justify-center text-[10px] ${
                      active
                        ? 'border-[#F7F1E5] scale-110 ring-2 ring-[#FDE68A]/50'
                        : unlocked
                        ? 'border-[#E6D5B8]/30 hover:scale-105'
                        : 'border-[#E6D5B8]/15 opacity-55 hover:opacity-85'
                    }`}
                    style={{
                      backgroundColor: g.hex ?? '#1D434B',
                    }}
                  >
                    {!unlocked ? (
                      <Lock className="w-2.5 h-2.5 text-[#091A1E]" />
                    ) : g.hex === null ? (
                      <span className="text-[#E6D5B8]/75">∅</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clothes & Ornaments */}
          <div>
            <div className="text-[11px] font-medium text-[#E6D5B8]/80 mb-1">Ropa y adornos</div>
            <div className="grid grid-cols-2 gap-1">
              {CRAB_ACCESSORIES.map((acc) => {
                const unlocked = unlockedAccSet.has(acc.id);
                const active = crabInfo.customAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    title={unlocked ? acc.desc : `${acc.label} · Desbloqueable en cofre`}
                    onClick={() => (unlocked ? onCustomize(inspect.id, { accessory: acc.id }) : onOpenChest())}
                    className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-md text-left text-[11px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D95D39] text-[#FFFDF9] font-semibold'
                        : unlocked
                        ? 'bg-[#14373E] hover:bg-[#1C4B54] text-[#E6D5B8]'
                        : 'bg-[#0C2328] hover:bg-[#13333A] text-[#E6D5B8]/45'
                    }`}
                  >
                    <span className="truncate">{acc.label}</span>
                    {!unlocked && <Lock className="w-3 h-3 text-[#FDE68A]/65 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Luminous Aura */}
          <div>
            <div className="text-[11px] font-medium text-[#E6D5B8]/80 mb-1">Aura mística</div>
            <div className="grid grid-cols-2 gap-1">
              {CRAB_AURAS.map((aura) => {
                const unlocked = unlockedAuraSet.has(aura.id);
                const active = crabInfo.customAura === aura.id;
                return (
                  <button
                    key={aura.id}
                    type="button"
                    onClick={() => (unlocked ? onCustomize(inspect.id, { aura: aura.id }) : onOpenChest())}
                    className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-md text-left text-[11px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D545E] border border-[#67E8F9]/60 text-[#F7F1E5] font-semibold'
                        : unlocked
                        ? 'bg-[#14373E] hover:bg-[#1C4B54] text-[#E6D5B8]'
                        : 'bg-[#0C2328] hover:bg-[#13333A] text-[#E6D5B8]/45'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                        style={{ backgroundColor: aura.hex ?? 'transparent' }}
                      />
                      <span className="truncate">{aura.label}</span>
                    </span>
                    {!unlocked && <Lock className="w-3 h-3 text-[#FDE68A]/65 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {panel === 'VITALS' && (
        <div className="mt-2.5 pt-2 border-t border-[#E6D5B8]/12 space-y-2 max-h-[28vh] overflow-y-auto pr-0.5">
          <div className="text-[11px] text-[#E6D5B8]/80">
            Favorita: <span className="text-[#FDE68A]">{crabInfo.favoriteFoodLabel.toLowerCase()}</span> · {crabInfo.bondPerk}
          </div>

          <div className="space-y-1.5">
            {inspect.details.map((d) => (
              <div key={d.label} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#E6D5B8]/85">{d.label}</span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      d.tone === 'warn' ? 'text-[#FCA5A5]' : d.tone === 'good' ? 'text-[#86EFAC]' : 'text-[#F7F1E5]'
                    }`}
                  >
                    {d.value}
                  </span>
                </div>
                {d.ratio !== undefined && (
                  <div className="h-1 w-full rounded-full bg-[#1C3D45] overflow-hidden">
                    <div
                      className={`h-full ${
                        d.tone === 'warn' ? 'bg-[#EF4444]' : d.tone === 'good' ? 'bg-[#4ADE80]' : 'bg-[#E6D5B8]'
                      }`}
                      style={{ width: `${Math.round(d.ratio * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="pt-1.5 border-t border-[#E6D5B8]/12 text-[11px] text-[#E6D5B8]/70 leading-snug">
            {inspect.note}
          </p>
        </div>
      )}
    </div>
  );
}

