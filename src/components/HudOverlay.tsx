import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Dna,
  Droplets,
  Eye,
  EyeOff,
  FastForward,
  Gem,
  Heart,
  PackageOpen,
  Pause,
  ScrollText,
  Shell,
  Shovel,
  ShoppingBag,
  Sprout,
  Star,
  Target,
  Trees,
  Trophy,
  Utensils,
  Volume2,
  VolumeX,
  Waves,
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
import type { CrabAccessory, CrabAura, CrabRosterEntry, DecorKind, FoodKind, HabitatMode, HudSnapshot, ToolId } from '../game/types';
import { CrabCompanionCard } from './CrabCompanionCard';

interface HudOverlayProps {
  hud: HudSnapshot;
  activeTool: ToolId;
  activeFoodKind: FoodKind;
  activeDecorKind: DecorKind;
  muted: boolean;
  isTouch?: boolean;
  zenMode?: boolean;
  onToggleZenMode?: () => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectFoodKind: (kind: FoodKind) => void;
  onSelectDecorKind: (kind: DecorKind) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenGuide: () => void;
  onOpenShop: () => void;
  onOpenInventory: () => void;
  onOpenChest: () => void;
  onOpenLog: () => void;
  onOpenEvolution: () => void;
  onCareSelected: () => void;
  onOfferTreatSelected: () => void;
  onCallSelected: () => void;
  onDigSelected: () => void;
  onClearInspect: () => void;
  onSelectCrab: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onCustomizeCrab: (id: string, patch: { glaze?: string | null; accessory?: CrabAccessory; aura?: CrabAura }) => void;
  onSwitchHabitat: (mode: HabitatMode) => void;
  onTransferCrab: (id: string, destination: HabitatMode) => void;
  onSetTimeScale: (scale: number) => void;
}

