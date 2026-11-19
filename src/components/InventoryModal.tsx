import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Heart,
  Lock,
  PackageOpen,
  Shirt,
  Sparkles,
  Trees,
  Waves,
  X,
} from 'lucide-react';
import {
  CRAB_ACCESSORIES,
  CRAB_AURAS,
  CRAB_GLAZES,
  PERSONALITY_INFO,
  RARITY_META,
  getGlazeIdByHex,
} from '../game/crabTraits';
import { SPECIES_GUIDE, STAGE_LABELS, TERRARIUM_STYLE_LIST } from '../game/speciesInfo';
import type { CrabAccessory, CrabAura, HabitatMode, HudSnapshot, StoredCrabEntry, TerrariumStyleId } from '../game/types';
import { CrabAvatar } from './CrabAvatar';

interface InventoryModalProps {
  hud: HudSnapshot;
  onOpenChestModal: () => void;
  onSwitchHabitat: (mode: HabitatMode) => { ok: boolean; message: string };
  onTransferCrab: (crabId: string, destination: HabitatMode) => { ok: boolean; message: string };
  onCustomizeCrab: (
    crabId: string,
    patch: { glaze?: string | null; accessory?: CrabAccessory; aura?: CrabAura }
  ) => { ok: boolean; message: string };
  onSelectTerrarium: (id: TerrariumStyleId) => { ok: boolean; message: string };
  onClose: () => void;
}

type InventoryTab = 'CRABS' | 'CLOTHES' | 'TERRARIUMS';

