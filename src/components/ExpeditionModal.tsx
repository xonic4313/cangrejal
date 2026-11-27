import { useState } from 'react';
import { Compass, FastForward, Gem, Lock, MapPin, Sparkles, Trees, Waves, X } from 'lucide-react';
import { PERSONALITY_INFO } from '../game/crabTraits';
import {
  EXPEDITION_BAIT_LIST,
  EXPEDITION_BIOMES,
  EXPEDITION_BIOME_LIST,
  EXPEDITION_FIELD_NOTES_NACAR,
  EXPEDITION_RUSH_PEARL_COST,
  getExpeditionTotalCost,
} from '../game/expedition';
import { FOOD_LABELS, SPECIES_GUIDE, STAGE_LABELS } from '../game/speciesInfo';
import type { ExpeditionBaitId, ExpeditionBiomeId, HabitatMode, HudSnapshot } from '../game/types';
import { CrabAvatar } from './CrabAvatar';

interface ExpeditionModalProps {
  hud: HudSnapshot;
  onStartExpedition: (biomeId: ExpeditionBiomeId, baitId: ExpeditionBaitId) => { ok: boolean; message: string };
  onRushExpedition: () => { ok: boolean; message: string };
  onClaimCandidate: (candidateId: string, destination: HabitatMode) => { ok: boolean; message: string };
  onDismissCandidates: () => { ok: boolean; message: string };
  onClose: () => void;
}

