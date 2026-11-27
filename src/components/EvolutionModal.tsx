import { useMemo, useState } from 'react';
import { Crown, Dna, Droplets, Feather, Gem, RefreshCw, Shield, Sparkles, Waves, Wind, X } from 'lucide-react';
import {
  CONSTELLATION_CENTER,
  CONSTELLATION_HEIGHT,
  CONSTELLATION_NODES,
  CONSTELLATION_WIDTH,
  EVOLUTION_REORIENT_COST,
  TOTAL_CONSTELLATION_NODES,
  buildCurvedConnectorPath,
  getBranchAccentHex,
  getConstellationNodeViewState,
  getEvolutionTierCost,
  getNodeInfoById,
  pickMutationCandidate,
  type ActiveEvolutionBranch,
} from '../game/evolutionTree';
import { EVOLUTION_TREE, SPECIES_GUIDE } from '../game/speciesInfo';
import type { EvolutionFocus, HudSnapshot } from '../game/types';
import { CrabAvatar } from './CrabAvatar';
import { EvolutionCrabCanvas } from './EvolutionCrabCanvas';

interface EvolutionModalProps {
  hud: HudSnapshot;
  selectedCrabId?: string;
  onSetFocus: (focus: EvolutionFocus) => void;
  onBoostMutation: (
    crabId?: string,
    targetBranch?: ActiveEvolutionBranch,
    allowReorient?: boolean
  ) => { ok: boolean; message: string };
  onClose: () => void;
}

const SHORT_NODE_LABEL: Record<string, string> = {
  ARMORED_1: 'Caparazón',
  ARMORED_2: 'Exoesqueleto',
  ARMORED_3: 'Bastión',
  AMPHIBIOUS_1: 'Branquias',
  AMPHIBIOUS_2: 'Estuarino',
  AMPHIBIOUS_3: 'Abisal',
  AGILE_1: 'Sensorial',
  AGILE_2: 'Luminiscente',
  AGILE_3: 'Estela',
};

const FOCUS_OPTIONS: { id: EvolutionFocus; label: string }[] = [
  { id: 'AUTO', label: 'Natural' },
  { id: 'ARMORED', label: 'Coraza' },
  { id: 'AMPHIBIOUS', label: 'Branquial' },
  { id: 'AGILE', label: 'Ágil' },
];

function renderNodeIcon(nodeId: string, color: string) {
  const cls = 'w-3.5 h-3.5 sm:w-5 sm:h-5';
  switch (nodeId) {
    case 'ARMORED_1':
      return <Shield className={cls} style={{ color }} />;
    case 'ARMORED_2':
      return <Gem className={cls} style={{ color }} />;
    case 'ARMORED_3':
      return <Crown className={cls} style={{ color }} />;
    case 'AMPHIBIOUS_1':
      return <Droplets className={cls} style={{ color }} />;
    case 'AMPHIBIOUS_2':
      return <Waves className={cls} style={{ color }} />;
    case 'AMPHIBIOUS_3':
      return <Sparkles className={cls} style={{ color }} />;
    case 'AGILE_1':
      return <Wind className={cls} style={{ color }} />;
    case 'AGILE_2':
      return <Feather className={cls} style={{ color }} />;
    default:
      return <Sparkles className={cls} style={{ color }} />;
  }
}

function getNodeLabelPlacement(nodeId: string): string {
  switch (nodeId) {
    case 'ARMORED_1':
      return 'right-[calc(100%+4px)] top-1/2 -translate-y-1/2 text-right';
    case 'ARMORED_2':
      return 'left-[calc(100%+5px)] top-1/2 -translate-y-1/2 text-left';
    case 'ARMORED_3':
      return 'left-[calc(100%+5px)] top-1/2 -translate-y-1/2 text-left';
    case 'AMPHIBIOUS_1':
      return 'bottom-[calc(100%+6px)] right-[48%] text-right';
    case 'AMPHIBIOUS_2':
      return 'top-[calc(100%+5px)] left-1/2 -translate-x-1/2 text-center';
    case 'AMPHIBIOUS_3':
      return 'bottom-[calc(100%+5px)] left-1/2 -translate-x-[35%] text-center';
    case 'AGILE_1':
      return 'bottom-[calc(100%+6px)] left-[48%] text-left';
    case 'AGILE_2':
      return 'top-[calc(100%+4px)] left-1/2 -translate-x-1/2 text-center';
    case 'AGILE_3':
    default:
      return 'bottom-[calc(100%+4px)] left-1/2 -translate-x-[65%] text-center';
  }
}

