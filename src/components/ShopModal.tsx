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

  const groups = ['IMPULSO', 'EQUIPO', 'ESPECIE'] as const;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08171A]/80 p-4">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-6 md:p-8 text-[#F7F1E5]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F7F1E5]">Tienda del recinto y expansión</h2>
            <p className="mt-1 text-sm text-[#E6D5B8]/80">
              {currentHabitat.name} · {MAP_LEVEL_INFO[hud.mapLevel].name} · Bono{' '}
              <span className="font-mono tabular-nums text-[#86EFAC]">×{hud.nacarMultiplier.toFixed(2)}</span>
            </p>
            <p className="mt-1 text-sm">
              <span className="font-mono tabular-nums font-semibold text-[#FDE68A]">{hud.nacar} nácar</span>
              <span className="mx-2 text-[#E6D5B8]/40">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#F9A8D4]">
                <Gem className="w-3.5 h-3.5" /> {hud.pearls} Perlas
              </span>
              <span className="mx-2 text-[#E6D5B8]/40">·</span>
              <span className="text-[#E6D5B8]/75 text-xs">
                Capacidad {hud.crabCount}/{hud.maxPopulation}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tienda"
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-lg border px-4 py-2.5 text-sm ${
              feedback.ok ? 'bg-[#14373E] border-[#86EFAC]/30 text-[#86EFAC]' : 'bg-[#3B1D1D] border-[#FCA5A5]/30 text-[#FCA5A5]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="mt-5 rounded-lg bg-[#14373E] border border-[#E6D5B8]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#E6D5B8]/70">Ampliación del recinto · Nivel {hud.mapLevel} de 4</div>
            <div className="text-base font-semibold text-[#F7F1E5]">
              {nextLevel ? MAP_LEVEL_INFO[nextLevel].name : 'Recinto actual al máximo'}
            </div>
            <p className="text-xs text-[#E6D5B8]/85 max-w-xl">
              {nextLevel ? MAP_LEVEL_INFO[nextLevel].description : currentHabitat.description}
            </p>
          </div>
          <button
            type="button"
            disabled={expandState.disabled}
            onClick={() => handleBuy('EXPAND_MAP')}
            className={`px-4 py-2.5 min-h-[44px] rounded-lg text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              expandState.disabled
                ? 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] cursor-pointer'
            }`}
          >
            {expandState.label}
          </button>
        </div>

        <div className="mt-3.5 rounded-lg bg-[#0C252A] border border-[#FDE68A]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#FDE68A]/85">Mudanza de hábitat (Prestigio · Ciclo {hud.prestigeCycles + 1})</div>
            <div className="text-base font-semibold text-[#F7F1E5]">
              {nextHabitat
                ? nextHabitat.tier === 4
                  ? `Desbloquear: ${nextHabitat.name}`
                  : `Siguiente terrario: ${nextHabitat.name}`
                : `Nuevo ciclo en ${currentHabitat.name}`}
            </div>
            <p className="text-xs text-[#E6D5B8]/85 max-w-xl leading-relaxed">
              Reinicia el día y la expansión al Nivel 1 conservando especies, Perlas, árbol evolutivo y la Pinza automática.
              Ganas <span className="font-mono tabular-nums font-semibold text-[#86EFAC]">×{nextNacarMult} nácar</span> y +15% muda,
              pero los cuidados se vuelven más exigentes.
            </p>
          </div>
          <button
            type="button"
            disabled={!canMoveNow}
            onClick={handleMoveHabitat}
            className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              canMoveNow ? 'bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] cursor-pointer' : 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
            }`}
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>
              {hud.mapLevel < 4 ? `Requiere Nivel 4 · ${hud.habitatAdvanceCost}n` : `Cambiar de hábitat · ${hud.habitatAdvanceCost} nácar`}
            </span>
          </button>
        </div>

        {groups.map((group) => (
          <div key={group} className="mt-6">
            <h3 className="text-sm font-semibold text-[#E6D5B8]/85">{CATEGORY_LABEL[group]}</h3>
            <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {SHOP_CATALOG.filter((item) => item.category === group).map((item) => {
                const state = getItemState(item.id);
                const sp = ADOPT_SPECIES[item.id];
                const discovered = sp ? hud.discoveredSpecies.includes(sp) : true;
                const isPearl = state.currency === 'PERLAS';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-lg bg-[#14373E]/85 border border-[#E6D5B8]/14 p-4 gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#E6D5B8]/65">
                        <span>{CATEGORY_LABEL[item.category]}</span>
                        {sp && (
                          <span className={discovered ? 'text-[#86EFAC]' : 'text-[#F9A8D4]'}>
                            {discovered ? 'Descubierta' : `Nueva especie · +${SPECIES_GUIDE[sp].pearlReward} Perlas`}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-base font-semibold text-[#F7F1E5]">{item.title}</div>
                      <p className="mt-1 text-xs text-[#E6D5B8]/85 leading-relaxed">{item.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={state.disabled}
                      onClick={() => handleBuy(item.id)}
                      className={`w-full px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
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
    </div>
  );
}