export function ExpeditionModal({
  hud,
  onStartExpedition,
  onRushExpedition,
  onClaimCandidate,
  onDismissCandidates,
  onClose,
}: ExpeditionModalProps) {
  const exp = hud.expedition;
  const [selectedBiome, setSelectedBiome] = useState<ExpeditionBiomeId>(exp.biomeId);
  const [selectedBait, setSelectedBait] = useState<ExpeditionBaitId>(exp.baitId);
  const [destination, setDestination] = useState<HabitatMode>(
    hud.terrariumCount < hud.terrariumMaxPopulation ? 'TERRARIUM' : 'BEACH'
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const biome = EXPEDITION_BIOMES[selectedBiome];
  const totalCost = getExpeditionTotalCost(selectedBiome, selectedBait);
  const biomeLocked = hud.habitatTier < biome.minHabitatTier;
  const canLaunch = exp.status === 'IDLE' && !biomeLocked && hud.nacar >= totalCost;

  const terrariumFull = hud.terrariumCount >= hud.terrariumMaxPopulation;
  const beachFull = hud.beachCount >= hud.beachMaxPopulation;

  const activeBiomeInfo = EXPEDITION_BIOMES[exp.biomeId];
  const progressPct =
    exp.totalSec > 0 ? Math.min(100, Math.round(((exp.totalSec - exp.remainingSec) / exp.totalSec) * 100)) : 0;

  const handleLaunch = () => {
    const res = onStartExpedition(selectedBiome, selectedBait);
    setFeedback(res);
  };

  const handleRush = () => {
    const res = onRushExpedition();
    setFeedback(res);
  };

  const handleClaim = (candidateId: string) => {
    const res = onClaimCandidate(candidateId, destination);
    setFeedback(res);
    if (res.ok) {
      onClose();
    }
  };

  const handleDismiss = () => {
    const res = onDismissCandidates();
    setFeedback(res);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#031014]/86"
      role="dialog"
      aria-modal="true"
      aria-label="Expediciones costeras"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar fondo de expediciones"
        className="fixed inset-0 cursor-default bg-transparent"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[93dvh] flex flex-col rounded-2xl bg-[#092026]/98 border border-[#E6D5B8]/18 text-[#F7F1E5] shadow-2xl overflow-hidden">
        {/* Clean Header */}
        <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-[#E6D5B8]/14 bg-[#07181D]">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#F7F1E5] leading-tight">
              Expediciones costeras
            </h2>
            <p className="mt-0.5 text-xs text-[#E6D5B8]/80 tabular-nums truncate">
              Terrario {hud.terrariumCount}/{hud.terrariumMaxPopulation} · Playa {hud.beachCount}/{hud.beachMaxPopulation} ·{' '}
              <span className="text-[#FDE68A]">{hud.nacar} nácar</span> ·{' '}
              <span className="text-[#F9A8D4]">{hud.pearls} Perlas</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar expediciones"
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#12353D] hover:bg-[#194853] text-[#F7F1E5] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.ok
                  ? 'bg-[#123A36] border-[#86EFAC]/35 text-[#86EFAC]'
                  : 'bg-[#3B1D1D] border-[#FCA5A5]/35 text-[#FCA5A5]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* STATE 1: READY TO PICK FROM 3 COASTAL SIGHTINGS */}
          {exp.status === 'READY' && exp.candidates.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E6D5B8]/12">
                <div>
                  <div className="text-xs font-semibold text-[#67E8F9] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {exp.kind === 'COASTAL_SIGHTING'
                        ? `Avistamiento natural cerca de ${activeBiomeInfo.name}`
                        : `Resultados de expedición · ${activeBiomeInfo.name}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#E6D5B8]/80">
                    Elige 1 ejemplar para recibir en tu santuario (+{EXPEDITION_FIELD_NOTES_NACAR} nácar extra por registro de campo).
                  </p>
                </div>

                {/* Habitat Target Switch */}
                <div className="inline-flex items-center gap-1 rounded-xl bg-[#07181D] border border-[#E6D5B8]/14 p-1 shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setDestination('TERRARIUM')}
                    className={`flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      destination === 'TERRARIUM'
                        ? 'bg-[#D95D39] text-[#FFFDF9]'
                        : 'text-[#E6D5B8]/80 hover:bg-[#13353D]'
                    }`}
                  >
                    <Trees className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Terrario {hud.terrariumCount}/{hud.terrariumMaxPopulation}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDestination('BEACH')}
                    className={`flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      destination === 'BEACH'
                        ? 'bg-[#1D545E] text-[#E0F2FE] border border-[#67E8F9]/35'
                        : 'text-[#E6D5B8]/80 hover:bg-[#13353D]'
                    }`}
                  >
                    <Waves className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Playa {hud.beachCount}/{hud.beachMaxPopulation}
                    </span>
                  </button>
                </div>
              </div>

              {(destination === 'TERRARIUM' && terrariumFull) || (destination === 'BEACH' && beachFull) ? (
                <div className="rounded-xl bg-[#3B2614]/85 border border-[#FDE68A]/35 px-3.5 py-2.5 text-xs text-[#FDE68A]">
                  El destino seleccionado está lleno. Cambia al otro hábitat arriba o amplía el recinto en Tienda.
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {exp.candidates.map((cand) => {
                  const sp = SPECIES_GUIDE[cand.species];
                  const persona = PERSONALITY_INFO[cand.personality];
                  const destFull = destination === 'TERRARIUM' ? terrariumFull : beachFull;

                  return (
                    <article
                      key={cand.id}
                      className="flex flex-col justify-between gap-3 rounded-xl bg-[#0F2C34] border border-[#E6D5B8]/18 p-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <CrabAvatar species={cand.species} sizeClass="w-12 h-12" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-display text-base font-bold text-[#F7F1E5] truncate">
                                {cand.name}
                              </h3>
                              {cand.isNewSpecies && (
                                <span className="text-[11px] font-semibold text-[#F9A8D4] shrink-0">
                                  Nueva · +{sp.pearlReward}P
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-medium truncate" style={{ color: sp.accentHex }}>
                              {sp.commonName}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#E6D5B8]/70">
                              {STAGE_LABELS[cand.stage]} · {cand.sex === 'M' ? 'Macho' : 'Hembra'} · {sp.rarity}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-[#E6D5B8]/88 leading-relaxed">{cand.sightingNote}</p>

                        <div className="pt-2 border-t border-[#E6D5B8]/10 text-[11px] text-[#E6D5B8]/78 space-y-1">
                          <div>
                            Carácter: <span className="text-[#F7F1E5] font-medium">{persona.label}</span> · Favorita:{' '}
                            <span className="text-[#F7F1E5] font-medium">{FOOD_LABELS[cand.favoriteFood].label}</span>
                          </div>
                          <div className="font-mono tabular-nums text-[#86EFAC]">
                            +{cand.passiveNacar} nácar/ciclo · Vínculo {cand.bond}% · Calcio {cand.calcium}%
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={destFull}
                        onClick={() => handleClaim(cand.id)}
                        className={`w-full px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                          destFull
                            ? 'bg-[#173941] text-[#E6D5B8]/45 cursor-not-allowed'
                            : 'bg-[#D95D39] hover:bg-[#E76F51] text-[#FFFDF9] cursor-pointer shadow-md'
                        }`}
                      >
                        Acoger en {destination === 'TERRARIUM' ? 'Terrario' : 'Playa'}
                      </button>
                    </article>
                  );
                })}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#12333B] hover:bg-[#194650] border border-[#E6D5B8]/14 text-xs font-medium text-[#E6D5B8] cursor-pointer"
                >
                  Dejarlos seguir y anotar fauna (+{EXPEDITION_FIELD_NOTES_NACAR} nácar)
                </button>
              </div>
            </div>
          )}

          {/* STATE 2: EXPEDITION IN PROGRESS */}
          {exp.status === 'IN_PROGRESS' && (
            <div className="rounded-2xl bg-[#0D2A31] border border-[#67E8F9]/30 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#67E8F9]">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Explorando {activeBiomeInfo.name}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#E6D5B8]/85">{activeBiomeInfo.description}</p>
                </div>
                <div className="font-mono tabular-nums text-2xl font-bold text-[#FDE68A] shrink-0">
                  {exp.remainingSec}s
                </div>
              </div>

              <div className="h-2.5 rounded-full bg-[#07181D] border border-[#E6D5B8]/10 overflow-hidden">
                <div
                  className="h-full bg-[#67E8F9] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#E6D5B8]/75">
                  Regresará con 3 avistamientos distintos para que elijas uno.
                </span>
                <button
                  type="button"
                  disabled={hud.pearls < EXPEDITION_RUSH_PEARL_COST}
                  onClick={handleRush}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    hud.pearls >= EXPEDITION_RUSH_PEARL_COST
                      ? 'bg-[#4A1D3A] hover:bg-[#5E2549] border border-[#F9A8D4]/40 text-[#FBCFE8] cursor-pointer'
                      : 'bg-[#173941] text-[#E6D5B8]/45 cursor-not-allowed'
                  }`}
                >
                  <FastForward className="w-4 h-4 shrink-0" />
                  <span>Acelerar regreso · {EXPEDITION_RUSH_PEARL_COST}</span>
                  <Gem className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: IDLE - PLAN NEW EXPEDITION */}
          {exp.status === 'IDLE' && (
            <div className="space-y-5">
              {/* Step 1: Biome Cards */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#E6D5B8]/80">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#67E8F9]" />
                    1. Elige zona costera a explorar
                  </span>
                  <span className="text-[11px] font-normal text-[#E6D5B8]/65">
                    Encuentras 3 ejemplares y eliges 1
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EXPEDITION_BIOME_LIST.map((b) => {
                    const locked = hud.habitatTier < b.minHabitatTier;
                    const active = selectedBiome === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={locked}
                        onClick={() => setSelectedBiome(b.id)}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                          locked
                            ? 'bg-[#0B2127]/65 border-[#E6D5B8]/10 opacity-55 cursor-not-allowed'
                            : active
                            ? 'bg-[#133B45] border-[#FDE68A]/60 cursor-pointer shadow-lg'
                            : 'bg-[#0E2A31] border-[#E6D5B8]/14 hover:bg-[#12353D] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#F7F1E5] flex items-center gap-1.5">
                              {locked && <Lock className="w-3.5 h-3.5 text-[#E6D5B8]/60 shrink-0" />}
                              <span>{b.name}</span>
                            </div>
                            <div className="text-[11px] font-medium mt-0.5" style={{ color: b.accentHex }}>
                              {b.subtitle}
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-[#FDE68A] shrink-0">
                            {locked ? `Hábitat ${b.minHabitatTier}` : `${b.cost}n · ${b.durationSec}s`}
                          </span>
                        </div>
                        <p className="text-xs text-[#E6D5B8]/80 leading-relaxed">{b.description}</p>
                        <div className="text-[11px] text-[#E6D5B8]/65">
                          Fauna:{' '}
                          {b.speciesWeights
                            .map((w) =>
                              SPECIES_GUIDE[w.species].commonName
                                .replace(/^Cangrejo\s+de\s+los\s+/i, '')
                                .replace(/^Cangrejo\s+de\s+/i, '')
                                .replace(/^Cangrejo\s+/i, '')
                            )
                            .join(' · ')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Bait Selection */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#E6D5B8]/80">2. Añade un cebo ecológico (opcional)</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {EXPEDITION_BAIT_LIST.map((bait) => {
                    const active = selectedBait === bait.id;
                    return (
                      <button
                        key={bait.id}
                        type="button"
                        onClick={() => setSelectedBait(bait.id)}
                        className={`flex flex-col justify-between gap-1.5 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#133A43] border-[#67E8F9]/60 text-[#FFFDF9]'
                            : 'bg-[#0C242A] border-[#E6D5B8]/12 text-[#E6D5B8]/85 hover:bg-[#113139]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span>{bait.name}</span>
                          <span className="font-mono tabular-nums text-[#FDE68A]">
                            {bait.extraCost > 0 ? `+${bait.extraCost}n` : 'Gratis'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#E6D5B8]/75 leading-relaxed">{bait.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Launch Bar */}
              <div className="pt-2 border-t border-[#E6D5B8]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#E6D5B8]/80">
                  Destino seleccionado: <strong className="text-[#F7F1E5]">{biome.name}</strong> · Duración{' '}
                  <span className="font-mono tabular-nums text-[#67E8F9]">{biome.durationSec}s</span>
                </div>
                <button
                  type="button"
                  disabled={!canLaunch}
                  onClick={handleLaunch}
                  className={`flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    canLaunch
                      ? 'bg-[#D95D39] hover:bg-[#E76F51] text-[#FFFDF9] cursor-pointer shadow-lg'
                      : 'bg-[#173941] text-[#E6D5B8]/45 cursor-not-allowed'
                  }`}
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Iniciar expedición · {totalCost} nácar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