function tierToRoman(tier: 1 | 2 | 3): string {
  return tier === 1 ? 'I' : tier === 2 ? 'II' : 'III';
}

export function EvolutionModal({
  hud,
  selectedCrabId,
  onSetFocus,
  onBoostMutation,
  onClose,
}: EvolutionModalProps) {
  const stats = hud.evolutionStats;
  const roster = hud.roster;

  const defaultSpecimenId = useMemo(() => {
    if (selectedCrabId && roster.some((r) => r.id === selectedCrabId)) return selectedCrabId;
    const evolved = roster.find((r) => (r.evolutionTier ?? 0) > 0);
    return evolved?.id ?? roster[0]?.id ?? '';
  }, [roster, selectedCrabId]);

  const [specimenId, setSpecimenId] = useState<string>(defaultSpecimenId);
  const activeSpecimen = roster.find((r) => r.id === specimenId) ?? roster[0] ?? null;

  const defaultNodeId = useMemo(() => {
    if (activeSpecimen && activeSpecimen.evolutionBranch && activeSpecimen.evolutionBranch !== 'NONE') {
      const tier = Math.min(3, Math.max(1, activeSpecimen.evolutionTier ?? 1));
      return `${activeSpecimen.evolutionBranch}_${tier}`;
    }
    return 'ARMORED_1';
  }, [activeSpecimen]);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(defaultNodeId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedNodeInfo = getNodeInfoById(selectedNodeId);
  const selectedNode = selectedNodeInfo.node;
  const specimenSummary = activeSpecimen
    ? {
        id: activeSpecimen.id,
        name: activeSpecimen.name,
        evolutionBranch: activeSpecimen.evolutionBranch ?? ('NONE' as const),
        evolutionTier: activeSpecimen.evolutionTier ?? (0 as const),
        moltCount: activeSpecimen.moltCount ?? 0,
      }
    : null;

  const selectedViewState = getConstellationNodeViewState(selectedNode.id, stats, specimenSummary);

  const specimenHasNode = selectedViewState.specimenUnlocked;
  const previewBranch = specimenHasNode
    ? (activeSpecimen?.evolutionBranch ?? selectedNode.branch)
    : selectedNode.branch;
  const previewTier = specimenHasNode
    ? (activeSpecimen?.evolutionTier ?? selectedNode.tier)
    : selectedNode.tier;
  const isShowingPreview = Boolean(activeSpecimen && !specimenHasNode);

  const rosterSummaries = useMemo(
    () =>
      roster.map((r) => ({
        id: r.id,
        name: r.name,
        evolutionBranch: r.evolutionBranch ?? ('NONE' as const),
        evolutionTier: r.evolutionTier ?? (0 as const),
        moltCount: r.moltCount ?? 0,
      })),
    [roster]
  );

  const candidateForSelectedBranch = useMemo(
    () => pickMutationCandidate(rosterSummaries, activeSpecimen?.id, selectedNode.branch, undefined, false),
    [rosterSummaries, activeSpecimen?.id, selectedNode.branch]
  );

  const canReorientActiveSpecimen = Boolean(
    activeSpecimen &&
      activeSpecimen.evolutionTier &&
      activeSpecimen.evolutionTier >= 1 &&
      activeSpecimen.evolutionBranch &&
      activeSpecimen.evolutionBranch !== 'NONE' &&
      activeSpecimen.evolutionBranch !== selectedNode.branch
  );

  const candidateCrabName = candidateForSelectedBranch
    ? roster.find((r) => r.id === candidateForSelectedBranch.crabId)?.name ?? 'cangrejo'
    : null;

  const candidateTargetNode = candidateForSelectedBranch
    ? EVOLUTION_TREE[candidateForSelectedBranch.branch].nodes[candidateForSelectedBranch.nextTier - 1]
    : null;

  const mutationCost = candidateForSelectedBranch
    ? getEvolutionTierCost(candidateForSelectedBranch.nextTier)
    : 35;

  const isNextStepAdvance = Boolean(
    candidateForSelectedBranch &&
      candidateForSelectedBranch.crabId === activeSpecimen?.id &&
      (candidateForSelectedBranch.nextTier !== selectedNode.tier ||
        candidateForSelectedBranch.branch !== selectedNode.branch)
  );

  const canInduceSelected = hud.nacar >= mutationCost && candidateForSelectedBranch !== null;
  const canAffordReorient = canReorientActiveSpecimen && hud.nacar >= EVOLUTION_REORIENT_COST;

  const handleInduceMutation = () => {
    const res = onBoostMutation(activeSpecimen?.id, selectedNode.branch, false);
    setFeedback(res.message);
  };

  const handleReorientBranch = () => {
    if (!activeSpecimen) return;
    const res = onBoostMutation(activeSpecimen.id, selectedNode.branch, true);
    setFeedback(res.message);
  };

  const handleSelectSpecimen = (id: string) => {
    setSpecimenId(id);
    const chosen = roster.find((r) => r.id === id);
    if (chosen && chosen.evolutionBranch && chosen.evolutionBranch !== 'NONE' && (chosen.evolutionTier ?? 0) > 0) {
      setSelectedNodeId(`${chosen.evolutionBranch}_${chosen.evolutionTier}`);
    }
    setFeedback(null);
  };

  const unlockedCount = stats.unlockedNodes.length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#031014]/86"
      role="dialog"
      aria-modal="true"
      aria-label="Árbol evolutivo"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar fondo de evolución"
        className="fixed inset-0 cursor-default bg-transparent"
      />

      <div className="relative z-10 w-full max-w-5xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-2xl bg-[#092026]/98 border border-[#E6D5B8]/18 text-[#F7F1E5] shadow-2xl overflow-hidden">
        {/* Clean Header with Colony Synergy Readout */}
        <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-[#E6D5B8]/14 bg-[#07181D]">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#F7F1E5] leading-tight">
              Árbol evolutivo
            </h2>
            <p className="mt-0.5 text-xs text-[#E6D5B8]/80 tabular-nums leading-snug">
              {unlockedCount}/{TOTAL_CONSTELLATION_NODES} estrellas descubiertas · Resonancia{' '}
              <span className="font-semibold text-[#86EFAC]">+{stats.synergyBonusPct}% nácar</span> ·{' '}
              <span className="text-[#FDE68A]">{hud.nacar}n</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar árbol evolutivo"
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#12353D] hover:bg-[#194853] text-[#F7F1E5] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Specimen selector strip */}
        {roster.length > 0 && (
          <div className="flex items-center gap-2 px-4 sm:px-6 py-2 bg-[#081C21] border-b border-[#E6D5B8]/10 overflow-x-auto no-scrollbar shrink-0">
            <span className="text-xs font-medium text-[#E6D5B8]/70 shrink-0 mr-1">Espécimen:</span>
            {roster.map((crab) => {
              const selected = activeSpecimen?.id === crab.id;
              const tier = crab.evolutionTier ?? 0;
              const branch = crab.evolutionBranch ?? 'NONE';
              return (
                <button
                  key={crab.id}
                  type="button"
                  onClick={() => handleSelectSpecimen(crab.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 min-h-[40px] rounded-lg border text-xs font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    selected
                      ? 'bg-[#133A43] border-[#FDE68A]/55 text-[#FFFDF9]'
                      : 'bg-[#0C252C]/70 border-[#E6D5B8]/12 text-[#E6D5B8]/80 hover:bg-[#113139] hover:text-[#F7F1E5]'
                  }`}
                >
                  <CrabAvatar
                    species={crab.species}
                    evolutionBranch={branch}
                    evolutionTier={tier}
                    customGlaze={crab.customGlaze}
                    customAccessory={crab.customAccessory}
                    customAura={crab.customAura}
                    sizeClass="w-6 h-6"
                  />
                  <span>{crab.name}</span>
                  {tier > 0 && (
                    <span
                      className="font-mono tabular-nums text-[11px] font-semibold"
                      style={{
                        color: branch !== 'NONE' ? getBranchAccentHex(branch) : '#FDE68A',
                      }}
                    >
                      N{tier}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Constellation + Inspector Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] overflow-y-auto lg:overflow-hidden">
          {/* Left: Genshin-style Curved Constellation Map */}
          <section
            aria-label="Constelación evolutiva de 9 estrellas"
            className="relative flex flex-col items-center justify-center p-2.5 sm:p-4 bg-[radial-gradient(circle_at_50%_50%,#113842_0%,#092026_58%,#061519_100%)] overflow-hidden min-h-[340px] sm:min-h-[410px]"
          >
            <div className="relative w-full max-w-[530px] aspect-[560/480]">
              <svg
                viewBox={`0 0 ${CONSTELLATION_WIDTH} ${CONSTELLATION_HEIGHT}`}
                className="w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {/* Celestial astrolabe rings */}
                <circle
                  cx={CONSTELLATION_CENTER.x}
                  cy={CONSTELLATION_CENTER.y}
                  r="106"
                  fill="none"
                  stroke="#E6D5B8"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <circle
                  cx={CONSTELLATION_CENTER.x}
                  cy={CONSTELLATION_CENTER.y}
                  r="164"
                  fill="none"
                  stroke="#E6D5B8"
                  strokeOpacity="0.09"
                  strokeWidth="1"
                />
                <circle
                  cx={CONSTELLATION_CENTER.x}
                  cy={CONSTELLATION_CENTER.y}
                  r="214"
                  fill="none"
                  stroke="#E6D5B8"
                  strokeOpacity="0.07"
                  strokeWidth="1"
                  strokeDasharray="2 8"
                />

                {/* Starfield specks */}
                <g fill="#FDE68A" fillOpacity="0.24">
                  <circle cx="96" cy="78" r="1.4" />
                  <circle cx="464" cy="94" r="1.4" />
                  <circle cx="72" cy="186" r="1.2" />
                  <circle cx="484" cy="194" r="1.2" />
                  <circle cx="280" cy="422" r="1.5" />
                  <circle cx="182" cy="146" r="1.1" />
                  <circle cx="378" cy="150" r="1.1" />
                </g>

                {/* Curved Genshin-style constellation arcs: Center -> N1 -> N2 -> N3 */}
                {(['ARMORED', 'AMPHIBIOUS', 'AGILE'] as const).map((branchKey) => {
                  const t1 = CONSTELLATION_NODES.find((n) => n.branch === branchKey && n.tier === 1)!;
                  const t2 = CONSTELLATION_NODES.find((n) => n.branch === branchKey && n.tier === 2)!;
                  const t3 = CONSTELLATION_NODES.find((n) => n.branch === branchKey && n.tier === 3)!;
                  const v1 = getConstellationNodeViewState(t1.id, stats, specimenSummary);
                  const v2 = getConstellationNodeViewState(t2.id, stats, specimenSummary);
                  const v3 = getConstellationNodeViewState(t3.id, stats, specimenSummary);
                  const accent = getBranchAccentHex(branchKey);
                  const isFocused = stats.focus === branchKey;
                  const bendSign = branchKey === 'AMPHIBIOUS' ? -14 : 14;

                  const segs = [
                    { path: buildCurvedConnectorPath(CONSTELLATION_CENTER, t1, bendSign * 0.7), view: v1 },
                    { path: buildCurvedConnectorPath(t1, t2, bendSign), view: v2 },
                    { path: buildCurvedConnectorPath(t2, t3, bendSign * 0.9), view: v3 },
                  ];

                  return (
                    <g key={branchKey}>
                      {segs.map((seg, idx) => (
                        <path
                          key={idx}
                          d={seg.path}
                          fill="none"
                          stroke={seg.view.specimenUnlocked || seg.view.colonyUnlocked || isFocused ? accent : '#E6D5B8'}
                          strokeOpacity={
                            seg.view.specimenUnlocked
                              ? 0.9
                              : seg.view.colonyUnlocked
                              ? 0.48
                              : isFocused
                              ? 0.36
                              : 0.16
                          }
                          strokeWidth={seg.view.specimenUnlocked ? 2.8 : 1.8}
                          strokeDasharray={seg.view.specimenUnlocked || seg.view.colonyUnlocked ? undefined : '5 5'}
                          strokeLinecap="round"
                        />
                      ))}
                    </g>
                  );
                })}
              </svg>

              {/* Central Crab Illustration */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square pointer-events-none"
                style={{
                  left: `${(CONSTELLATION_CENTER.x / CONSTELLATION_WIDTH) * 100}%`,
                  top: `${(CONSTELLATION_CENTER.y / CONSTELLATION_HEIGHT) * 100}%`,
                }}
              >
                <EvolutionCrabCanvas
                  species={activeSpecimen?.species ?? 'FIDDLER'}
                  evolutionBranch={previewBranch}
                  evolutionTier={previewTier}
                  customGlaze={activeSpecimen?.customGlaze}
                  customAccessory={activeSpecimen?.customAccessory}
                  customAura={activeSpecimen?.customAura}
                  isPreview={isShowingPreview}
                />
              </div>

              {/* 9 Interactive Constellation Stars */}
              {CONSTELLATION_NODES.map((node) => {
                const view = getConstellationNodeViewState(node.id, stats, specimenSummary);
                const info = getNodeInfoById(node.id).node;
                const accent = info.accentHex;
                const isSelected = selectedNode.id === node.id;

                const borderColor =
                  view.status === 'SPECIMEN_ACTIVE' || isSelected
                    ? accent
                    : view.status === 'COLONY_DISCOVERED'
                    ? `${accent}99`
                    : view.status === 'READY'
                    ? '#E6D5B8'
                    : '#E6D5B840';

                const bgClass =
                  view.status === 'SPECIMEN_ACTIVE'
                    ? 'bg-[#12363F]'
                    : view.status === 'COLONY_DISCOVERED'
                    ? 'bg-[#0F2C33]'
                    : 'bg-[#091D22]/95';

                const iconColor =
                  view.status === 'SPECIMEN_ACTIVE'
                    ? accent
                    : view.status === 'COLONY_DISCOVERED'
                    ? `${accent}DD`
                    : view.status === 'READY'
                    ? '#F7F1E5'
                    : '#94A3B8';

                const labelPlacement = getNodeLabelPlacement(node.id);
                const isTier3 = node.tier === 3;

                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      setFeedback(null);
                    }}
                    aria-label={`${info.title} (${EVOLUTION_TREE[node.branch].name} Nivel ${node.tier})`}
                    aria-pressed={isSelected}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer focus:outline-none"
                    style={{
                      left: `${(node.x / CONSTELLATION_WIDTH) * 100}%`,
                      top: `${(node.y / CONSTELLATION_HEIGHT) * 100}%`,
                    }}
                  >
                    <span
                      className={`relative flex items-center justify-center ${
                        isTier3 ? 'w-9 h-9 sm:w-12 sm:h-12' : 'w-8 h-8 sm:w-11 sm:h-11'
                      } rounded-full border-2 transition-transform duration-150 group-hover:scale-105 ${bgClass} ${
                        isSelected ? 'scale-110 ring-2 ring-[#FFFDF9]/60 ring-offset-2 ring-offset-[#092026]' : ''
                      }`}
                      style={{
                        borderColor,
                        borderStyle: view.status === 'LOCKED' ? 'dashed' : 'solid',
                        boxShadow:
                          view.status === 'SPECIMEN_ACTIVE' || isSelected
                            ? `0 0 18px ${accent}52`
                            : undefined,
                      }}
                    >
                      {renderNodeIcon(node.id, iconColor)}
                    </span>

                    <span
                      className={`pointer-events-none absolute ${labelPlacement} whitespace-nowrap text-[10px] sm:text-[11px] font-semibold leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.94)] ${
                        isSelected || view.status === 'SPECIMEN_ACTIVE' ? 'text-[#FFFDF9]' : 'text-[#E6D5B8]/82'
                      }`}
                    >
                      {SHORT_NODE_LABEL[node.id]}{' '}
                      <span className="font-mono text-[9.5px] opacity-75">{tierToRoman(node.tier)}</span>
                    </span>
                  </button>
                );
              })}

              {/* Branch Names in Clear Outer Corners */}
              <div className="pointer-events-none absolute top-1 left-2 text-[11px] font-semibold text-[#F59E0B]/88">
                Rama Coraza
              </div>
              <div className="pointer-events-none absolute bottom-1.5 left-2 text-[11px] font-semibold text-[#38BDF8]/88">
                Rama Branquial
              </div>
              <div className="pointer-events-none absolute bottom-1.5 right-2 text-[11px] font-semibold text-[#4ADE80]/88 text-right">
                Rama Ágil
              </div>
            </div>

            {/* Quiet specimen caption below constellation */}
            <div className="mt-1 text-center text-xs text-[#E6D5B8]/80">
              {activeSpecimen ? (
                <>
                  <span className="font-semibold text-[#F7F1E5]">{activeSpecimen.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{SPECIES_GUIDE[activeSpecimen.species].commonName}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{activeSpecimen.moltCount ?? 0} mudas</span>
                  {isShowingPreview && (
                    <span className="block mt-0.5 text-[11px] text-[#FDE68A]">
                      Vista previa del rasgo seleccionado
                    </span>
                  )}
                </>
              ) : (
                <span>Colonia sin especímenes activos</span>
              )}
            </div>
          </section>

          {/* Right: Node Inspector & Tiered Actions */}
          <aside className="flex flex-col justify-between gap-4 p-4 sm:p-5 bg-[#0C242A] border-t lg:border-t-0 lg:border-l border-[#E6D5B8]/14 overflow-y-auto">
            <div className="space-y-4">
              {/* Quick 3-tier selector for active branch */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#081A1F] border border-[#E6D5B8]/10">
                {selectedNodeInfo.branch.nodes.map((branchNode) => {
                  const active = branchNode.id === selectedNode.id;
                  const bv = getConstellationNodeViewState(branchNode.id, stats, specimenSummary);
                  return (
                    <button
                      key={branchNode.id}
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(branchNode.id);
                        setFeedback(null);
                      }}
                      className={`px-2 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#174650] text-[#FFFDF9] border border-[#E6D5B8]/25'
                          : bv.specimenUnlocked
                          ? 'text-[#86EFAC] hover:bg-[#12353D]'
                          : 'text-[#E6D5B8]/75 hover:bg-[#12353D]'
                      }`}
                    >
                      Nivel {branchNode.tier} {bv.specimenUnlocked ? '✓' : ''}
                    </button>
                  );
                })}
              </div>

              {/* Node Header */}
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#E6D5B8]/75">
                  <span className="font-medium" style={{ color: selectedNode.accentHex }}>
                    {selectedNodeInfo.branch.name} · Nivel {selectedNode.tier}
                  </span>
                  <span className="font-mono tabular-nums">{selectedNode.moltsRequired} mudas</span>
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#F7F1E5] leading-snug">
                  {selectedNode.title}
                </h3>
                <p className="mt-1 text-xs text-[#E6D5B8]/70">{selectedNodeInfo.branch.focusDesc}</p>
              </div>

              {/* Explicit Status & Colony Count */}
              <div className="py-2.5 border-y border-[#E6D5B8]/12 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-[#F7F1E5]">
                  {selectedViewState.status === 'SPECIMEN_ACTIVE'
                    ? `✓ Activo en ${activeSpecimen?.name}`
                    : selectedViewState.status === 'COLONY_DISCOVERED'
                    ? 'Descubierto en la colonia'
                    : selectedViewState.status === 'READY'
                    ? 'Disponible para despertar'
                    : `Requiere Nivel ${Math.max(1, selectedNode.tier - 1)} previo`}
                </span>
                <span
                  className="font-mono tabular-nums font-semibold"
                  style={{ color: selectedViewState.colonyUnlocked ? selectedNode.accentHex : '#94A3B8' }}
                >
                  {selectedViewState.colonyActiveCount} en colonia
                </span>
              </div>

              {/* Physical Trait & Survival Effect */}
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-[#E6D5B8]/70">Mutación física</div>
                  <p className="mt-1 text-xs text-[#E6D5B8]/90 leading-relaxed">{selectedNode.visualDesc}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#E6D5B8]/70">Efecto de supervivencia</div>
                  <p className="mt-1 text-sm font-medium text-[#86EFAC] leading-relaxed">
                    {selectedNode.survivalEffect}
                  </p>
                </div>
              </div>

              {/* Natural Molt Focus Selector */}
              <div className="pt-2 border-t border-[#E6D5B8]/12 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#E6D5B8]/80">Enfoque en mudas naturales</span>
                  <span className="text-[11px] text-[#E6D5B8]/60">
                    {FOCUS_OPTIONS.find((f) => f.id === stats.focus)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#081A1F] border border-[#E6D5B8]/10">
                  {FOCUS_OPTIONS.map((opt) => {
                    const active = stats.focus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetFocus(opt.id)}
                        className={`px-2 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#D95D39] text-[#FFFDF9]'
                            : 'text-[#E6D5B8]/80 hover:bg-[#13353D] hover:text-[#F7F1E5]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {feedback && (
                <div className="rounded-lg bg-[#12353D] border border-[#FDE68A]/30 px-3.5 py-2.5 text-xs text-[#FDE68A]">
                  {feedback}
                </div>
              )}
            </div>

            {/* Primary & Reorient Actions */}
            <div className="pt-3 border-t border-[#E6D5B8]/12 space-y-2">
              {canReorientActiveSpecimen && activeSpecimen && (
                <button
                  type="button"
                  disabled={!canAffordReorient}
                  onClick={handleReorientBranch}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap border ${
                    canAffordReorient
                      ? 'bg-[#133A43] hover:bg-[#1A4E59] border-[#67E8F9]/45 text-[#E0F2FE] cursor-pointer'
                      : 'bg-[#143038] border-[#E6D5B8]/10 text-[#E6D5B8]/45 cursor-not-allowed'
                  }`}
                >
                  <RefreshCw className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Reorientar {activeSpecimen.name} a {selectedNodeInfo.branch.name.replace('Rama ', '')} ·{' '}
                    {EVOLUTION_REORIENT_COST}n
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={!canInduceSelected}
                onClick={handleInduceMutation}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors text-center whitespace-nowrap ${
                  canInduceSelected
                    ? 'bg-[#D95D39] hover:bg-[#E76F51] text-[#FFFDF9] cursor-pointer shadow-lg'
                    : 'bg-[#173941] text-[#E6D5B8]/45 cursor-not-allowed'
                }`}
              >
                <Dna className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {candidateCrabName && candidateForSelectedBranch
                    ? isNextStepAdvance
                      ? `Evolucionar a N${candidateForSelectedBranch.nextTier} (${candidateCrabName}) · ${mutationCost}n`
                      : `Despertar N${candidateForSelectedBranch.nextTier} en ${candidateCrabName} · ${mutationCost}n`
                    : 'Colonia al máximo evolutivo (N3)'}
                </span>
              </button>

              <p className="text-[11px] text-[#E6D5B8]/70 text-center leading-relaxed">
                {candidateCrabName && candidateTargetNode && candidateForSelectedBranch
                  ? isNextStepAdvance
                    ? `Siguiente para ${candidateCrabName}: ${candidateTargetNode.title} · o gratis con ${candidateTargetNode.moltsRequired} mudas.`
                    : candidateForSelectedBranch.crabId !== activeSpecimen?.id && activeSpecimen
                    ? `${activeSpecimen.name} sigue otra rama (puedes reorientarlo arriba o aplicar a ${candidateCrabName}).`
                    : `También evoluciona gratis al completar ${selectedNode.moltsRequired} mudas bajo tierra.`
                  : 'Cada estrella descubierta otorga +5% permanente al nácar pasivo de toda la colonia.'}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
