import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Dna,
  Gem,
  Heart,
  Leaf,
  LifeBuoy,
  Lock,
  Shell,
  ShieldCheck,
  Shovel,
  Sparkles,
  Star,
  Trophy,
  Waves,
} from 'lucide-react';
import type { AchievementCategory, AchievementId, AchievementSnapshotItem } from '../game/types';

interface AchievementBadgesProps {
  items: AchievementSnapshotItem[];
}

const ACHIEVEMENT_ICONS: Record<AchievementId, typeof Trophy> = {
  MOLT_1: Shell,
  MOLT_10: Sparkles,
  MOLT_25: Crown,
  EVOLUTION_3: Dna,
  RARE_SPECIES_1: Compass,
  RARE_SPECIES_ALL: Star,
  ALL_SPECIES: BookOpen,
  ECO_HEALTH_95: Leaf,
  ECO_HEALTH_100: ShieldCheck,
  BEACH_MODE: Waves,
  RESCUES_5: LifeBuoy,
  EXCAVATIONS_15: Shovel,
  BOND_100: Heart,
};

const CATEGORY_STYLE: Record<
  AchievementCategory,
  {
    label: string;
    textCls: string;
    unlockedCardCls: string;
    medallionCls: string;
    iconCls: string;
  }
> = {
  MUDAS: {
    label: 'Ecdisis y evolución',
    textCls: 'text-[#FDE68A]',
    unlockedCardCls: 'bg-[#16424A] border-[#FDE68A]/50 hover:border-[#FDE68A]/80',
    medallionCls: 'bg-[#FDE68A]/16 border-[#FDE68A]/60 ring-2 ring-[#FDE68A]/20',
    iconCls: 'text-[#FDE68A]',
  },
  ESPECIES: {
    label: 'Especies',
    textCls: 'text-[#67E8F9]',
    unlockedCardCls: 'bg-[#15414A] border-[#67E8F9]/50 hover:border-[#67E8F9]/80',
    medallionCls: 'bg-[#67E8F9]/16 border-[#67E8F9]/60 ring-2 ring-[#67E8F9]/20',
    iconCls: 'text-[#67E8F9]',
  },
  ECOSISTEMA: {
    label: 'Ecosistema',
    textCls: 'text-[#86EFAC]',
    unlockedCardCls: 'bg-[#154242] border-[#86EFAC]/50 hover:border-[#86EFAC]/80',
    medallionCls: 'bg-[#86EFAC]/16 border-[#86EFAC]/60 ring-2 ring-[#86EFAC]/20',
    iconCls: 'text-[#86EFAC]',
  },
  CUIDADO: {
    label: 'Cuidado y rescate',
    textCls: 'text-[#FDA4AF]',
    unlockedCardCls: 'bg-[#193F48] border-[#FDA4AF]/50 hover:border-[#FDA4AF]/80',
    medallionCls: 'bg-[#FDA4AF]/16 border-[#FDA4AF]/60 ring-2 ring-[#FDA4AF]/20',
    iconCls: 'text-[#FDA4AF]',
  },
};

