import { useEffect, useState, type ReactNode } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Compass,
  Droplets,
  Eye,
  FastForward,
  Gem,
  Heart,
  LayoutGrid,
  Pause,
  Shell,
  Shovel,
  Sprout,
  Star,
  Target,
  Trees,
  Trophy,
  Utensils,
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
import { DailyMissionToast } from './DailyMissionToast';
import { QuickActionMenu } from './QuickActionMenu';
import { SpecialEventToast } from './SpecialEventToast';

interface HudOverlayProps {
  hud: HudSnapshot;
  activeTool: ToolId;
  activeFoodKind: FoodKind;
  activeDecorKind: DecorKind;
  muted: boolean;
  isTouch?: boolean;
  zenMode?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
  tutorialNode?: ReactNode;
  onToggleZenMode?: () => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectFoodKind: (kind: FoodKind) => void;
  onSelectDecorKind: (kind: DecorKind) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenGuide: () => void;
  onOpenShop: () => void;
  onOpenExpedition: () => void;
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
  viewportWidth = 1280,
  viewportHeight = 800,
  tutorialNode,
  onToggleZenMode,
  onSelectTool,
  onSelectFoodKind,
  onSelectDecorKind,
  onToggleMute,
  onPause,
  onOpenGuide,
  onOpenShop,
  onOpenExpedition,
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
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [missionsTab, setMissionsTab] = useState<'DAILY' | 'ORDERS'>('DAILY');
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [hoverTool, setHoverTool] = useState<ToolId | null>(null);

  // Close floating popovers when viewport shrinks/rotates or when inspecting a crab
  useEffect(() => {
    setRosterOpen(false);
    setMissionsOpen(false);
    setQuickMenuOpen(false);
  }, [viewportWidth, viewportHeight]);

  useEffect(() => {
    if (inspect) {
      setRosterOpen(false);
      setMissionsOpen(false);
      setQuickMenuOpen(false);
    }
  }, [inspect]);

  const isNarrow = viewportWidth < 640;
  const isCompactHeight = viewportHeight <= 500;
  const isDesktopWide = viewportWidth >= 1024 && !isCompactHeight;
  const useWideDock = viewportWidth >= 1280 && !isCompactHeight && !isTouch;
  const inlinePopoverMode = isNarrow || isCompactHeight;

  const inNeed = hud.roster.filter((r) => r.needs.some((n) => n !== 'MUDA')).length;
  const crowded = hud.crabCount > hud.maxPopulation;
  const doneQuests = hud.quests.filter((q) => q.done).length;
  const { dailyMissions } = hud;

  const closePopovers = () => {
    setMissionsOpen(false);
    setRosterOpen(false);
    setQuickMenuOpen(false);
  };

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
    <div
      className={`pointer-events-auto rounded-lg bg-[#0E2429]/68 backdrop-blur-sm border border-[#E6D5B8]/14 text-[#F7F1E5] min-w-0 ${
        isCompactHeight || isNarrow ? 'px-2 py-1' : 'px-3 py-1.5'
      }`}
    >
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

