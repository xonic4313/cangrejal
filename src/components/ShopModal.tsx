import { useState } from 'react';
import { ArrowUpRight, Gem, X } from 'lucide-react';
import { HABITAT_TIERS, MAP_LEVEL_INFO, SHOP_CATALOG, SPECIES_GUIDE } from '../game/speciesInfo';
import type { HabitatTier, HudSnapshot, MapLevel, ShopItemId, ShopItemState } from '../game/types';

interface ShopModalProps {
  hud: HudSnapshot;
  onBuy: (itemId: ShopItemId) => { ok: boolean; message: string };
  onAdvanceHabitat: () => { ok: boolean; message: string };
  getItemState: (itemId: ShopItemId) => ShopItemState;
  onClose: () => void;
}

type ShopTab = 'ALL' | 'HABITAT' | 'ESPECIE' | 'EQUIPO' | 'IMPULSO';

const SHOP_TABS: { id: ShopTab; label: string }[] = [
  { id: 'ALL', label: 'Todo' },
  { id: 'HABITAT', label: 'Recinto' },
  { id: 'ESPECIE', label: 'Especies' },
  { id: 'EQUIPO', label: 'Equipo' },
  { id: 'IMPULSO', label: 'Impulsos' },
];

const CATEGORY_LABEL: Record<string, string> = {
  EXPANSION: 'Expansión',
  ESPECIE: 'Fauna costera',
  EQUIPO: 'Equipo del santuario',
  IMPULSO: 'Impulso temporal',
};

const ADOPT_SPECIES: Partial<Record<ShopItemId, keyof typeof SPECIES_GUIDE>> = {
  ADOPT_GHOST: 'GHOST',
  ADOPT_MANGROVE: 'MANGROVE_TREE',
  ADOPT_DECORATOR: 'DECORATOR',
  ADOPT_BLUE: 'BLUE_ESTUARY',
  ADOPT_COCONUT: 'COCONUT',
};