export function AchievementBadges({ items }: AchievementBadgesProps) {
  const [selectedId, setSelectedId] = useState<AchievementId | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !items.some((i) => i.id === selectedId)) {
      const firstUnlocked = items.find((i) => i.unlocked);
      setSelectedId((firstUnlocked ?? items[0]).id);
    }
  }, [items, selectedId]);

  if (items.length === 0) {
    return (
      <div className="mt-3 rounded-lg bg-[#14373E]/70 border border-[#E6D5B8]/12 p-4 text-xs text-[#E6D5B8]/70">
        No hay insignias en esta categoría.
      </div>
    );
  }

  const selected = items.find((i) => i.id === selectedId) ?? items[0];
  const SelectedIcon = ACHIEVEMENT_ICONS[selected.id] ?? Trophy;
  const selectedStyle = CATEGORY_STYLE[selected.category];
  const selectedPct = Math.min(100, Math.round((selected.current / selected.target) * 100));

  return (
    <div className="mt-3 space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {items.map((item) => {
          const Icon = ACHIEVEMENT_ICONS[item.id] ?? Trophy;
          const style = CATEGORY_STYLE[item.category];
          const pct = Math.min(100, Math.round((item.current / item.target) * 100));
          const isSelected = item.id === selected.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              aria-pressed={isSelected}
              title={item.description}
              className={`group relative flex flex-col items-center text-center rounded-xl border p-2.5 sm:p-3 transition-all cursor-pointer ${
                item.unlocked
                  ? style.unlockedCardCls
                  : 'bg-[#102E34]/85 border-dashed border-[#E6D5B8]/18 hover:border-[#E6D5B8]/38 hover:bg-[#13363D]'
              } ${isSelected ? 'ring-2 ring-[#F7F1E5]/45' : ''}`}
            >
              {/* Status corner indicator */}
              <span
                className={`absolute top-2 right-2 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-semibold ${
                  item.unlocked ? 'bg-[#4ADE80]/15 text-[#86EFAC]' : 'bg-[#0B2227]/80 text-[#F9A8D4]/80'
                }`}
              >
                <Gem className="w-2.5 h-2.5" />+{item.rewardPearls}
              </span>

              {/* Medallion emblem */}
              <div className="relative mt-4 sm:mt-1">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full border transition-transform group-hover:scale-105 ${
                    item.unlocked
                      ? style.medallionCls
                      : 'bg-[#0B2227] border-[#E6D5B8]/15'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${
                      item.unlocked ? style.iconCls : 'text-[#E6D5B8]/35'
                    }`}
                  />
                </div>

                {/* Locked / Unlocked state dot */}
                <span
                  aria-label={item.unlocked ? 'Desbloqueado' : 'Bloqueado'}
                  className={`absolute -bottom-0.5 -right-0.5 flex items-center justify-center w-5 h-5 rounded-full border-2 border-[#0F2D33] ${
                    item.unlocked ? 'bg-[#166534] text-[#4ADE80]' : 'bg-[#183339] text-[#E6D5B8]/65'
                  }`}
                >
                  {item.unlocked ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-2.5 h-2.5" />}
                </span>
              </div>

              <div
                className={`mt-2.5 text-xs font-semibold leading-snug line-clamp-2 ${
                  item.unlocked ? 'text-[#F7F1E5]' : 'text-[#E6D5B8]/70'
                }`}
              >
                {item.title}
              </div>

              <div className="mt-2 w-full">
                <div className="h-1.5 w-full rounded-full bg-[#0A1F24] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.unlocked ? 'bg-[#4ADE80]' : 'bg-[#FDE68A]/80'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className={item.unlocked ? 'text-[#86EFAC]' : 'text-[#E6D5B8]/55'}>
                    {item.unlocked ? 'Logrado' : `${pct}%`}
                  </span>
                  <span className="text-[#E6D5B8]/70">
                    {item.current}/{item.target}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Badge Spotlight */}
      <div
        className={`rounded-xl border p-4 transition-colors ${
          selected.unlocked
            ? 'bg-[#16424A] border-[#FDE68A]/45'
            : 'bg-[#12333A] border-[#E6D5B8]/16'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex items-center justify-center w-11 h-11 rounded-full border shrink-0 ${
                selected.unlocked
                  ? selectedStyle.medallionCls
                  : 'bg-[#0B2227] border-[#E6D5B8]/15'
              }`}
            >
              <SelectedIcon
                className={`w-5 h-5 ${
                  selected.unlocked ? selectedStyle.iconCls : 'text-[#E6D5B8]/45'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-semibold uppercase tracking-wide ${selectedStyle.textCls}`}>
                  {selectedStyle.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                    selected.unlocked
                      ? 'bg-[#4ADE80]/15 text-[#86EFAC]'
                      : 'bg-[#0B2227] text-[#E6D5B8]/70'
                  }`}
                >
                  {selected.unlocked ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Desbloqueado</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>Bloqueado</span>
                    </>
                  )}
                </span>
              </div>

              <div className="mt-0.5 text-sm font-semibold text-[#F7F1E5]">{selected.title}</div>
              <p className="mt-0.5 text-xs text-[#E6D5B8]/85 leading-relaxed">{selected.description}</p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E6D5B8]/12">
            <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-mono tabular-nums font-semibold bg-[#F9A8D4]/12 text-[#F9A8D4]">
              <Gem className="w-3.5 h-3.5" />+{selected.rewardPearls} Perlas
            </span>
            <span className="text-xs font-mono tabular-nums text-[#E6D5B8]/80">
              {selected.current}/{selected.target}
              {selected.unit ? ` ${selected.unit}` : ''} ({selectedPct}%)
            </span>
            {selected.unlocked && selected.unlockedAt && (
              <span className="text-[11px] text-[#E6D5B8]/60">
                Obtenido el {new Date(selected.unlockedAt).toLocaleDateString('es-ES')}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