export function InventoryModal({
  hud,
  onOpenChestModal,
  onSwitchHabitat,
  onTransferCrab,
  onCustomizeCrab,
  onSelectTerrarium,
  onClose,
}: InventoryModalProps) {
  const { inventory } = hud;
  const [tab, setTab] = useState<InventoryTab>('CRABS');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const allCrabs = useMemo(
    () => [
      ...inventory.terrariumCrabs.map((c) => ({ ...c, zone: 'TERRARIUM' as HabitatMode })),
      ...inventory.beachCrabs.map((c) => ({ ...c, zone: 'BEACH' as HabitatMode })),
    ],
    [inventory.terrariumCrabs, inventory.beachCrabs]
  );

  const defaultCrabId = hud.selectedInspect?.type === 'CRAB' ? hud.selectedInspect.id : allCrabs[0]?.id ?? '';
  const [targetCrabId, setTargetCrabId] = useState<string>(defaultCrabId);

  const activeTargetId = useMemo(() => {
    if (allCrabs.some((r) => r.id === targetCrabId)) return targetCrabId;
    return allCrabs[0]?.id ?? '';
  }, [allCrabs, targetCrabId]);

  const targetCrab = allCrabs.find((r) => r.id === activeTargetId);
  const currentGlaze = targetCrab?.customGlaze ?? null;
  const currentAccessory: CrabAccessory = targetCrab?.customAccessory ?? 'NONE';
  const currentAura: CrabAura = targetCrab?.customAura ?? 'NONE';

  const unlockedGlazeSet = useMemo(() => new Set(inventory.unlockedGlazes), [inventory.unlockedGlazes]);
  const unlockedAccSet = useMemo(() => new Set(inventory.unlockedAccessories), [inventory.unlockedAccessories]);
  const unlockedAuraSet = useMemo(() => new Set(inventory.unlockedAuras), [inventory.unlockedAuras]);

  const activeMoltingIds = useMemo(
    () => new Set(hud.roster.filter((r) => r.needs.includes('MUDA')).map((r) => r.id)),
    [hud.roster]
  );

  const handleAction = (res: { ok: boolean; message: string }) => {
    setFeedback(res);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end pointer-events-none">
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar inventario"
        className="hidden sm:block pointer-events-auto flex-1 bg-transparent cursor-default"
      />

      <aside
        aria-label="Inventario del santuario"
        className="pointer-events-auto w-full sm:max-w-lg h-full flex flex-col bg-[#0F2D33]/96 backdrop-blur-md sm:border-l border-[#E6D5B8]/20 text-[#F7F1E5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pb-3 border-b border-[#E6D5B8]/14 safe-drawer-pad-top">
          <div className="min-w-0">
            <h2 className="font-display text-xl md:text-2xl font-bold text-[#F7F1E5]">Inventario</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#E6D5B8]/80">
              <span className="font-mono tabular-nums">
                Terrario {hud.terrariumCount}/{hud.terrariumMaxPopulation}
              </span>
              <span className="text-[#E6D5B8]/35">·</span>
              <span className="font-mono tabular-nums text-[#93C5FD]">
                Playa {hud.beachCount}/{hud.beachMaxPopulation}
              </span>
              <span className="text-[#E6D5B8]/35">·</span>
              <span className="font-mono tabular-nums text-[#FDE68A]">
                {inventory.totalUnlockedCosmetics}/{inventory.totalCosmeticsPool} estilos
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inventario"
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chest Banner */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#0C252A] border-b border-[#E6D5B8]/12 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
              <PackageOpen className="w-4 h-4 shrink-0" />
              <span>Cofres de estilo</span>
              {inventory.chestsAvailable > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#D95D39] text-[#FFFDF9] font-mono tabular-nums text-[10px]">
                  {inventory.chestsAvailable} listo{inventory.chestsAvailable > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#E6D5B8]/70 truncate">
              Desbloquea pieles, ropa marinera y auras místicas
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenChestModal}
            className="px-3 py-2 min-h-[38px] rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {inventory.chestsAvailable > 0 ? 'Abrir cofre' : 'Conseguir cofre'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 py-2 bg-[#0C252A]/80 border-b border-[#E6D5B8]/12 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab('CRABS')}
            className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'CRABS' ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8]/85 hover:bg-[#173A42]'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Terrario y Playa</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('CLOTHES')}
            className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'CLOTHES' ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8]/85 hover:bg-[#173A42]'
            }`}
          >
            <Shirt className="w-3.5 h-3.5" />
            <span>Ropa y Pieles</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('TERRARIUMS')}
            className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'TERRARIUMS' ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8]/85 hover:bg-[#173A42]'
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            <span>Terrarios ({TERRARIUM_STYLE_LIST.length})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 safe-drawer-pad-bottom">
          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.ok
                  ? 'bg-[#14373E] border-[#86EFAC]/35 text-[#86EFAC]'
                  : 'bg-[#3B1D1D] border-[#FCA5A5]/35 text-[#FCA5A5]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* TAB 1: TERRARIUM <-> BEACH CRAB TRANSFERS */}
          {tab === 'CRABS' && (
            <div className="space-y-4">
              {/* Habitat View Switcher */}
              <div className="rounded-xl bg-[#0C252A] border border-[#E6D5B8]/16 p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAction(onSwitchHabitat('TERRARIUM'))}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      hud.activeHabitat === 'TERRARIUM'
                        ? 'bg-[#D95D39] text-[#FFFDF9]'
                        : 'bg-[#14373E] hover:bg-[#1B4952] text-[#E6D5B8]'
                    }`}
                  >
                    <Trees className="w-3.5 h-3.5 shrink-0" />
                    <span>Terrario ({hud.terrariumCount}/{hud.terrariumMaxPopulation})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(onSwitchHabitat('BEACH'))}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      hud.activeHabitat === 'BEACH'
                        ? 'bg-[#1D545E] border border-[#67E8F9]/45 text-[#E0F2FE]'
                        : 'bg-[#14373E] hover:bg-[#1B4952] text-[#E6D5B8]'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5 shrink-0" />
                    <span>Playa ({hud.beachCount}/{hud.beachMaxPopulation})</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#E6D5B8]/70 leading-snug">
                  El Terrario acoge un grupo cercano (máx. {hud.terrariumMaxPopulation}) y la Playa alberga una colonia amplia (máx. {hud.beachMaxPopulation}). Traslada cangrejos libremente entre ambos.
                </p>
              </div>

              {/* Section A: Terrarium Crabs */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#FDE68A]/85 mb-2">
                  <span>En el Terrario ({hud.terrariumCount}/{hud.terrariumMaxPopulation})</span>
                  {hud.activeHabitat === 'TERRARIUM' && (
                    <span className="text-[10px] font-semibold text-[#86EFAC]">Vista actual</span>
                  )}
                </div>

                <div className="space-y-2">
                  {inventory.terrariumCrabs.map((c: StoredCrabEntry) => {
                    const sp = SPECIES_GUIDE[c.species];
                    const molting = hud.activeHabitat === 'TERRARIUM' && activeMoltingIds.has(c.id);
                    const lastInZone = inventory.terrariumCrabs.length <= 1;
                    const destFull = hud.beachCount >= hud.beachMaxPopulation;
                    const disabled = lastInZone || destFull || molting;
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#14373E]/90 border border-[#E6D5B8]/16 p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3"
                      >
                        <CrabAvatar
                          species={c.species}
                          evolutionBranch={c.evolutionBranch}
                          evolutionTier={c.evolutionTier}
                          customGlaze={c.customGlaze}
                          customAccessory={c.customAccessory}
                          customAura={c.customAura}
                          happy={c.bond >= 40}
                          sizeClass="w-11 h-11"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-[#F7F1E5] truncate">{c.name}</span>
                            <span
                              className="text-[11px] font-medium shrink-0"
                              style={{ color: PERSONALITY_INFO[c.personality].accentHex }}
                            >
                              {PERSONALITY_INFO[c.personality].label}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#E6D5B8]/75 truncate">
                            {sp.commonName} · {STAGE_LABELS[c.stage]} {molting ? '· Mudando' : ''}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#E6D5B8]/70">
                            <span className="inline-flex items-center gap-1 text-[#FDA4AF]">
                              <Heart className="w-3 h-3 fill-[#FDA4AF]" /> {c.bond}%
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleAction(onTransferCrab(c.id, 'BEACH'))}
                          title={
                            molting
                              ? 'Espera a que termine su muda'
                              : lastInZone
                              ? 'Deja al menos 1 cangrejo en el Terrario'
                              : destFull
                              ? 'La Playa está llena'
                              : 'Enviar a la Playa'
                          }
                          className={`flex items-center gap-1 px-2.5 py-2 min-h-[36px] rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                            disabled
                              ? 'bg-[#1D434B] text-[#E6D5B8]/35 cursor-not-allowed'
                              : 'bg-[#173E46] hover:bg-[#1E4F59] text-[#67E8F9] cursor-pointer'
                          }`}
                        >
                          <Waves className="w-3.5 h-3.5" />
                          <span>A la playa</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section B: Beach Crabs */}
              <div className="pt-2 border-t border-[#E6D5B8]/12">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#93C5FD]/85 mb-2">
                  <span>En la Playa ({hud.beachCount}/{hud.beachMaxPopulation})</span>
                  {hud.activeHabitat === 'BEACH' && (
                    <span className="text-[10px] font-semibold text-[#86EFAC]">Vista actual</span>
                  )}
                </div>

                <div className="space-y-2">
                  {inventory.beachCrabs.map((c: StoredCrabEntry) => {
                    const sp = SPECIES_GUIDE[c.species];
                    const molting = hud.activeHabitat === 'BEACH' && activeMoltingIds.has(c.id);
                    const lastInZone = inventory.beachCrabs.length <= 1;
                    const destFull = hud.terrariumCount >= hud.terrariumMaxPopulation;
                    const disabled = lastInZone || destFull || molting;
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#0C252A]/88 border border-[#E6D5B8]/14 p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3"
                      >
                        <CrabAvatar
                          species={c.species}
                          evolutionBranch={c.evolutionBranch}
                          evolutionTier={c.evolutionTier}
                          customGlaze={c.customGlaze}
                          customAccessory={c.customAccessory}
                          customAura={c.customAura}
                          happy={c.bond >= 40}
                          sizeClass="w-11 h-11"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-[#F7F1E5] truncate">{c.name}</span>
                            <span
                              className="text-[11px] font-medium shrink-0"
                              style={{ color: PERSONALITY_INFO[c.personality].accentHex }}
                            >
                              {PERSONALITY_INFO[c.personality].label}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#E6D5B8]/75 truncate">
                            {sp.commonName} · {STAGE_LABELS[c.stage]} {molting ? '· Mudando' : ''}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#E6D5B8]/70">
                            <span className="inline-flex items-center gap-1 text-[#FDA4AF]">
                              <Heart className="w-3 h-3 fill-[#FDA4AF]" /> {c.bond}%
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleAction(onTransferCrab(c.id, 'TERRARIUM'))}
                          title={
                            molting
                              ? 'Espera a que termine su muda'
                              : lastInZone
                              ? 'Deja al menos 1 cangrejo en la Playa'
                              : destFull
                              ? `Terrario lleno (${hud.terrariumCount}/${hud.terrariumMaxPopulation})`
                              : 'Enviar al Terrario'
                          }
                          className={`flex items-center gap-1 px-2.5 py-2 min-h-[36px] rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                            disabled
                              ? 'bg-[#1D434B] text-[#E6D5B8]/35 cursor-not-allowed'
                              : 'bg-[#1D545E] hover:bg-[#256975] text-[#86EFAC] cursor-pointer'
                          }`}
                        >
                          <Trees className="w-3.5 h-3.5" />
                          <span>Al terrario</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLOTHES, GLAZES & AURAS */}
          {tab === 'CLOTHES' && (
            <div className="space-y-4">
              {/* Crab Target Selector */}
              <div className="rounded-xl bg-[#0C252A] border border-[#E6D5B8]/16 p-3">
                <div className="text-[11px] font-semibold text-[#E6D5B8]/75 mb-2">
                  Vestir a un cangrejo (Terrario o Playa):
                </div>
                {allCrabs.length === 0 ? (
                  <p className="text-xs text-[#E6D5B8]/60">No hay cangrejos disponibles.</p>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {allCrabs.map((r) => {
                      const active = r.id === activeTargetId;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setTargetCrabId(r.id)}
                          className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#D95D39] text-[#FFFDF9] font-semibold'
                              : 'bg-[#14373E] hover:bg-[#1B4952] text-[#E6D5B8]'
                          }`}
                        >
                          {r.name}{' '}
                          <span className="opacity-70 text-[10px]">
                            ({r.zone === 'TERRARIUM' ? 'T' : 'P'})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {targetCrab && (
                  <div className="mt-2.5 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <CrabAvatar
                        species={targetCrab.species}
                        evolutionBranch={targetCrab.evolutionBranch}
                        evolutionTier={targetCrab.evolutionTier}
                        customGlaze={currentGlaze}
                        customAccessory={currentAccessory}
                        customAura={currentAura}
                        happy
                        sizeClass="w-10 h-10"
                      />
                      <div className="min-w-0 text-[11px] text-[#E6D5B8]/75">
                        <div className="font-semibold text-[#F7F1E5] truncate">
                          {targetCrab.name} · {targetCrab.zone === 'TERRARIUM' ? 'Terrario' : 'Playa'}
                        </div>
                        <div className="truncate">{SPECIES_GUIDE[targetCrab.species].commonName}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleAction(
                          onCustomizeCrab(activeTargetId, { glaze: null, accessory: 'NONE', aura: 'NONE' })
                        )
                      }
                      className="text-[11px] text-[#FCA5A5] hover:underline cursor-pointer shrink-0"
                    >
                      Quitar ropa
                    </button>
                  </div>
                )}
              </div>

              {/* Ropa y adornos */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#E6D5B8]/75 mb-2">
                  Ropa y adornos ({Math.max(0, inventory.unlockedAccessories.length - 1)}/{CRAB_ACCESSORIES.length - 1})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {CRAB_ACCESSORIES.map((acc) => {
                    const unlocked = unlockedAccSet.has(acc.id);
                    const equipped = currentAccessory === acc.id;
                    const rarity = RARITY_META[acc.rarity];
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            onOpenChestModal();
                            return;
                          }
                          if (activeTargetId) handleAction(onCustomizeCrab(activeTargetId, { accessory: acc.id }));
                        }}
                        className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                          equipped
                            ? 'bg-[#D95D39]/25 border-[#D95D39] text-[#FFFDF9]'
                            : unlocked
                            ? 'bg-[#14373E]/90 hover:bg-[#1A464F] border-[#E6D5B8]/18 text-[#F7F1E5]'
                            : 'bg-[#0C2227]/85 hover:bg-[#112E35] border-[#E6D5B8]/10 text-[#E6D5B8]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">{acc.label}</span>
                          {!unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-[#FDE68A]/70 shrink-0" />
                          ) : equipped ? (
                            <Check className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
                          ) : null}
                        </div>
                        <div className="text-[10px] leading-snug text-[#E6D5B8]/70 line-clamp-2">{acc.desc}</div>
                        {acc.id !== 'NONE' && (
                          <span
                            className="mt-auto self-start px-1.5 py-0.5 rounded text-[10px] font-semibold"
                            style={{ color: rarity.colorHex, backgroundColor: rarity.badgeBg }}
                          >
                            {unlocked ? rarity.label : `${rarity.label} · Cofre`}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pieles / Matices */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#E6D5B8]/75 mb-2">
                  Pieles y matices ({Math.max(0, inventory.unlockedGlazes.length - 1)}/{CRAB_GLAZES.length - 1})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {CRAB_GLAZES.map((g) => {
                    const unlocked = unlockedGlazeSet.has(g.id);
                    const equipped = targetCrab ? getGlazeIdByHex(currentGlaze) === g.id : false;
                    const rarity = RARITY_META[g.rarity];
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            onOpenChestModal();
                            return;
                          }
                          if (activeTargetId) handleAction(onCustomizeCrab(activeTargetId, { glaze: g.hex }));
                        }}
                        className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-[#1D545E] border-[#FDE68A] text-[#F7F1E5]'
                            : unlocked
                            ? 'bg-[#14373E]/90 hover:bg-[#1A464F] border-[#E6D5B8]/18 text-[#F7F1E5]'
                            : 'bg-[#0C2227]/85 hover:bg-[#112E35] border-[#E6D5B8]/10 text-[#E6D5B8]/55'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full border border-white/25 shrink-0 flex items-center justify-center text-[10px]"
                          style={{ backgroundColor: g.hex ?? '#1D434B' }}
                        >
                          {!unlocked ? <Lock className="w-3 h-3 text-[#FDE68A]" /> : g.hex === null ? '∅' : null}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">{g.label}</div>
                          {g.id !== 'NATURAL' && (
                            <div className="text-[10px]" style={{ color: rarity.colorHex }}>
                              {unlocked ? rarity.label : 'En cofre'}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auras */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#E6D5B8]/75 mb-2">
                  Auras místicas ({Math.max(0, inventory.unlockedAuras.length - 1)}/{CRAB_AURAS.length - 1})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {CRAB_AURAS.map((aura) => {
                    const unlocked = unlockedAuraSet.has(aura.id);
                    const equipped = currentAura === aura.id;
                    const rarity = RARITY_META[aura.rarity];
                    return (
                      <button
                        key={aura.id}
                        type="button"
                        onClick={() => {
                          if (!unlocked) {
                            onOpenChestModal();
                            return;
                          }
                          if (activeTargetId) handleAction(onCustomizeCrab(activeTargetId, { aura: aura.id }));
                        }}
                        className={`rounded-xl border px-3 py-2 flex items-center gap-2 text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-[#1D545E] border-[#67E8F9] text-[#F7F1E5]'
                            : unlocked
                            ? 'bg-[#14373E]/90 hover:bg-[#1A464F] border-[#E6D5B8]/18 text-[#F7F1E5]'
                            : 'bg-[#0C2227]/85 hover:bg-[#112E35] border-[#E6D5B8]/10 text-[#E6D5B8]/55'
                        }`}
                      >
                        <Sparkles className="w-4 h-4 shrink-0" style={{ color: aura.hex ?? '#94A3B8' }} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">{aura.label}</div>
                          {aura.id !== 'NONE' && (
                            <div className="text-[10px]" style={{ color: rarity.colorHex }}>
                              {unlocked ? rarity.label : 'En cofre'}
                            </div>
                          )}
                        </div>
                        {!unlocked && <Lock className="w-3.5 h-3.5 text-[#FDE68A]/70 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TERRARIUMS (ALWAYS CHANGEABLE AT WILL) */}
          {tab === 'TERRARIUMS' && (
            <div className="space-y-3">
              {hud.activeHabitat === 'BEACH' && (
                <div className="rounded-lg bg-[#14373E] border border-[#67E8F9]/30 px-3 py-2 text-[11px] text-[#BAE6FD]">
                  Estás viendo la Playa. Al elegir un diseño de terrario cambiarás automáticamente al Modo Terrario para verlo al instante.
                </div>
              )}

              {TERRARIUM_STYLE_LIST.map((ter) => {
                const active = inventory.activeTerrariumStyle === ter.id;
                const rarity = RARITY_META[ter.rarity];
                const buttonLabel = active
                  ? hud.activeHabitat === 'BEACH'
                    ? 'Equipado · Ver terrario'
                    : 'Equipado'
                  : hud.activeHabitat === 'BEACH'
                  ? 'Aplicar y ver terrario'
                  : 'Aplicar piel';
                return (
                  <div
                    key={ter.id}
                    className={`rounded-xl border p-3.5 flex flex-col gap-3 ${
                      active ? 'bg-[#17464F] border-[#FDE68A]/55' : 'bg-[#14373E]/90 border-[#E6D5B8]/18'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Mini Terrarium Visual Preview */}
                      <div
                        className="w-24 h-16 rounded-lg border-[3px] shrink-0 flex flex-col justify-between p-1.5 relative overflow-hidden"
                        style={{
                          borderColor: ter.frameColor,
                          background: `linear-gradient(180deg, ${ter.tableStops[1]} 0%, #3E2F23 100%)`,
                          boxShadow: `0 0 12px ${ter.accentHex}28`,
                        }}
                      >
                        <div
                          className="mx-auto w-10 h-1 rounded-full"
                          style={{ backgroundColor: ter.lampBarDay }}
                        />
                        <div className="flex items-end justify-between gap-1">
                          <div className="w-8 h-3 rounded-sm bg-[#C6AC80]/80" />
                          <div className="w-7 h-2.5 rounded-full bg-[#228B94]/75 border border-white/20" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F7F1E5] truncate">{ter.name}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0"
                            style={{ color: rarity.colorHex, backgroundColor: rarity.badgeBg }}
                          >
                            {rarity.label}
                          </span>
                        </div>
                        <div className="text-[11px] font-medium" style={{ color: ter.accentHex }}>
                          {ter.subtitle}
                        </div>
                        <p className="mt-1 text-xs text-[#E6D5B8]/80 leading-snug">{ter.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#E6D5B8]/65">{ter.unlockHint}</span>
                      <button
                        type="button"
                        disabled={active && hud.activeHabitat === 'TERRARIUM'}
                        onClick={() => handleAction(onSelectTerrarium(ter.id))}
                        className={`px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                          active && hud.activeHabitat === 'TERRARIUM'
                            ? 'bg-[#0C252A] text-[#86EFAC] border border-[#86EFAC]/35 cursor-default'
                            : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] cursor-pointer'
                        }`}
                      >
                        {buttonLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
