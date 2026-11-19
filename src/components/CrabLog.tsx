import { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { SPECIES_GUIDE, TIDE_LABELS } from '../game/speciesInfo';
import type { CrabLogCategory, CrabLogEntry } from '../game/types';

interface CrabLogProps {
  entries: CrabLogEntry[];
  onClear: () => void;
  onClose: () => void;
}

type LogFilter = 'ALL' | CrabLogCategory;

const FILTER_TABS: { id: LogFilter; label: string }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'MUDA', label: 'Mudas' },
  { id: 'EVOLUCION', label: 'Evolución' },
  { id: 'APAREAMIENTO', label: 'Apareamientos' },
  { id: 'TESORO', label: 'Tesoros' },
  { id: 'RESCATE', label: 'Rescates' },
  { id: 'DEPREDADOR', label: 'Depredadores' },
  { id: 'ECOSISTEMA', label: 'Ecosistema' },
  { id: 'DESCUBRIMIENTO', label: 'Especies' },
  { id: 'DESPEDIDA', label: 'En memoria' },
];

const CATEGORY_LABELS: Record<CrabLogCategory, { label: string; textClass: string }> = {
  MUDA: { label: 'Muda', textClass: 'text-[#FDE68A]' },
  EVOLUCION: { label: 'Evolución', textClass: 'text-[#67E8F9]' },
  APAREAMIENTO: { label: 'Apareamiento', textClass: 'text-[#86EFAC]' },
  TESORO: { label: 'Tesoro', textClass: 'text-[#FCD34D]' },
  RESCATE: { label: 'Rescate', textClass: 'text-[#93C5FD]' },
  DEPREDADOR: { label: 'Depredador', textClass: 'text-[#FCA5A5]' },
  ECOSISTEMA: { label: 'Ecosistema', textClass: 'text-[#E6D5B8]' },
  DESCUBRIMIENTO: { label: 'Descubrimiento', textClass: 'text-[#F9A8D4]' },
  DESPEDIDA: { label: 'En memoria', textClass: 'text-[#C4B5FD]' },
};

export function CrabLog({ entries, onClear, onClose }: CrabLogProps) {
  const [filter, setFilter] = useState<LogFilter>('ALL');

  const counts = useMemo(() => {
    const map: Record<CrabLogCategory, number> = {
      MUDA: 0,
      EVOLUCION: 0,
      APAREAMIENTO: 0,
      TESORO: 0,
      RESCATE: 0,
      DEPREDADOR: 0,
      ECOSISTEMA: 0,
      DESCUBRIMIENTO: 0,
      DESPEDIDA: 0,
    };
    for (const e of entries) {
      if (e.category in map) map[e.category]++;
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return entries;
    return entries.filter((e) => e.category === filter);
  }, [entries, filter]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08171A]/82 p-4">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 text-[#F7F1E5] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 md:px-8 border-b border-[#E6D5B8]/14">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F7F1E5]">
              Bitácora de cangrejos
            </h2>
            <p className="mt-1 text-xs md:text-sm text-[#E6D5B8]/80 font-mono tabular-nums">
              Mudas: {counts.MUDA} · Evoluciones: {counts.EVOLUCION} · Apareamientos: {counts.APAREAMIENTO} · Tesoros: {counts.TESORO} · Depredadores: {counts.DEPREDADOR}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Limpiar bitácora"
                className="flex items-center gap-1.5 px-3 h-11 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#E6D5B8] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar bitácora"
              className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-6 py-3 md:px-8 border-b border-[#E6D5B8]/10 bg-[#0C252A]">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D95D39] text-[#FFFDF9]'
                      : 'text-[#E6D5B8]/85 hover:bg-[#173E46] hover:text-[#F7F1E5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Entries List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 md:px-8 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="text-base font-semibold text-[#F7F1E5]">
                {entries.length === 0
                  ? 'Aún no hay registros en la bitácora'
                  : 'No hay eventos en esta categoría'}
              </div>
              <p className="text-xs md:text-sm text-[#E6D5B8]/75 max-w-md mx-auto">
                Inicia el santuario y observa cómo se registran automáticamente las mudas, nacimientos, rescates y hallazgos bajo la arena.
              </p>
            </div>
          ) : (
            filtered.map((entry) => {
              const cat = CATEGORY_LABELS[entry.category] ?? CATEGORY_LABELS.ECOSISTEMA;
              const speciesName = entry.species ? SPECIES_GUIDE[entry.species].commonName : null;
              return (
                <div
                  key={entry.id}
                  className="rounded-lg bg-[#14373E]/85 border border-[#E6D5B8]/12 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#E6D5B8]/75">
                    <span className={`font-semibold ${cat.textClass}`}>{cat.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Día {entry.day}</span>
                    <span aria-hidden="true">·</span>
                    <span>{TIDE_LABELS[entry.tidePhase] ?? ''}</span>
                    {speciesName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{speciesName}</span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#F7F1E5]">{entry.title}</div>
                  <p className="mt-0.5 text-xs text-[#E6D5B8]/88 leading-relaxed">{entry.detail}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
