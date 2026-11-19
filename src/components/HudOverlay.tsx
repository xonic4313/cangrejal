import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Dna,
  Droplets,
  Eye,
  FastForward,
  Gem,
  Heart,
  Pause,
  Pencil,
  ScrollText,
  Shell,
  Shovel,
  ShoppingBag,
  Sprout,
  Star,
  Target,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PERSONALITY_INFO } from '../game/crabTraits';
import {
  DECOR_LABELS,
  FOOD_LABELS,
  HABITAT_TIERS,
  MAP_LEVEL_INFO,
  SEASON_INFO,
  SPECIES_GUIDE,
  STAGE_LABELS,
  TERRARIUM_WEATHER_LABELS,
  WEATHER_LABELS,
} from '../game/speciesInfo';
import type { CrabRosterEntry, DecorKind, FoodKind, HudSnapshot, ToolId } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  activeTool: ToolId;
  activeFoodKind: FoodKind;
  activeDecorKind: DecorKind;
  muted: boolean;
  isTouch?: boolean;
  onSelectTool: (tool: ToolId) => void;
  onSelectFoodKind: (kind: FoodKind) => void;
  onSelectDecorKind: (kind: DecorKind) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenGuide: () => void;
  onOpenShop: () => void;
  onOpenLog: () => void;
  onOpenEvolution: () => void;
  onCareSelected: () => void;
  onDigSelected: () => void;
  onClearInspect: () => void;
  onSelectCrab: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onSetTimeScale: (scale: number) => void;
}

const TOOLS: { id: ToolId; label: string; keyHint: string; icon: typeof Eye; tip: string }[] = [
  { id: 'OBSERVE', label: 'Observar', keyHint: '1', icon: Eye, tip: 'Clic: inspeccionar/cuidar · Arrastrar: cargar cangrejos · Raspar hongos' },
  { id: 'DIG', label: 'Excavar', keyHint: '2', icon: Shovel, tip: 'Rescata atrapados, recoge exuvias, desentierra tesoros y elimina hongos' },
  { id: 'FEED', label: 'Alimentar', keyHint: '3', icon: Utensils, tip: 'Deja comida; si la comen ganas vínculo (más con su favorita)' },
  { id: 'MIST', label: 'Rociar', keyHint: '4', icon: Droplets, tip: 'Hidrata (mantén pulsado). ¡Cuidado! El exceso de humedad cría hongos' },
  { id: 'PLANT', label: 'Mangle', keyHint: '5', icon: Sprout, tip: 'Planta mangles (24 nácar): sombra, hojas y +2 de capacidad' },
  { id: 'DECOR', label: 'Decorar', keyHint: '6', icon: Shell, tip: 'Corales, rocas y algas: +felicidad; los decoradores se camuflan' },
];

const FOOD_KINDS: FoodKind[] = ['DETRITUS', 'MANGROVE_LEAF', 'CALCIUM'];
const DECOR_KINDS: DecorKind[] = ['CORAL', 'DECOR_ROCK', 'SEAGRASS'];

const NEED_LABELS: Record<CrabRosterEntry['needs'][number], { label: string; cls: string }> = {
  HAMBRE: { label: 'Hambre', cls: 'bg-[#365314] text-[#D9F99D]' },
  SED: { label: 'Sed', cls: 'bg-[#1E3A8A] text-[#BFDBFE]' },
  SALUD: { label: 'Débil', cls: 'bg-[#7F1D1D] text-[#FECACA]' },
  ATRAPADO: { label: 'Atrapado', cls: 'bg-[#78350F] text-[#FDE68A]' },
  MUDA: { label: 'Mudando', cls: 'bg-[#164E63] text-[#A5F3FC]' },
  CONCHA: { label: 'Concha', cls: 'bg-[#7C2D12] text-[#FED7AA]' },
  HONGO: { label: 'Hongo', cls: 'bg-[#3F6212] text-[#ECFCCB]' },
};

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