export function ShopModal({ hud, onBuy, onAdvanceHabitat, getItemState, onClose }: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('ALL');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [, forceRender] = useState(0);

  const nextLevel = hud.mapLevel < 4 ? ((hud.mapLevel + 1) as MapLevel) : null;
  const currentHabitat = HABITAT_TIERS[hud.habitatTier];
  const nextHabitat = hud.habitatTier < 4 ? HABITAT_TIERS[(hud.habitatTier + 1) as HabitatTier] : null;
  const nextNacarMult = (hud.nacarMultiplier + 0.25).toFixed(2);
  const canMoveNow = hud.mapLevel >= 4 && hud.nacar >= hud.habitatAdvanceCost;
  const expandState = getItemState('EXPAND_MAP');

  const handleBuy = (id: ShopItemId) => {
    const res = onBuy(id);
    setFeedback(res);
    forceRender((n) => n + 1);
  };

  const handleMoveHabitat = () => {
    const res = onAdvanceHabitat();
    setFeedback(res);
    if (res.ok) onClose();
  };

  const visibleGroups =
    tab === 'ALL'
      ? (['IMPULSO', 'EQUIPO', 'ESPECIE'] as const)
      : tab === 'HABITAT'
      ? ([] as const)
      : ([tab] as const);

  return (
    <div className="fixed inset-0 z-40 flex justify-end pointer-events-none">
      {/* Transparent left area lets you still see the live terrarium & click to dismiss */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar tienda"
        className="hidden sm:block pointer-events-auto flex-1 bg-transparent cursor-default"
      />

      <aside
        aria-label="Tienda del recinto y expansión"
        className="pointer-events-auto w-full sm:max-w-lg h-full flex flex-col bg-[#0F2D33]/96 backdrop-blur-md sm:border-l border-[#E6D5B8]/20 text-[#F7F1E5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pb-3.5 border-b border-[#E6D5B8]/14 safe-drawer-pad-top">
          <div className="min-w-0">
            <h2 className="font-display text-xl md:text-2xl font-bold text-[#F7F1E5]">Tienda del santuario</h2>
            <p className="mt-0.5 text-xs text-[#E6D5B8]/80 truncate">
              {hud.activeHabitat === 'TERRARIUM' ? 'Terrario' : 'Playa'} · {currentHabitat.name} ·{' '}
              {MAP_LEVEL_INFO[hud.mapLevel].name} · Bono{' '}
              <span className="font-mono tabular-nums text-[#86EFAC]">×{hud.nacarMultiplier.toFixed(2)}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono tabular-nums font-semibold text-[#FDE68A]">{hud.nacar} nácar</span>
              <span className="text-[#E6D5B8]/35">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#F9A8D4]">
                <Gem className="w-3.5 h-3.5" /> {hud.pearls} Perlas
              </span>
              <span className="text-[#E6D5B8]/35">·</span>
              <span className="font-mono tabular-nums text-[#E6D5B8]/75">
                {hud.crabCount}/{hud.maxPopulation} en {hud.activeHabitat === 'TERRARIUM' ? 'Terrario' : 'Playa'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tienda"
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#0C252A]/90 border-b border-[#E6D5B8]/12 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {SHOP_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 min-h-[38px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8]/85 hover:bg-[#173A42] hover:text-[#F7F1E5]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 safe-drawer-pad-bottom">
          {feedback && (
            <div
              className={`rounded-lg border px-3.5 py-2 text-xs ${
                feedback.ok ? 'bg-[#14373E] border-[#86EFAC]/35 text-[#86EFAC]' : 'bg-[#3B1D1D] border-[#FCA5A5]/35 text-[#FCA5A5]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {(tab === 'ALL' || tab === 'HABITAT') && (
            <div className="space-y-3">
              <div className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/18 p-3.5 flex flex-col gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[#E6D5B8]/70">
                    Ampliación en {hud.activeHabitat === 'TERRARIUM' ? 'Terrario' : 'Playa'} · Nivel {hud.mapLevel}/4
                  </div>
                  <div className="text-sm font-semibold text-[#F7F1E5]">
                    {nextLevel ? MAP_LEVEL_INFO[nextLevel].name : 'Recinto actual al máximo'}
                  </div>
                  <p className="mt-0.5 text-xs text-[#E6D5B8]/85 leading-relaxed">
                    {nextLevel ? MAP_LEVEL_INFO[nextLevel].description : currentHabitat.description}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={expandState.disabled}
                  onClick={() => handleBuy('EXPAND_MAP')}
                  className={`w-full px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-colors text-center ${
                    expandState.disabled
                      ? 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                      : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] cursor-pointer'
                  }`}
                >
                  {expandState.label}
                </button>
              </div>

              <div className="rounded-lg bg-[#0C252A] border border-[#FDE68A]/25 p-3.5 flex flex-col gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[#FDE68A]/85">Rango del santuario (Ciclo {hud.prestigeCycles + 1})</div>
                  <div className="text-sm font-semibold text-[#F7F1E5]">
                    {nextHabitat ? `Ascender a: ${nextHabitat.name}` : `Nuevo ciclo en ${currentHabitat.name}`}
                  </div>
                  <p className="mt-0.5 text-xs text-[#E6D5B8]/85 leading-relaxed">
                    Conserva especies, Perlas, ropa, logros y evolución con{' '}
                    <span className="font-mono tabular-nums font-semibold text-[#86EFAC]">×{nextNacarMult} nácar</span> y mayor capacidad en la Playa.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canMoveNow}
                  onClick={handleMoveHabitat}
                  className={`w-full flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-colors text-center ${
                    canMoveNow ? 'bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] cursor-pointer' : 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                  <span>
                    {hud.mapLevel < 4 ? `Requiere Nivel 4 · ${hud.habitatAdvanceCost}n` : `Ascender santuario · ${hud.habitatAdvanceCost} nácar`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {visibleGroups.map((group) => (
            <div key={group} className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#E6D5B8]/70">{CATEGORY_LABEL[group]}</h3>
              <div className="space-y-2.5">
                {SHOP_CATALOG.filter((item) => item.category === group).map((item) => {
                  const state = getItemState(item.id);
                  const sp = ADOPT_SPECIES[item.id];
                  const discovered = sp ? hud.discoveredSpecies.includes(sp) : true;
                  const isPearl = state.currency === 'PERLAS';
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg bg-[#14373E]/85 border border-[#E6D5B8]/14 p-3.5 flex flex-col gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#E6D5B8]/65">
                          <span>{CATEGORY_LABEL[item.category]}</span>
                          {sp && (
                            <span className={discovered ? 'text-[#86EFAC]' : 'text-[#F9A8D4]'}>
                              {discovered ? 'Descubierta' : `Nueva · +${SPECIES_GUIDE[sp].pearlReward} Perlas`}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#F7F1E5]">{item.title}</div>
                        <p className="mt-1 text-xs text-[#E6D5B8]/85 leading-relaxed">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={state.disabled}
                        onClick={() => handleBuy(item.id)}
                        className={`w-full px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          state.disabled
                            ? 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                            : isPearl
                            ? 'bg-[#4A1D3A] hover:bg-[#5E2549] border border-[#F9A8D4]/35 text-[#FBCFE8] cursor-pointer'
                            : 'bg-[#1D4E56] hover:bg-[#25626C] border border-[#E6D5B8]/25 text-[#F7F1E5] cursor-pointer'
                        }`}
                      >
                        {state.label}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