  const questsPanelContent = (
    <div className="space-y-2.5 text-[#F7F1E5]">
      {hud.quests.map((q) => (
        <div
          key={q.id}
          className={`rounded-lg px-2.5 py-2 border ${
            q.done ? 'bg-[#123A36]/70 border-[#4ADE80]/30 opacity-90' : 'bg-[#133138]/75 border-[#E6D5B8]/12'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={q.done ? 'text-[#86EFAC] font-semibold' : 'text-[#F7F1E5] font-medium'}>
              {q.done ? '✓ ' : ''}
              {q.title}
            </span>
            <span className="font-mono tabular-nums text-[#E6D5B8]/75 shrink-0">
              {q.progress}/{q.target}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-[#1C3D45] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${q.done ? 'bg-[#4ADE80]' : 'bg-[#FDE68A]'}`}
                style={{ width: `${Math.round((q.progress / q.target) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-mono tabular-nums text-[#FDE68A]/85 shrink-0">
              +{q.rewardNacar}n · +{q.rewardPearls}P
            </span>
          </div>
        </div>
      ))}
      <div className="text-[10px] text-[#E6D5B8]/60 text-right">Se renuevan al completarse</div>
    </div>
  );

  const rosterPanelContent = (
    <div className="max-h-[34dvh] overflow-y-auto space-y-0.5 text-[#F7F1E5]">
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
  );

  const missionsPanelContent = (
    <div className="space-y-2.5 text-[#F7F1E5]">
      {/* Unified tab switcher: Daily Missions + Colony Orders */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6D5B8]/14">
        <div role="tablist" aria-label="Tipo de objetivos" className="inline-flex rounded-lg bg-[#091A1E] p-0.5 border border-[#E6D5B8]/12">
          <button
            type="button"
            role="tab"
            aria-selected={missionsTab === 'DAILY'}
            onClick={() => setMissionsTab('DAILY')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              missionsTab === 'DAILY'
                ? 'bg-[#153F48] text-[#67E8F9]'
                : 'text-[#E6D5B8]/70 hover:text-[#F7F1E5]'
            }`}
          >
            <ClipboardCheck className="w-3 h-3" />
            <span>Diarias</span>
            <span className="font-mono tabular-nums opacity-85">
              {dailyMissions.completedCount}/{dailyMissions.totalCount}
            </span>
          </button>
          {hud.quests.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={missionsTab === 'ORDERS'}
              onClick={() => setMissionsTab('ORDERS')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                missionsTab === 'ORDERS'
                  ? 'bg-[#2B2412] text-[#FDE68A]'
                  : 'text-[#E6D5B8]/70 hover:text-[#F7F1E5]'
              }`}
            >
              <Target className="w-3 h-3" />
              <span>Encargos</span>
              <span className="font-mono tabular-nums opacity-85">
                {doneQuests}/{hud.quests.length}
              </span>
            </button>
          )}
        </div>
        <span className="font-mono tabular-nums text-[11px] text-[#E6D5B8]/65">Día {dailyMissions.day}</span>
      </div>

      {missionsTab === 'DAILY' || hud.quests.length === 0 ? (
        <div className="space-y-2">
          {dailyMissions.missions.map((m) => (
            <div
              key={m.id}
              className={`rounded-lg px-2.5 py-2 border ${
                m.completed
                  ? 'bg-[#123A36]/70 border-[#4ADE80]/30'
                  : 'bg-[#133138]/75 border-[#E6D5B8]/12'
              }`}
            >
              <div className="flex items-start justify-between gap-2 text-xs">
                <div className="flex items-start gap-1.5 min-w-0">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                      m.completed ? 'text-[#4ADE80]' : 'text-[#E6D5B8]/35'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className={`font-semibold leading-snug ${m.completed ? 'text-[#86EFAC]' : 'text-[#F7F1E5]'}`}>
                      {m.title}
                    </div>
                    <div className="text-[10px] text-[#E6D5B8]/70 leading-snug mt-0.5">{m.description}</div>
                  </div>
                </div>
                <span
                  className={`font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                    m.completed
                      ? 'bg-[#14532D]/70 text-[#86EFAC]'
                      : 'bg-[#2B1D0E]/80 text-[#FDE68A]'
                  }`}
                >
                  {m.completed ? `✓ +${m.rewardNacar}n` : `+${m.rewardNacar}n`}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-[#1C3D45] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${m.completed ? 'bg-[#4ADE80]' : 'bg-[#67E8F9]'}`}
                    style={{ width: `${Math.round((m.progress / m.target) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[#E6D5B8]/75 shrink-0">
                  {m.progress}/{m.target}
                </span>
              </div>
            </div>
          ))}
          <div className="text-[10px] text-[#E6D5B8]/60 text-right">Se renuevan cada amanecer</div>
        </div>
      ) : (
        questsPanelContent
      )}
    </div>
  );

  const missionsPopoverButton = (dailyMissions.missions.length > 0 || hud.quests.length > 0) && (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        aria-label={`Misiones diarias (${dailyMissions.completedCount} de ${dailyMissions.totalCount})`}
        aria-expanded={missionsOpen}
        onClick={() => {
          setMissionsOpen((v) => !v);
          setRosterOpen(false);
          setQuickMenuOpen(false);
        }}
        className={`flex items-center gap-1 sm:gap-1.5 rounded-lg bg-[#0E2429]/72 hover:bg-[#173A42]/88 backdrop-blur-sm border px-1.5 sm:px-2.5 text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap ${
          dailyMissions.completedCount === dailyMissions.totalCount
            ? 'border-[#4ADE80]/40 text-[#86EFAC]'
            : 'border-[#67E8F9]/30 text-[#67E8F9]'
        } ${isCompactHeight || isNarrow ? 'h-7' : 'h-8'}`}
      >
        <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
        <span>Misiones</span>
        <span className="font-mono tabular-nums text-[#E6D5B8]/85">
          {dailyMissions.completedCount}/{dailyMissions.totalCount}
        </span>
        {!isNarrow && (missionsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />)}
      </button>
      {missionsOpen && !inlinePopoverMode && (
        <div className="absolute left-0 top-full mt-1.5 w-80 max-h-[min(56dvh,26rem)] overflow-y-auto rounded-xl bg-[#0E2429]/96 backdrop-blur-md border border-[#67E8F9]/25 p-3 shadow-xl z-30">
          {missionsPanelContent}
        </div>
      )}
    </div>
  );

  const coloniaPopoverButton = (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        aria-label={`Colonia (${hud.crabCount} cangrejos${inNeed > 0 ? `, ${inNeed} necesitan cuidado` : ''})`}
        aria-expanded={rosterOpen}
        onClick={() => {
          setRosterOpen((v) => !v);
          setMissionsOpen(false);
          setQuickMenuOpen(false);
        }}
        className={`flex items-center gap-1 sm:gap-1.5 rounded-lg bg-[#0E2429]/72 hover:bg-[#173A42]/88 backdrop-blur-sm border border-[#E6D5B8]/15 px-1.5 sm:px-2.5 text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap ${
          isCompactHeight || isNarrow ? 'h-7' : 'h-8'
        }`}
      >
        <Heart
          className={`w-3.5 h-3.5 shrink-0 ${
            inNeed > 0 ? 'fill-[#FDA4AF] text-[#FDA4AF]' : 'fill-[#86EFAC]/75 text-[#86EFAC]'
          }`}
        />
        <span className={isNarrow ? 'hidden min-[430px]:inline text-[#E6D5B8]' : 'text-[#E6D5B8]'}>Colonia</span>
        <span className="font-mono tabular-nums text-[#E6D5B8]/80">{hud.crabCount}</span>
        {inNeed > 0 && (
          <span className="rounded px-1 sm:px-1.5 py-px bg-[#7F1D1D]/55 text-[#FECACA] font-mono tabular-nums">
            {inNeed}
          </span>
        )}
        {!isNarrow && (rosterOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#E6D5B8]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#E6D5B8]" />)}
      </button>

      {rosterOpen && !inlinePopoverMode && (
        <div className="absolute right-0 top-full mt-1.5 w-64 rounded-xl bg-[#0E2429]/96 backdrop-blur-md border border-[#E6D5B8]/20 p-1.5 shadow-xl z-30">
          {rosterPanelContent}
        </div>
      )}
    </div>
  );

  const quickActionProps = {
    open: quickMenuOpen,
    chestsAvailable: hud.inventory.chestsAvailable,
    expeditionStatus: hud.expedition.status,
    expeditionRemainingSec: hud.expedition.remainingSec,
    achievementsUnlocked: hud.achievements.unlockedCount,
    achievementsTotal: hud.achievements.totalCount,
    muted,
    canToggleZen: Boolean(onToggleZenMode),
    isCompactViewport: inlinePopoverMode,
    onClose: () => setQuickMenuOpen(false),
    onOpenShop,
    onOpenExpedition,
    onOpenInventory,
    onOpenEvolution,
    onOpenLog,
    onOpenChest,
    onOpenGuide,
    onToggleMute,
    onToggleZenMode,
  };

  const habitatSwitchControl = (compact: boolean) => (
    <div
      role="group"
      aria-label="Cambiar entre Terrario y Playa"
      className="pointer-events-auto inline-flex items-center rounded-lg bg-[#0E2429]/78 backdrop-blur-sm border border-[#E6D5B8]/16 p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={() => onSwitchHabitat('TERRARIUM')}
        title={`Modo Terrario (${hud.terrariumCount}/${hud.terrariumMaxPopulation} cangrejos)`}
        aria-label="Modo Terrario"
        className={`flex items-center gap-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-1.5 h-6 text-[11px]' : 'px-2 sm:px-2.5 h-7 text-xs'
        } ${
          isTerrarium
            ? 'bg-[#D95D39] text-[#FFFDF9]'
            : 'text-[#E6D5B8]/80 hover:bg-[#173A42] hover:text-[#F7F1E5]'
        }`}
      >
        <Trees className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        {!isNarrow && <span>Terrario</span>}
        <span className="font-mono tabular-nums text-[11px] opacity-85">
          {hud.terrariumCount}/{hud.terrariumMaxPopulation}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onSwitchHabitat('BEACH')}
        title={`Modo Playa (${hud.beachCount}/${hud.beachMaxPopulation} cangrejos)`}
        aria-label="Modo Playa"
        className={`flex items-center gap-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-1.5 h-6 text-[11px]' : 'px-2 sm:px-2.5 h-7 text-xs'
        } ${
          !isTerrarium
            ? 'bg-[#1D545E] text-[#E0F2FE] border border-[#67E8F9]/35'
            : 'text-[#E6D5B8]/80 hover:bg-[#173A42] hover:text-[#F7F1E5]'
        }`}
      >
        <Waves className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        {!isNarrow && <span>Playa</span>}
        <span className="font-mono tabular-nums text-[11px] opacity-85">
          {hud.beachCount}/{hud.beachMaxPopulation}
        </span>
      </button>
    </div>
  );

  const topActionBtnSize = isCompactHeight ? 'h-8' : isNarrow ? 'h-8' : 'h-9 sm:h-10';
  const iconSquareSize = isCompactHeight ? 'w-8 h-8' : isNarrow ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10';

  const shouldShowTutorial =
    Boolean(tutorialNode) && !missionsOpen && !rosterOpen && !quickMenuOpen && !(isCompactHeight && Boolean(inspect));

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between select-none safe-pad-hud">
      {/* Backdrop to dismiss open top popovers on tap/click outside */}
      {(missionsOpen || rosterOpen || quickMenuOpen) && (
        <button
          type="button"
          aria-label="Cerrar panel"
          onClick={closePopovers}
          className="pointer-events-auto fixed inset-0 z-20 bg-[#051014]/35 cursor-default"
        />
      )}

      {/* Non-intrusive Daily Mission Progress Toast */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100vw-1.5rem)] ${
          missionsOpen || quickMenuOpen ? 'invisible opacity-0' : ''
        } ${
          isNarrow && inspect
            ? 'top-[5.5rem]'
            : activeTool === 'FEED' || activeTool === 'DECOR'
            ? isCompactHeight
              ? 'bottom-[6.75rem]'
              : 'bottom-[7.75rem] sm:bottom-[8.25rem]'
            : isCompactHeight
            ? 'bottom-[3.9rem]'
            : isTouch
            ? 'bottom-[5.9rem] sm:bottom-[6.3rem]'
            : 'bottom-[4.75rem] sm:bottom-[5.25rem]'
        }`}
      >
        <DailyMissionToast
          dailyMissions={dailyMissions}
          onInspectMissions={() => {
            setMissionsTab('DAILY');
            setMissionsOpen(true);
            setRosterOpen(false);
            setQuickMenuOpen(false);
          }}
        />
      </div>

      {/* Top Perimeter Row + In-Flow Popovers / Tutorial */}
      <div className="relative z-30 flex flex-col gap-1 sm:gap-1.5">
        <div className="flex items-start justify-between gap-1.5 sm:gap-2.5">
          {/* Left: telemetry (+ Terrario/Playa & Misiones on sm+) */}
          <div className="flex-1 min-w-0 flex flex-col gap-1 sm:gap-1.5 max-w-full sm:max-w-[min(48rem,62vw)]">
            {telemetryBar}

            {!isNarrow && (
              <div className="flex flex-wrap items-center gap-1.5">
                {habitatSwitchControl(isCompactHeight)}
                {missionsPopoverButton}
                {hud.expedition.status === 'READY' && (
                  <button
                    type="button"
                    onClick={() => {
                      closePopovers();
                      onOpenExpedition();
                    }}
                    className={`pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#2A2611]/95 hover:bg-[#383217] border border-[#FDE68A]/55 px-2.5 text-xs font-semibold text-[#FDE68A] shadow-md transition-colors cursor-pointer whitespace-nowrap ${
                      isCompactHeight ? 'h-7' : 'h-8'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                    <span>Avistamiento listo</span>
                  </button>
                )}
                {hud.achievements.recentUnlock && (
                  <button
                    type="button"
                    onClick={() => {
                      closePopovers();
                      onOpenGuide();
                    }}
                    className={`pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#0F2D33]/88 hover:bg-[#173E46] backdrop-blur-sm border border-[#FDE68A]/55 px-2.5 text-xs text-[#F7F1E5] shadow-md transition-colors cursor-pointer ${
                      isCompactHeight ? 'h-7' : 'h-8'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                    <span className="font-semibold text-[#FDE68A] truncate max-w-[11rem]">
                      {hud.achievements.recentUnlock.title}
                    </span>
                    <span className="font-mono tabular-nums text-[#F9A8D4] font-semibold">
                      +{hud.achievements.recentUnlock.rewardPearls}P
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right: Single Quick Action hub toggle + Pausa (+ Colonia on sm+) */}
          <div className="flex flex-col items-end gap-1 sm:gap-1.5 shrink-0">
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
              <div className="relative">
                <button
                  type="button"
                  aria-label="Acciones rápidas del santuario"
                  aria-expanded={quickMenuOpen}
                  onClick={() => {
                    setQuickMenuOpen((v) => !v);
                    setMissionsOpen(false);
                    setRosterOpen(false);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 ${topActionBtnSize} rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0`}
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" />
                  <span>Acciones</span>
                  {(hud.expedition.status === 'READY' || hud.inventory.chestsAvailable > 0) && (
                    <span className="px-1.5 py-px rounded bg-[#0E2429]/85 text-[#FDE68A] font-mono tabular-nums text-[10px] font-bold">
                      {hud.expedition.status === 'READY' ? '!' : hud.inventory.chestsAvailable}
                    </span>
                  )}
                </button>

                {!inlinePopoverMode && quickMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 z-30">
                    <QuickActionMenu {...quickActionProps} />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  closePopovers();
                  onPause();
                }}
                aria-label="Pausa"
                className={`flex items-center justify-center ${iconSquareSize} rounded-lg bg-[#0E2429]/75 hover:bg-[#173A42] backdrop-blur-sm border border-[#E6D5B8]/18 text-[#F7F1E5] transition-colors cursor-pointer`}
              >
                <Pause className="w-4 h-4 text-[#E6D5B8]" />
              </button>
            </div>

            {!isNarrow && <div>{coloniaPopoverButton}</div>}
          </div>
        </div>

        {/* Mobile portrait (< 640px): single clean second row */}
        {isNarrow && (
          <div className="flex items-center justify-between gap-1.5">
            {habitatSwitchControl(true)}
            <div className="flex items-center gap-1">
              {missionsPopoverButton}
              {coloniaPopoverButton}
            </div>
          </div>
        )}

        {isNarrow && (hud.expedition.status === 'READY' || hud.achievements.recentUnlock) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {hud.expedition.status === 'READY' && (
              <button
                type="button"
                onClick={() => {
                  closePopovers();
                  onOpenExpedition();
                }}
                className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#2A2611]/95 hover:bg-[#383217] border border-[#FDE68A]/55 px-2.5 h-7 text-[11px] font-semibold text-[#FDE68A] shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Avistamiento listo</span>
              </button>
            )}
            {hud.achievements.recentUnlock && (
              <button
                type="button"
                onClick={() => {
                  closePopovers();
                  onOpenGuide();
                }}
                className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-[#0F2D33]/90 hover:bg-[#173E46] backdrop-blur-sm border border-[#FDE68A]/55 px-2.5 h-7 text-[11px] text-[#F7F1E5] shadow-md transition-colors cursor-pointer max-w-full"
              >
                <Trophy className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                <span className="font-semibold text-[#FDE68A] truncate">{hud.achievements.recentUnlock.title}</span>
                <span className="font-mono tabular-nums text-[#F9A8D4] font-semibold shrink-0">
                  +{hud.achievements.recentUnlock.rewardPearls}P
                </span>
              </button>
            )}
          </div>
        )}

        {/* Inline bounded popovers on narrow portrait or compact landscape so they never drift or overlap */}
        {inlinePopoverMode && missionsOpen && (dailyMissions.missions.length > 0 || hud.quests.length > 0) && (
          <div className="pointer-events-auto w-full max-w-sm mx-auto rounded-xl bg-[#0E2429]/96 backdrop-blur-md border border-[#67E8F9]/25 p-3 max-h-[44dvh] overflow-y-auto shadow-xl">
            {missionsPanelContent}
          </div>
        )}
        {inlinePopoverMode && rosterOpen && (
          <div className="pointer-events-auto w-full max-w-sm mx-auto rounded-xl bg-[#0E2429]/96 backdrop-blur-md border border-[#E6D5B8]/22 p-1.5 shadow-xl">
            {rosterPanelContent}
          </div>
        )}
        {inlinePopoverMode && quickMenuOpen && <QuickActionMenu {...quickActionProps} />}

        {/* In-flow Tutorial Coach below top bar so it never collides with wrapped top controls */}
        {shouldShowTutorial && <div className="pt-0.5">{tutorialNode}</div>}

        {/* In-flow Special Event Toasts (exceptional tides, births, sightings, evolutions) */}
        <div
          className={`flex justify-center pt-0.5 transition-opacity duration-150 ${
            missionsOpen || quickMenuOpen || rosterOpen ? 'invisible opacity-0 pointer-events-none h-0 overflow-hidden' : ''
          }`}
        >
          <SpecialEventToast
            events={hud.specialEvents}
            onAction={(notice) => {
              if (notice.actionTarget === 'CRAB' && notice.targetCrabId) {
                onSelectCrab(notice.targetCrabId);
              } else if (notice.actionTarget === 'EXPEDITION') {
                closePopovers();
                onOpenExpedition();
              } else if (notice.actionTarget === 'EVOLUTION') {
                closePopovers();
                onOpenEvolution();
              } else if (notice.actionTarget === 'LOG') {
                closePopovers();
                onOpenLog();
              }
            }}
          />
        </div>
      </div>

      {/* Bottom Perimeter Row */}
      <div
        className={`relative z-20 flex gap-1.5 sm:gap-2.5 ${
          isNarrow
            ? 'flex-col items-center'
            : 'flex-row items-end justify-between'
        }`}
      >
        {/* Companion Inspector Card */}
        {inspect ? (
          <div
            className={
              isNarrow
                ? 'w-full max-w-[min(21rem,calc(100vw-1.25rem))] flex justify-center'
                : isCompactHeight
                ? 'w-[min(17.5rem,42vw)] shrink-0'
                : viewportWidth < 1024
                ? 'w-[min(18rem,44vw)] shrink-0'
                : 'lg:w-64 xl:w-76 shrink-0'
            }
          >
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
              compact={isCompactHeight}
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
          </div>
        ) : isDesktopWide ? (
          <div className="lg:w-64 xl:w-76 shrink-0" aria-hidden="true" />
        ) : null}

        {/* Bottom Tool Dock */}
        <div
          className={`pointer-events-auto max-w-full flex flex-col gap-1 sm:gap-1.5 min-w-0 ${
            isNarrow
              ? 'w-full items-center'
              : isDesktopWide
              ? 'flex-1 items-center'
              : inspect
              ? 'ml-auto items-end max-w-[54vw]'
              : 'mx-auto items-center'
          }`}
        >
          {hud.canAdvanceHabitat && !isDesktopWide && (
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3 py-1 min-h-[32px] rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Cambiar de hábitat · Tienda
            </button>
          )}
          {hud.carryingName && (
            <div className="rounded-lg bg-[#0E2429]/92 border border-[#93C5FD]/40 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-[#93C5FD] text-center max-w-full truncate">
              Cargando a {hud.carryingName} · suelta para dejarlo
            </div>
          )}
          {isTouch && !hud.carryingName && !hoverTool && activeTool === 'OBSERVE' && !inspect && !isCompactHeight && (
            <div className="rounded-md bg-[#0E2429]/62 px-2.5 py-0.5 text-[10px] text-[#E6D5B8]/78 text-center max-w-full">
              Toca un cangrejo para conectar · Arrastra para cargar
            </div>
          )}
          {hoverTool && !hud.carryingName && !isTouch && !isCompactHeight && (
            <div className="hidden xl:block max-w-sm rounded-md bg-[#0E2429]/84 backdrop-blur-sm px-2.5 py-1 text-[11px] text-[#E6D5B8]/90 text-center">
              {TOOLS.find((t) => t.id === hoverTool)?.tip}
            </div>
          )}

          {activeTool === 'FEED' && (
            <div className="max-w-full overflow-x-auto no-scrollbar rounded-lg bg-[#0E2429]/82 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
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
                      className={`px-2.5 sm:px-3 ${
                        isCompactHeight ? 'py-1 min-h-[30px]' : 'py-1.5 min-h-[34px]'
                      } rounded-md text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
            <div className="max-w-full overflow-x-auto no-scrollbar rounded-lg bg-[#0E2429]/82 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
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
                      className={`px-2.5 sm:px-3 ${
                        isCompactHeight ? 'py-1 min-h-[30px]' : 'py-1.5 min-h-[34px]'
                      } rounded-md text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

          <div className="max-w-full overflow-x-auto no-scrollbar rounded-xl bg-[#0E2429]/75 backdrop-blur-sm border border-[#E6D5B8]/16 p-1">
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
                    className={`flex items-center justify-center rounded-lg font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                      useWideDock
                        ? 'flex-row gap-1.5 min-h-[38px] px-2.5 py-1.5 text-sm'
                        : isCompactHeight
                        ? 'flex-col gap-0.5 min-w-[40px] min-h-[38px] px-1.5 py-1 text-[10px]'
                        : 'flex-col gap-0.5 min-w-[42px] sm:min-w-[46px] min-h-[42px] px-1.5 sm:px-2 py-1 text-[10px]'
                    } ${
                      active ? 'bg-[#D95D39] text-[#FFFDF9]' : 'text-[#E6D5B8] hover:bg-[#173A42] hover:text-[#F7F1E5]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={useWideDock ? '' : 'leading-none tracking-tight'}>
                      {useWideDock ? tool.label : tool.shortLabel}
                    </span>
                    {useWideDock && <span className="font-mono text-[10px] opacity-60">{tool.keyHint}</span>}
                  </button>
                );
              })}
              <span className="w-px self-stretch bg-[#E6D5B8]/15 mx-0.5 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onSetTimeScale(hud.timeScale >= 3 ? 1 : hud.timeScale + 1)}
                title="Velocidad de simulación (F)"
                aria-label={`Velocidad ×${hud.timeScale}`}
                className={`flex items-center justify-center rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  useWideDock
                    ? 'flex-row gap-1 min-h-[38px] px-2.5 py-1.5 text-sm'
                    : isCompactHeight
                    ? 'flex-col gap-0.5 min-w-[38px] min-h-[38px] px-1.5 py-1 text-[10px]'
                    : 'flex-col gap-0.5 min-w-[40px] min-h-[42px] px-1.5 sm:px-2 py-1 text-[10px]'
                } ${
                  hud.timeScale > 1 ? 'bg-[#1D4E56] text-[#FDE68A]' : 'text-[#E6D5B8] hover:bg-[#173A42]'
                }`}
              >
                <FastForward className="w-4 h-4 shrink-0" />
                <span className="font-mono tabular-nums leading-none">×{hud.timeScale}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom-right Habitat Summary (Desktop only, balanced width so it never crowds center dock) */}
        {isDesktopWide && (
          <div className="lg:w-64 xl:w-76 shrink-0 flex flex-col items-end gap-1.5 text-right">
            {hud.canAdvanceHabitat && (
              <button
                type="button"
                onClick={onOpenShop}
                className="pointer-events-auto px-3 py-1.5 min-h-[36px] rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Listo para cambiar de hábitat · Tienda
              </button>
            )}
            <div className="pointer-events-none inline-block rounded-lg bg-[#0E2429]/52 backdrop-blur-sm border border-[#E6D5B8]/12 px-2.5 py-1 text-[11px] leading-snug text-[#E6D5B8]/80 font-mono tabular-nums">
              {isTerrarium ? 'Terrario' : 'Playa'} · {habitatInfo.name} · ×{hud.nacarMultiplier.toFixed(2)}
              <br />
              {MAP_LEVEL_INFO[hud.mapLevel].name.replace('Nivel ', 'Nv.')}
              {hud.difficultyMultiplier > 1 && ` · Dif. ×${hud.difficultyMultiplier.toFixed(2)}`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