export function HudOverlay({
  hud,
  activeTool,
  activeFoodKind,
  activeDecorKind,
  muted,
  isTouch = false,
  onSelectTool,
  onSelectFoodKind,
  onSelectDecorKind,
  onToggleMute,
  onPause,
  onOpenGuide,
  onOpenShop,
  onOpenLog,
  onOpenEvolution,
  onCareSelected,
  onDigSelected,
  onClearInspect,
  onSelectCrab,
  onToggleFavorite,
  onRename,
  onSetTimeScale,
}: HudOverlayProps) {
  const isTerrarium = hud.habitatTier < 4;
  const weatherInfo = isTerrarium ? TERRARIUM_WEATHER_LABELS[hud.weather] : WEATHER_LABELS[hud.weather];
  const weatherWarn = hud.weather !== 'DESPEJADO';
  const habitatInfo = HABITAT_TIERS[hud.habitatTier];
  const seasonInfo = SEASON_INFO[hud.season];
  const totalSpecies = Object.keys(SPECIES_GUIDE).length;
  const inspect = hud.selectedInspect;
  const crabInfo = inspect?.crab;

  const [rosterOpen, setRosterOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [hoverTool, setHoverTool] = useState<ToolId | null>(null);

  useEffect(() => {
    setRenaming(false);
  }, [inspect?.id]);

  const inNeed = hud.roster.filter((r) => r.needs.some((n) => n !== 'MUDA')).length;
  const crowded = hud.crabCount > hud.maxPopulation;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 md:p-5 select-none safe-pad">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5 max-w-[min(52rem,58vw)]">
          <div className="pointer-events-auto rounded-lg bg-[#0E2429]/70 backdrop-blur-[2px] border border-[#E6D5B8]/14 px-3 py-1.5 text-[#F7F1E5]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium">
              <span className="font-mono tabular-nums text-[#FDE68A] font-semibold">Día {hud.day}</span>
              <span
                title={`${seasonInfo.foodEffectDesc} · ${seasonInfo.moltEffectDesc}`}
                className="font-semibold cursor-help"
                style={{ color: seasonInfo.accentHex }}
              >
                {seasonInfo.label}
              </span>
              <span className="text-[#E6D5B8]/85" title={weatherInfo.effect}>{weatherInfo.title}</span>
              <span
                className={`font-mono tabular-nums ${crowded ? 'text-[#FCA5A5]' : 'text-[#E6D5B8]'}`}
                title={crowded ? 'Sobrepoblación: estrés y peleas. Planta mangles o expande.' : 'Población / capacidad'}
              >
                {hud.crabCount}/{hud.maxPopulation} 🦀
              </span>
              <span className="font-mono tabular-nums text-[#E6D5B8]/85">{hud.speciesPresent}/{totalSpecies} spp.</span>
              <span className={`font-mono tabular-nums ${hud.ecosystemHealth < 45 ? 'text-[#FCA5A5]' : 'text-[#86EFAC]'}`} title="Salud del ecosistema">
                ❤ {hud.ecosystemHealth}%
              </span>
              <span
                className={`font-mono tabular-nums ${
                  hud.happinessAvg >= 75 ? 'text-[#86EFAC]' : hud.happinessAvg < 45 ? 'text-[#FDE68A]' : 'text-[#E6D5B8]/85'
                }`}
                title="Felicidad media"
              >
                😊 {hud.happinessAvg}%
              </span>
              <span className="font-mono tabular-nums text-[#FDE68A] font-semibold">{hud.nacar} nácar</span>
              <span className="font-mono tabular-nums text-[#E6D5B8]/70" title="Producción pasiva">+{hud.nacarPerMin}/min</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#F9A8D4] font-semibold">
                <Gem className="w-3 h-3" /> {hud.pearls}
              </span>
              {hud.frenzyTimer > 0 && (
                <span className="rounded px-1.5 py-px bg-[#FDE68A]/15 text-[#FDE68A] font-semibold font-mono tabular-nums">
                  Frenesí {hud.frenzyTimer}s
                </span>
              )}
              {hud.moltBoostTimer > 0 && (
                <span className="rounded px-1.5 py-px bg-[#67E8F9]/15 text-[#67E8F9] font-semibold font-mono tabular-nums">
                  Ecdisis {hud.moltBoostTimer}s
                </span>
              )}
              {hud.moldCount > 0 && (
                <span className="rounded px-1.5 py-px bg-[#D9F99D]/15 text-[#D9F99D] font-semibold" title="Raspa con Observar o excava">
                  🍄 {hud.moldCount}
                </span>
              )}
              {hud.rottenCount > 0 && (
                <span className="rounded px-1.5 py-px bg-[#78716C]/25 text-[#D6D3D1] font-semibold" title="Haz clic para retirar restos podridos">
                  💩 {hud.rottenCount}
                </span>
              )}
            </div>
            {hud.predatorWarning && (
              <div className="mt-0.5 text-xs font-semibold text-[#FCA5A5]">
                {hud.predatorAlertText || 'Alerta: Ave costera sobrevolando el estuario'}
              </div>
            )}
          </div>

          {/* Quests */}
          {hud.quests.length > 0 && (
            <div className="pointer-events-auto w-72 rounded-lg bg-[#0E2429]/70 backdrop-blur-[2px] border border-[#E6D5B8]/14 text-[#F7F1E5]">
              <button
                type="button"
                onClick={() => setQuestsOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-semibold text-[#FDE68A] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Encargos ({hud.quests.filter((q) => q.done).length}/{hud.quests.length})
                </span>
                {questsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {questsOpen && (
                <div className="px-2.5 pb-2 space-y-2">
                  {hud.quests.map((q) => (
                    <div key={q.id} className={q.done ? 'opacity-90' : ''}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={q.done ? 'text-[#86EFAC] font-semibold' : 'text-[#E6D5B8]'}>
                          {q.done ? '✓ ' : ''}
                          {q.title}
                        </span>
                        <span className="font-mono tabular-nums text-[#E6D5B8]/70 shrink-0">
                          {q.progress}/{q.target}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-[#1C3D45] overflow-hidden">
                          <div
                            className={`h-full ${q.done ? 'bg-[#4ADE80]' : 'bg-[#FDE68A]'}`}
                            style={{ width: `${Math.round((q.progress / q.target) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-[#E6D5B8]/60 shrink-0">
                          +{q.rewardNacar}n · +{q.rewardPearls}P
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-right utility buttons + colony roster */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="pointer-events-auto flex flex-wrap justify-end items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center gap-2 px-3.5 h-11 rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Tienda</span>
              <span className="hidden md:inline font-mono text-[11px] opacity-70">T</span>
            </button>
            <button
              type="button"
              onClick={onOpenEvolution}
              className="flex items-center gap-2 px-3.5 h-11 rounded-lg bg-[#0E2429]/88 hover:bg-[#173A42] border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Dna className="w-4 h-4 text-[#67E8F9]" />
              <span className="hidden md:inline">Evolución</span>
            </button>
            <button
              type="button"
              onClick={onOpenLog}
              className="flex items-center gap-2 px-3.5 h-11 rounded-lg bg-[#0E2429]/88 hover:bg-[#173A42] border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScrollText className="w-4 h-4 text-[#E6D5B8]" />
              <span className="hidden md:inline">Bitácora</span>
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Guía"
              className="flex items-center gap-2 px-3.5 h-11 rounded-lg bg-[#0E2429]/88 hover:bg-[#173A42] border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#E6D5B8]" />
              <span className="hidden md:inline">Guía</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#0E2429]/88 hover:bg-[#173A42] border border-[#E6D5B8]/18 text-[#F7F1E5] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausa"
              className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#0E2429]/88 hover:bg-[#173A42] border border-[#E6D5B8]/18 text-[#F7F1E5] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4 text-[#E6D5B8]" />
            </button>
          </div>

          <div className="pointer-events-auto hidden lg:block w-64 rounded-lg bg-[#0E2429]/70 backdrop-blur-[2px] border border-[#E6D5B8]/14 text-[#F7F1E5]">
            <button
              type="button"
              onClick={() => setRosterOpen((v) => !v)}
              className="w-full flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {inNeed > 0 ? (
                <span className="w-2 h-2 rounded-full bg-[#F87171] animate-pulse shrink-0" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#4ADE80] shrink-0" />
              )}
              <span className="text-[#E6D5B8]">Colonia</span>
              <span className="font-mono tabular-nums text-[#E6D5B8]/70">{hud.crabCount}</span>
              <span className="ml-auto inline-flex items-center gap-1">
                {inNeed > 0 && (
                  <span className="rounded px-1.5 py-px bg-[#7F1D1D]/60 text-[#FECACA] font-mono tabular-nums">
                    {inNeed}!
                  </span>
                )}
                {rosterOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>
            {rosterOpen && (
              <div className="max-h-[30vh] overflow-y-auto px-1 pb-1 space-y-0.5">
                {hud.roster.map((r) => {
                  const selected = inspect?.id === r.id;
                  const sp = SPECIES_GUIDE[r.species];
                  const needText = r.needs.map((n) => NEED_LABELS[n].label).join(', ');
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectCrab(r.id)}
                      title={
                        `${STAGE_LABELS[r.stage]} · ${PERSONALITY_INFO[r.personality].label}` +
                        (r.burrowed ? ' · bajo tierra' : '') +
                        (needText ? ' · Necesita: ' + needText : '')
                      }
                      className={`w-full text-left rounded-md px-1.5 py-1 cursor-pointer transition-colors ${
                        selected ? 'bg-[#1D4E56]' : 'hover:bg-[#173A42]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: sp.accentHex }} />
                        <span className="text-xs font-semibold truncate">
                          {r.isFavorite && <Star className="inline w-3 h-3 mr-0.5 fill-[#FDE68A] text-[#FDE68A] -mt-0.5" />}
                          {r.name}
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1 shrink-0">
                          {r.health < 45 && <span className="w-1.5 h-1.5 rounded-full bg-[#F87171]" />}
                          {r.happiness < 35 && <span className="w-1.5 h-1.5 rounded-full bg-[#FDE68A]" />}
                          <Hearts bond={r.bond} size="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Row */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-left Field Inspector */}
        <div className="w-72 hidden sm:block">
          {inspect && (
            <div className="pointer-events-auto rounded-lg bg-[#0E2429]/78 backdrop-blur-[2px] border border-[#E6D5B8]/18 p-3 text-[#F7F1E5] max-h-[44vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-2">
                {renaming && crabInfo ? (
                  <form
                    className="flex items-center gap-1.5 flex-1"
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
                      className="flex-1 min-w-0 rounded-md bg-[#173A42] border border-[#E6D5B8]/25 px-2 py-1 text-sm text-[#F7F1E5] outline-none focus:border-[#FDE68A]"
                      aria-label="Nuevo nombre"
                    />
                    <button type="submit" className="px-2 py-1 rounded-md bg-[#D95D39] text-xs font-semibold cursor-pointer">
                      OK
                    </button>
                  </form>
                ) : (
                  <div className="text-sm font-semibold leading-snug text-[#F7F1E5]">{inspect.title}</div>
                )}
                <div className="flex items-center gap-0.5 shrink-0">
                  {crabInfo && !renaming && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setNameDraft(crabInfo.name);
                          setRenaming(true);
                        }}
                        aria-label="Renombrar"
                        title="Renombrar"
                        className="p-1 rounded text-[#E6D5B8]/70 hover:text-[#F7F1E5] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(inspect.id)}
                        aria-label={crabInfo.isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
                        title="Favorito: siempre muestra su nombre y aparece primero"
                        className="p-1 rounded cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${crabInfo.isFavorite ? 'fill-[#FDE68A] text-[#FDE68A]' : 'text-[#E6D5B8]/70 hover:text-[#FDE68A]'}`}
                        />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onClearInspect}
                    aria-label="Cerrar inspección"
                    className="text-sm text-[#E6D5B8]/65 hover:text-[#F7F1E5] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              </div>
              <div className="mt-0.5 text-xs text-[#E6D5B8]/80">{inspect.subtitle}</div>

              {crabInfo && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span
                      className="rounded px-1.5 py-0.5 font-semibold"
                      style={{
                        color: PERSONALITY_INFO[crabInfo.personality].accentHex,
                        backgroundColor: `${PERSONALITY_INFO[crabInfo.personality].accentHex}22`,
                      }}
                      title={crabInfo.personalityDesc}
                    >
                      {crabInfo.personalityLabel}
                    </span>
                    <span className="text-[#E6D5B8]/75">Favorita: {crabInfo.favoriteFoodLabel.toLowerCase()}</span>
                  </div>
                  <p className="text-[11px] text-[#E6D5B8]/70 leading-snug">{crabInfo.personalityDesc}</p>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#FDA4AF] font-semibold">
                        <Hearts bond={crabInfo.bond} /> {crabInfo.bondLabel}
                      </span>
                      <span className="font-mono tabular-nums text-[#E6D5B8]/70">{crabInfo.bond}%</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full rounded-full bg-[#1C3D45] overflow-hidden">
                      <div className="h-full bg-[#FDA4AF]" style={{ width: `${crabInfo.bond}%` }} />
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#E6D5B8]/65">{crabInfo.bondPerk}</div>
                  </div>
                </div>
              )}

              {inspect.evolutionLabel && (
                <div className="mt-1 text-xs font-semibold text-[#67E8F9]">Mutación activa: {inspect.evolutionLabel}</div>
              )}

              <div className="mt-3 space-y-1.5">
                {inspect.details.map((d) => (
                  <div key={d.label} className="space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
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
                      <div className="h-1.5 w-full rounded-full bg-[#1C3D45] overflow-hidden">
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

              {crabInfo && crabInfo.biography.length > 0 && (
                <ul className="mt-2.5 pt-2 border-t border-[#E6D5B8]/12 space-y-0.5 text-[11px] text-[#E6D5B8]/80 leading-snug">
                  {crabInfo.biography.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}

              <p className="mt-2.5 pt-2 border-t border-[#E6D5B8]/12 text-xs text-[#E6D5B8]/90 leading-relaxed">{inspect.note}</p>

              {(crabInfo || inspect.canDig) && (
                <div className="mt-2.5 flex items-center gap-2">
                  {crabInfo && (
                    <button
                      type="button"
                      disabled={!inspect.canCare}
                      onClick={onCareSelected}
                      className={`flex-1 px-3 py-1.5 min-h-[34px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        inspect.canCare
                          ? 'bg-[#1D545E] hover:bg-[#256975] text-[#F7F1E5] cursor-pointer'
                          : 'bg-[#1D434B] text-[#E6D5B8]/45 cursor-not-allowed'
                      }`}
                    >
                      {inspect.canCare ? 'Limpiar branquias' : `Limpio · ${crabInfo.careCooldown}s`}
                    </button>
                  )}
                  {inspect.canDig && (
                    <button
                      type="button"
                      onClick={onDigSelected}
                      className="flex-1 px-3 py-1.5 min-h-[34px] rounded-md bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Excavar ahora
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom-center Tool Dock */}
        <div className="pointer-events-auto mx-auto flex flex-col items-center gap-2">
          {hud.carryingName && (
            <div className="rounded-lg bg-[#0E2429]/92 border border-[#93C5FD]/40 px-3 py-1.5 text-xs font-semibold text-[#93C5FD]">
              Cargando a {hud.carryingName} · suelta el clic para dejarlo (en el agua se refresca)
            </div>
          )}
          {isTouch && !hud.carryingName && !hoverTool && activeTool === 'OBSERVE' && (
            <div className="rounded-md bg-[#0E2429]/65 px-2 py-1 text-[10px] text-[#E6D5B8]/70 text-center">
              Toca: inspeccionar/cuidar · Arrastra: cargar · Mantén pulsado: guiar
            </div>
          )}
          {hoverTool && !hud.carryingName && (
            <div className="max-w-sm rounded-md bg-[#0E2429]/80 px-2 py-1 text-[11px] text-[#E6D5B8]/90 text-center">
              {TOOLS.find((t) => t.id === hoverTool)?.tip}
            </div>
          )}

          {activeTool === 'FEED' && (
            <div className="flex items-center gap-1 rounded-lg bg-[#0E2429]/78 backdrop-blur-[2px] border border-[#E6D5B8]/16 p-1">
              {FOOD_KINDS.map((kind) => {
                const info = FOOD_LABELS[kind];
                const selected = activeFoodKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onSelectFoodKind(kind)}
                    title={info.hint}
                    className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selected ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                    }`}
                  >
                    {info.label} · {info.cost}n
                  </button>
                );
              })}
            </div>
          )}

          {activeTool === 'DECOR' && (
            <div className="flex items-center gap-1 rounded-lg bg-[#0E2429]/78 backdrop-blur-[2px] border border-[#E6D5B8]/16 p-1">
              {DECOR_KINDS.map((kind) => {
                const info = DECOR_LABELS[kind];
                const selected = activeDecorKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onSelectDecorKind(kind)}
                    title={info.hint}
                    className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selected ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                    }`}
                  >
                    {info.label} · {info.cost}n
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-[#0E2429]/72 backdrop-blur-[2px] border border-[#E6D5B8]/14 p-1">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  onMouseEnter={() => setHoverTool(tool.id)}
                  onMouseLeave={() => setHoverTool(null)}
                  aria-label={`${tool.label}: ${tool.tip}`}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-md text-xs md:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42] hover:text-[#F7F1E5]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={isTouch ? 'inline' : 'hidden md:inline'}>{tool.label}</span>
                  <span className={`font-mono text-[10px] opacity-60 ${isTouch ? 'hidden' : 'hidden md:inline'}`}>{tool.keyHint}</span>
                </button>
              );
            })}
            <span className="w-px self-stretch bg-[#E6D5B8]/15 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onSetTimeScale(hud.timeScale >= 3 ? 1 : hud.timeScale + 1)}
              title="Velocidad de simulación (F)"
              aria-label={`Velocidad ×${hud.timeScale}`}
              className={`flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-md text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hud.timeScale > 1 ? 'bg-[#1D4E56] text-[#FDE68A]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
              }`}
            >
              <FastForward className="w-4 h-4" />
              <span className="font-mono tabular-nums">×{hud.timeScale}</span>
            </button>
          </div>
        </div>

        {/* Bottom-right Habitat & Soil Summary */}
        <div className="hidden lg:flex flex-col items-end gap-1.5 text-right">
          {hud.canAdvanceHabitat && (
            <button
              type="button"
              onClick={onOpenShop}
              className="pointer-events-auto px-3 py-1.5 min-h-[36px] rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Listo para cambiar de hábitat · Ir a Tienda
            </button>
          )}
          <div className="pointer-events-none inline-block rounded-lg bg-[#0E2429]/65 backdrop-blur-[2px] border border-[#E6D5B8]/12 px-2.5 py-1 text-[11px] leading-snug text-[#E6D5B8]/80 font-mono tabular-nums">
            {habitatInfo.name} · ×{hud.nacarMultiplier.toFixed(2)}
            <br />
            {MAP_LEVEL_INFO[hud.mapLevel].name.replace('Nivel ', 'Nv.')}
            {hud.difficultyMultiplier > 1 && ` · Dif. ×${hud.difficultyMultiplier.toFixed(2)}`}
          </div>
        </div>
      </div>
    </div>
  );
}