const TOOLS: { id: ToolId; label: string; shortLabel: string; keyHint: string; icon: typeof Eye; tip: string }[] = [
  { id: 'OBSERVE', label: 'Observar', shortLabel: 'Obs.', keyHint: '1', icon: Eye, tip: 'Toca: inspeccionar/acariciar · Arrastra: cargar cangrejos · Raspa hongos' },
  { id: 'DIG', label: 'Excavar', shortLabel: 'Excav.', keyHint: '2', icon: Shovel, tip: 'Rescata atrapados, recoge exuvias, desentierra tesoros y elimina hongos' },
  { id: 'FEED', label: 'Alimentar', shortLabel: 'Comer', keyHint: '3', icon: Utensils, tip: 'Deja comida; si la comen ganas vínculo (más con su favorita)' },
  { id: 'MIST', label: 'Rociar', shortLabel: 'Rociar', keyHint: '4', icon: Droplets, tip: 'Hidrata (mantén pulsado). ¡Cuidado! El exceso de humedad cría hongos' },
  { id: 'PLANT', label: 'Mangle', shortLabel: 'Mangle', keyHint: '5', icon: Sprout, tip: 'Planta mangles (24 nácar): sombra anti-aves, oxígeno y hojas' },
  { id: 'DECOR', label: 'Decorar', shortLabel: 'Decor.', keyHint: '6', icon: Shell, tip: 'Corales, rocas y algas: +felicidad; los decoradores se camuflan' },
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

function Hearts({ bond, size = 'w-2.5 h-2.5' }: { bond: number; size?: string }) {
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
  zenMode = false,
  onToggleZenMode,
  onSelectTool,
  onSelectFoodKind,
  onSelectDecorKind,
  onToggleMute,
  onPause,
  onOpenGuide,
  onOpenShop,
  onOpenInventory,
  onOpenChest,
  onOpenLog,
  onOpenEvolution,
  onCareSelected,
  onOfferTreatSelected,
  onCallSelected,
  onDigSelected,
  onClearInspect,
  onSelectCrab,
  onToggleFavorite,
  onRename,
  onCustomizeCrab,
  onSwitchHabitat,
  onTransferCrab,
  onSetTimeScale,
}: HudOverlayProps) {
  const isTerrarium = hud.activeHabitat === 'TERRARIUM';
  const weatherInfo = isTerrarium ? TERRARIUM_WEATHER_LABELS[hud.weather] : WEATHER_LABELS[hud.weather];
  const habitatInfo = HABITAT_TIERS[hud.habitatTier];
  const seasonInfo = SEASON_INFO[hud.season];
  const totalSpecies = Object.keys(SPECIES_GUIDE).length;
  const inspect = hud.selectedInspect;
  const selectedRosterEntry = inspect?.type === 'CRAB' ? hud.roster.find((r) => r.id === inspect.id) : undefined;
  const selectedIsMolting = selectedRosterEntry?.needs.includes('MUDA') ?? false;

  const [rosterOpen, setRosterOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [hoverTool, setHoverTool] = useState<ToolId | null>(null);

  const inNeed = hud.roster.filter((r) => r.needs.some((n) => n !== 'MUDA')).length;
  const crowded = hud.crabCount > hud.maxPopulation;
  const doneQuests = hud.quests.filter((q) => q.done).length;

  if (zenMode) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between select-none safe-pad-hud">
        <div className="flex items-start justify-between gap-2">
          {hud.predatorWarning ? (
            <div className="rounded-lg bg-[#7F1D1D]/80 backdrop-blur-sm border border-[#FCA5A5]/40 px-3 py-1.5 text-xs font-semibold text-[#FECACA]">
              {hud.predatorAlertText || 'Alerta: Ave costera sobrevolando'}
            </div>
          ) : (
            <span />
          )}
          {onToggleZenMode && (
            <button
              type="button"
              onClick={onToggleZenMode}
              title="Mostrar interfaz (H)"
              aria-label="Mostrar interfaz"
              className="pointer-events-auto flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-[#0E2429]/65 hover:bg-[#173A42]/90 backdrop-blur-sm border border-[#E6D5B8]/20 text-[#E6D5B8] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4" />
              <span>Mostrar HUD</span>
              <span className="hidden md:inline font-mono text-[10px] opacity-65">H</span>
            </button>
          )}
        </div>

        <div className="flex items-end justify-center">
          {hud.carryingName && (
            <div className="rounded-lg bg-[#0E2429]/88 border border-[#93C5FD]/40 px-3 py-1.5 text-xs font-semibold text-[#93C5FD] text-center max-w-[90vw]">
              Cargando a {hud.carryingName} · suelta para dejarlo
            </div>
          )}
        </div>
      </div>
    );
  }

  const telemetryBar = (
    <div className="pointer-events-auto rounded-lg bg-[#0E2429]/64 backdrop-blur-sm border border-[#E6D5B8]/14 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[#F7F1E5] min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs font-medium leading-tight">
        <span className="font-mono tabular-nums text-[#FDE68A] font-semibold">Día {hud.day}</span>
        <span
          title={`${seasonInfo.foodEffectDesc} · ${seasonInfo.moltEffectDesc}`}
          className="hidden min-[390px]:inline font-semibold cursor-help"
          style={{ color: seasonInfo.accentHex }}
        >
          {seasonInfo.label}
        </span>
        <span className="hidden lg:inline text-[#E6D5B8]/80" title={weatherInfo.effect}>
          {weatherInfo.title}
        </span>
        <span
          className={`font-mono tabular-nums ${
            crowded ? 'text-[#FCA5A5]' : hud.crabCount >= hud.maxPopulation ? 'text-[#FDE68A]' : 'text-[#E6D5B8]'
          }`}
          title={
            hud.crabCount >= hud.maxPopulation
              ? `${isTerrarium ? 'Terrario' : 'Playa'} al máximo (${hud.crabCount}/${hud.maxPopulation}): amplía en Tienda o traslada cangrejos.`
              : `Capacidad ${isTerrarium ? 'Terrario' : 'Playa'} · Especies aquí: ${hud.speciesPresent}/${totalSpecies}`
          }
        >
          {hud.crabCount}/{hud.maxPopulation} 🦀
        </span>
        <span
          className={`font-mono tabular-nums ${hud.ecosystemHealth < 45 ? 'text-[#FCA5A5]' : 'text-[#86EFAC]'}`}
          title={`Salud ecosistema · Felicidad ${hud.happinessAvg}%`}
        >
          ❤ {hud.ecosystemHealth}%
        </span>
        <span className="font-mono tabular-nums text-[#FDE68A] font-semibold" title={`+${hud.nacarPerMin} nácar/min`}>
          {hud.nacar}n
          <span className="hidden md:inline text-[11px] font-normal text-[#E6D5B8]/65"> +{hud.nacarPerMin}/m</span>
        </span>
        <span className="inline-flex items-center gap-0.5 sm:gap-1 font-mono tabular-nums text-[#F9A8D4] font-semibold" title="Perlas">
          <Gem className="w-3 h-3" /> {hud.pearls}
        </span>
        {hud.frenzyTimer > 0 && (
          <span className="rounded px-1.5 py-px bg-[#FDE68A]/18 text-[#FDE68A] font-semibold font-mono tabular-nums">
            Frenesí {hud.frenzyTimer}s
          </span>
        )}
        {hud.moltBoostTimer > 0 && (
          <span className="rounded px-1.5 py-px bg-[#67E8F9]/18 text-[#67E8F9] font-semibold font-mono tabular-nums">
            Ecdisis {hud.moltBoostTimer}s
          </span>
        )}
        {hud.moldCount > 0 && (
          <span className="rounded px-1.5 py-px bg-[#D9F99D]/18 text-[#D9F99D] font-semibold" title="Raspa con Observar o excava">
            🍄 {hud.moldCount}
          </span>
        )}
        {hud.rottenCount > 0 && (
          <span className="rounded px-1.5 py-px bg-[#78716C]/30 text-[#D6D3D1] font-semibold" title="Haz clic para retirar restos">
            💩 {hud.rottenCount}
          </span>
        )}
      </div>
      {hud.predatorWarning && (
        <div className="mt-0.5 text-[11px] sm:text-xs font-semibold text-[#FCA5A5]">
          {hud.predatorAlertText || 'Alerta: Ave costera sobrevolando el estuario'}
        </div>
      )}
    </div>
  );

  const questsPopoverButton = hud.quests.length > 0 && (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => {
          setQuestsOpen((v) => !v);
          setRosterOpen(false);
        }}
        className="flex items-center gap-1 sm:gap-1.5 rounded-lg bg-[#0E2429]/65 hover:bg-[#173A42]/85 backdrop-blur-sm border border-[#E6D5B8]/15 px-2 sm:px-2.5 h-8 text-[11px] sm:text-xs font-semibold text-[#FDE68A] cursor-pointer whitespace-nowrap"
      >
        <Target className="w-3.5 h-3.5 shrink-0" />
        <span>Encargos</span>
        <span className="font-mono tabular-nums text-[#E6D5B8]/80">
          {doneQuests}/{hud.quests.length}
        </span>
        {questsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
      {questsOpen && (
        <div className="fixed left-3 right-3 sm:absolute sm:left-0 sm:right-auto mt-1.5 sm:w-72 rounded-xl bg-[#0E2429]/95 backdrop-blur-md border border-[#E6D5B8]/20 p-2.5 space-y-2 shadow-xl text-[#F7F1E5] z-30">
          {hud.quests.map((q) => (
            <div key={q.id} className={q.done ? 'opacity-85' : ''}>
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
  );

  const coloniaPopoverButton = (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => {
          setRosterOpen((v) => !v);
          setQuestsOpen(false);
        }}
        className="flex items-center gap-1 sm:gap-1.5 rounded-lg bg-[#0E2429]/65 hover:bg-[#173A42]/85 backdrop-blur-sm border border-[#E6D5B8]/15 px-2 sm:px-2.5 h-8 text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap"
      >
        <Heart
          className={`w-3.5 h-3.5 shrink-0 ${
            inNeed > 0 ? 'fill-[#FDA4AF] text-[#FDA4AF]' : 'fill-[#86EFAC]/75 text-[#86EFAC]'
          }`}
        />
        <span className="text-[#E6D5B8]">Colonia</span>
        <span className="font-mono tabular-nums text-[#E6D5B8]/80">{hud.crabCount}</span>
        {inNeed > 0 && (
          <span className="rounded px-1.5 py-px bg-[#7F1D1D]/55 text-[#FECACA] font-mono tabular-nums">
            {inNeed}
          </span>
        )}
        {rosterOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#E6D5B8]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#E6D5B8]" />}
      </button>

      {rosterOpen && (
        <div className="fixed left-3 right-3 sm:absolute sm:left-auto sm:right-0 mt-1.5 sm:w-64 rounded-xl bg-[#0E2429]/95 backdrop-blur-md border border-[#E6D5B8]/20 p-1.5 shadow-xl text-[#F7F1E5] z-30">
          <div className="max-h-[38dvh] overflow-y-auto space-y-0.5">
            {hud.roster.map((r) => {
              const selected = inspect?.id === r.id;
              const sp = SPECIES_GUIDE[r.species];
              const needText = r.needs.map((n) => NEED_LABELS[n].label).join(', ');
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSelectCrab(r.id);
                    setRosterOpen(false);
                  }}
                  title={
                    `${STAGE_LABELS[r.stage]} · ${PERSONALITY_INFO[r.personality].label}` +
                    (r.burrowed ? ' · bajo tierra' : '') +
                    (needText ? ' · Necesita: ' + needText : '')
                  }
                  className={`w-full text-left rounded-lg px-2.5 py-2 sm:py-1.5 cursor-pointer transition-colors ${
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
        </div>
      )}
    </div>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between select-none safe-pad-hud">
      {/* Top Perimeter Row */}
      <div className="flex flex-col gap-1.5">
        {/* Mobile portrait (< sm) compact 2-row top bar; sm+ uses wide split perimeter */}
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Left: telemetry (+ Encargos/achievements on sm+) */}
          <div className="flex-1 min-w-0 flex flex-col gap-1.5 max-w-full sm:max-w-[min(46rem,58vw)]">
            {telemetryBar}

            <div className="hidden sm:flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label="Cambiar entre Terrario y Playa"
                className="pointer-events-auto inline-flex items-center rounded-lg bg-[#0E2429]/72 backdrop-blur-sm border border-[#E6D5B8]/16 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSwitchHabitat('TERRARIUM')}
                  title={`Modo Terrario (${hud.terrariumCount}/${hud.terrariumMaxPopulation} cangrejos)`}
                  className={`flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isTerrarium
                      ? 'bg-[#D95D39] text-[#FFFDF9]'
                      : 'text-[#E6D5B8]/80 hover:bg-[#173A42] hover:text-[#F7F1E5]'
                  }`}
                >
                  <Trees className="w-3.5 h-3.5 shrink-0" />
                  <span>Terrario</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-85">
                    {hud.terrariumCount}/{hud.terrariumMaxPopulation}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchHabitat('BEACH')}
                  title={`Modo Playa (${hud.beachCount}/${hud.beachMaxPopulation} cangrejos)`}
                  className={`flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    !isTerrarium
                      ? 'bg-[#1D545E] text-[#E0F2FE] border border-[#67E8F9]/35'
                      : 'text-[#E6D5B8]/80 hover:bg-[#173A42] hover:text-[#F7F1E5]'
                  }`}
                >
                  <Waves className="w-3.5 h-3.5 shrink-0" />
                  <span>Playa</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-85">
                    {hud.beachCount}/{hud.beachMaxPopulation}
                  </span>
                </button>
              </div>
              {questsPopoverButton}
              {hud.achievements.recentUnlock && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#0F2D33]/88 hover:bg-[#173E46] backdrop-blur-sm border border-[#FDE68A]/55 px-2.5 h-8 text-xs text-[#F7F1E5] shadow-md transition-colors cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                  <span className="font-semibold text-[#FDE68A] truncate max-w-[14rem]">{hud.achievements.recentUnlock.title}</span>
                  <span className="font-mono tabular-nums text-[#F9A8D4] font-semibold">
                    +{hud.achievements.recentUnlock.rewardPearls}P
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Right: action buttons (single row on sm+, Tienda+Mute+Pause on < sm) */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onOpenShop}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 h-9 sm:h-10 rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Tienda</span>
                <span className="hidden md:inline font-mono text-[10px] opacity-75">T</span>
              </button>

              <button
                type="button"
                onClick={onOpenInventory}
                title="Inventario: cangrejos, ropa, cofres y terrarios (I)"
                aria-label="Inventario"
                className="relative hidden sm:flex items-center gap-1.5 px-2.5 md:px-3 h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Backpack className="w-4 h-4 text-[#FDE68A]" />
                <span className="hidden md:inline">Inventario</span>
                {hud.inventory.chestsAvailable > 0 && (
                  <span className="px-1.5 py-px rounded bg-[#D95D39] text-[#FFFDF9] font-mono tabular-nums text-[10px] font-semibold">
                    {hud.inventory.chestsAvailable}
                  </span>
                )}
              </button>

              {hud.inventory.chestsAvailable > 0 && (
                <button
                  type="button"
                  onClick={onOpenChest}
                  title="Abrir cofre de pieles y ropa"
                  aria-label="Abrir cofre"
                  className="hidden sm:flex items-center gap-1 px-2.5 h-10 rounded-lg bg-[#2B1D0E]/85 hover:bg-[#3A2713] backdrop-blur-sm border border-[#FDE68A]/45 text-[#FDE68A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PackageOpen className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">Cofre</span>
                  <span className="font-mono tabular-nums">{hud.inventory.chestsAvailable}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenEvolution}
                title="Evolución (E)"
                aria-label="Evolución"
                className="hidden sm:flex items-center gap-1.5 px-2.5 md:px-3 h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Dna className="w-4 h-4 text-[#67E8F9]" />
                <span className="hidden md:inline">Evolución</span>
              </button>
              <button
                type="button"
                onClick={onOpenLog}
                title="Bitácora (B)"
                aria-label="Bitácora"
                className="hidden sm:flex items-center gap-1.5 px-2.5 md:px-3 h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ScrollText className="w-4 h-4 text-[#E6D5B8]" />
                <span className="hidden md:inline">Bitácora</span>
              </button>
              <button
                type="button"
                onClick={onOpenGuide}
                aria-label="Guía y logros"
                className="hidden sm:flex items-center gap-1.5 px-2.5 md:px-3 h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] text-xs md:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#E6D5B8]" />
                <span className="hidden md:inline">Guía</span>
                <span className="hidden xl:inline font-mono tabular-nums text-[11px] text-[#FDE68A]">
                  {hud.achievements.unlockedCount}/{hud.achievements.totalCount}
                </span>
              </button>
              {onToggleZenMode && (
                <button
                  type="button"
                  onClick={onToggleZenMode}
                  title="Vista limpia sin menús (H)"
                  aria-label="Vista limpia sin menús"
                  className="hidden sm:flex items-center justify-center w-10 h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#E6D5B8] transition-colors cursor-pointer"
                >
                  <EyeOff className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
                className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onPause}
                aria-label="Pausa"
                className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4 text-[#E6D5B8]" />
              </button>
            </div>

            <div className="hidden sm:block">{coloniaPopoverButton}</div>
          </div>
        </div>

        {/* Mobile portrait (< sm) slim second row: Terrario/Playa switch + Encargos + Colonia on left, Inventory/Evol/Log/Guide/Zen on right */}
        <div className="flex sm:hidden items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <div
              role="group"
              aria-label="Cambiar entre Terrario y Playa"
              className="pointer-events-auto inline-flex items-center rounded-lg bg-[#0E2429]/78 backdrop-blur-sm border border-[#E6D5B8]/16 p-0.5"
            >
              <button
                type="button"
                onClick={() => onSwitchHabitat('TERRARIUM')}
                aria-label="Modo Terrario"
                className={`flex items-center gap-1 px-1.5 h-7 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isTerrarium ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8]/80'
                }`}
              >
                <Trees className="w-3 h-3 shrink-0" />
                <span className="font-mono tabular-nums">
                  {hud.terrariumCount}/{hud.terrariumMaxPopulation}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchHabitat('BEACH')}
                aria-label="Modo Playa"
                className={`flex items-center gap-1 px-1.5 h-7 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  !isTerrarium ? 'bg-[#1D545E] text-[#E0F2FE]' : 'text-[#E6D5B8]/80'
                }`}
              >
                <Waves className="w-3 h-3 shrink-0" />
                <span className="font-mono tabular-nums">
                  {hud.beachCount}/{hud.beachMaxPopulation}
                </span>
              </button>
            </div>
            {questsPopoverButton}
            {coloniaPopoverButton}
          </div>

          <div className="pointer-events-auto flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenInventory}
              aria-label="Inventario"
              className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] cursor-pointer"
            >
              <Backpack className="w-4 h-4 text-[#FDE68A]" />
              {hud.inventory.chestsAvailable > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#D95D39] text-[#FFFDF9] font-mono text-[9px] font-bold flex items-center justify-center">
                  {hud.inventory.chestsAvailable}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenEvolution}
              aria-label="Evolución"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] cursor-pointer"
            >
              <Dna className="w-4 h-4 text-[#67E8F9]" />
            </button>
            <button
              type="button"
              onClick={onOpenLog}
              aria-label="Bitácora"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] cursor-pointer"
            >
              <ScrollText className="w-4 h-4 text-[#E6D5B8]" />
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Guía y logros"
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#E6D5B8]" />
            </button>
            {onToggleZenMode && (
              <button
                type="button"
                onClick={onToggleZenMode}
                aria-label="Vista limpia sin menús"
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#E6D5B8] cursor-pointer"
              >
                <EyeOff className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {hud.achievements.recentUnlock && (
          <div className="flex sm:hidden">
            <button
              type="button"
              onClick={onOpenGuide}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#0F2D33]/90 hover:bg-[#173E46] backdrop-blur-sm border border-[#FDE68A]/55 px-2.5 h-7 text-[11px] text-[#F7F1E5] shadow-md transition-colors cursor-pointer max-w-full"
            >
              <Trophy className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
              <span className="font-semibold text-[#FDE68A] truncate">{hud.achievements.recentUnlock.title}</span>
              <span className="font-mono tabular-nums text-[#F9A8D4] font-semibold shrink-0">
                +{hud.achievements.recentUnlock.rewardPearls}P
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Perimeter Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-2.5">
        {/* Companion Inspector Card */}
        <div className="sm:w-72 md:w-80 flex justify-center sm:justify-start min-w-0">
          {inspect && (
            <CrabCompanionCard
              inspect={inspect}
              nacar={hud.nacar}
              inventory={hud.inventory}
              activeHabitat={hud.activeHabitat}
              destCount={isTerrarium ? hud.beachCount : hud.terrariumCount}
              destMax={isTerrarium ? hud.beachMaxPopulation : hud.terrariumMaxPopulation}
              canTransfer={hud.crabCount > 1 && !selectedIsMolting}
              transferBlockedReason={
                selectedIsMolting
                  ? 'Espera a que termine su muda antes de moverlo'
                  : hud.crabCount <= 1
                  ? `Deja al menos 1 cangrejo en ${isTerrarium ? 'el Terrario' : 'la Playa'}`
                  : undefined
              }
              onCare={onCareSelected}
              onOfferTreat={onOfferTreatSelected}
              onCall={onCallSelected}
              onDig={onDigSelected}
              onToggleFavorite={onToggleFavorite}
              onRename={onRename}
              onCustomize={onCustomizeCrab}
              onOpenChest={onOpenChest}
              onTransferCrab={onTransferCrab}
              onClose={onClearInspect}
            />
          )}
        </div>

        {/* Bottom-center Tool Dock */}
        <div className="pointer-events-auto mx-auto max-w-full flex flex-col items-center gap-1 sm:gap-1.5">
          {hud.canAdvanceHabitat && (
            <button
              type="button"
              onClick={onOpenShop}
              className="lg:hidden px-3 py-1.5 min-h-[34px] rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Cambiar de hábitat · Ir a Tienda
            </button>
          )}
          {hud.carryingName && (
            <div className="rounded-lg bg-[#0E2429]/92 border border-[#93C5FD]/40 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[#93C5FD] text-center max-w-[calc(100vw-1.5rem)]">
              Cargando a {hud.carryingName} · suelta para dejarlo (en el agua se refresca)
            </div>
          )}
          {isTouch && !hud.carryingName && !hoverTool && activeTool === 'OBSERVE' && !inspect && (
            <div className="rounded-md bg-[#0E2429]/62 px-2.5 py-0.5 sm:py-1 text-[10px] text-[#E6D5B8]/78 text-center max-w-[calc(100vw-1.5rem)]">
              Toca un cangrejo para conectar · Arrastra para cargar
            </div>
          )}
          {hoverTool && !hud.carryingName && (
            <div className="hidden md:block max-w-sm rounded-md bg-[#0E2429]/84 backdrop-blur-sm px-2.5 py-1 text-[11px] text-[#E6D5B8]/90 text-center">
              {TOOLS.find((t) => t.id === hoverTool)?.tip}
            </div>
          )}

          {activeTool === 'FEED' && (
            <div className="max-w-full overflow-x-auto no-scrollbar rounded-lg bg-[#0E2429]/78 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
              <div className="flex items-center gap-1">
                {FOOD_KINDS.map((kind) => {
                  const info = FOOD_LABELS[kind];
                  const selected = activeFoodKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onSelectFoodKind(kind)}
                      title={info.hint}
                      className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        selected ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                      }`}
                    >
                      {info.label} · {info.cost}n
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTool === 'DECOR' && (
            <div className="max-w-full overflow-x-auto no-scrollbar rounded-lg bg-[#0E2429]/78 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
              <div className="flex items-center gap-1">
                {DECOR_KINDS.map((kind) => {
                  const info = DECOR_LABELS[kind];
                  const selected = activeDecorKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onSelectDecorKind(kind)}
                      title={info.hint}
                      className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        selected ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                      }`}
                    >
                      {info.label} · {info.cost}n
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="max-w-full overflow-x-auto no-scrollbar rounded-xl bg-[#0E2429]/72 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
            <div className="flex items-center gap-0.5 sm:gap-1">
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
                    className={`flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-1.5 min-w-[44px] min-h-[44px] md:min-h-[38px] px-1.5 sm:px-2 md:px-2.5 py-1 md:py-1.5 rounded-lg text-[10px] md:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                      active ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42] hover:text-[#F7F1E5]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="md:hidden leading-none tracking-tight">{tool.shortLabel}</span>
                    <span className="hidden md:inline">{tool.label}</span>
                    <span className={`font-mono text-[10px] opacity-60 ${isTouch ? 'hidden' : 'hidden md:inline'}`}>{tool.keyHint}</span>
                  </button>
                );
              })}
              <span className="w-px self-stretch bg-[#E6D5B8]/15 mx-0.5 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onSetTimeScale(hud.timeScale >= 3 ? 1 : hud.timeScale + 1)}
                title="Velocidad de simulación (F)"
                aria-label={`Velocidad ×${hud.timeScale}`}
                className={`flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-1 min-w-[40px] min-h-[44px] md:min-h-[38px] px-1.5 sm:px-2 md:px-2.5 py-1 md:py-1.5 rounded-lg text-[10px] md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  hud.timeScale > 1 ? 'bg-[#1D4E56] text-[#FDE68A]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                }`}
              >
                <FastForward className="w-4 h-4 shrink-0" />
                <span className="font-mono tabular-nums leading-none">×{hud.timeScale}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom-right Habitat Summary */}
        <div className="hidden lg:flex w-80 flex-col items-end gap-1.5 text-right">
          {hud.canAdvanceHabitat && (
            <button
              type="button"
              onClick={onOpenShop}
              className="pointer-events-auto px-3 py-1.5 min-h-[36px] rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Listo para cambiar de hábitat · Ir a Tienda
            </button>
          )}
          <div className="pointer-events-none inline-block rounded-lg bg-[#0E2429]/52 backdrop-blur-sm border border-[#E6D5B8]/12 px-2.5 py-1 text-[11px] leading-snug text-[#E6D5B8]/80 font-mono tabular-nums">
            {isTerrarium ? 'Terrario' : 'Playa'} · {habitatInfo.name} · ×{hud.nacarMultiplier.toFixed(2)}
            <br />
            {MAP_LEVEL_INFO[hud.mapLevel].name.replace('Nivel ', 'Nv.')}
            {hud.difficultyMultiplier > 1 && ` · Dif. ×${hud.difficultyMultiplier.toFixed(2)}`}
          </div>
        </div>
      </div>
    </div>
  );
}

