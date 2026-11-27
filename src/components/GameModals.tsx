import { useEffect, useRef, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { AchievementBadges } from './AchievementBadges';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { AchievementCategory, AchievementsSnapshot, HudSnapshot } from '../game/types';

const PRIVACY_POLICY_URL =
  'https://api.apify.com/v2/key-value-stores/GvJuAgdzzaKBMi7mo/records/privacy-cangrejal.html';

interface PrivacyModalProps {
  onClose: () => void;
}

export function PrivacyModal({ onClose }: PrivacyModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08171A]/80 safe-pad"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-5 sm:p-7 text-[#F7F1E5] select-text"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="privacy-modal-title" className="font-display text-xl sm:text-2xl font-bold text-[#F7F1E5]">
            Política de privacidad
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar política de privacidad"
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#E6D5B8]/90">
          Cangrejal: Santuario Costero guarda tu partida únicamente en tu dispositivo (localStorage) y no recopila datos
          personales.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[#E6D5B8]/90">
          No requiere cuenta ni incorpora publicidad o analítica de terceros. Puedes eliminar los datos locales desde
          los ajustes de almacenamiento de Android. Los enlaces externos se rigen por sus propias políticas.
        </p>
        <p className="mt-3 text-sm text-[#E6D5B8]/90">
          Contacto:{' '}
          <a
            href="mailto:josemisaelquinterolopez4313@gmail.com"
            className="underline underline-offset-2 text-[#FDE68A] break-all"
          >
            josemisaelquinterolopez4313@gmail.com
          </a>
        </p>

        <div className="mt-6">
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] font-medium text-sm transition-colors"
          >
            Ver política completa
          </a>
        </div>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'primary',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061418]/80 backdrop-blur-sm safe-pad"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-5 sm:p-6 text-[#F7F1E5] shadow-2xl"
      >
        <h2 id="confirm-modal-title" className="font-display text-lg sm:text-xl font-bold text-[#F7F1E5]">
          {title}
        </h2>
        <p id="confirm-modal-desc" className="mt-2 text-sm leading-relaxed text-[#E6D5B8]/90">
          {description}
        </p>
        <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#E6D5B8] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-5 py-2 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ${
              tone === 'danger'
                ? 'bg-[#DC2626] hover:bg-[#EF4444] text-[#FFFDF9]'
                : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenGuide: () => void;
  onOpenLog: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenGuide, onOpenLog, onBackToTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#08171A]/75 safe-pad">
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/20 p-5 sm:p-6 text-[#F7F1E5]">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F7F1E5]">Santuario en pausa</h2>
        <p className="mt-1.5 text-sm text-[#E6D5B8]/80">
          El ciclo diario, el microclima, las mareas y las mudas están detenidos temporalmente. Tu progreso se ha guardado.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Reanudar
          </button>
          <button
            type="button"
            onClick={onOpenLog}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver bitácora de cangrejos
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver guía ecológica y pistas de excavación
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Reiniciar colonia
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#E6D5B8]/20 hover:bg-[#173E46]/60 text-[#E6D5B8] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  mode: 'VICTORY' | 'GAME_OVER';
  hud: HudSnapshot;
  onContinueFree?: () => void;
  onAdvanceHabitat?: () => void;
  onRestart: () => void;
}

export function OutcomeModal({ mode, hud, onContinueFree, onAdvanceHabitat, onRestart }: OutcomeModalProps) {
  const isVictory = mode === 'VICTORY';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#08171A]/78 safe-pad">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-5 sm:p-7 text-[#F7F1E5]">
        <div className="text-xs font-medium text-[#E6D5B8]/75">
          {isVictory ? 'Equilibrio ecológico alcanzado' : 'Colonia extinguida'}
        </div>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F7F1E5]">
          {isVictory
            ? hud.activeHabitat === 'TERRARIUM'
              ? 'Terrario en equilibrio pleno'
              : 'Estuario costero próspero'
            : hud.activeHabitat === 'TERRARIUM'
            ? 'El terrario quedó vacío'
            : 'La playa quedó vacía'}
        </h2>
        <p className="mt-2 text-sm text-[#E6D5B8]/90 leading-relaxed">
          {isVictory
            ? 'Has ampliado el recinto y mantenido en armonía a las especies con sus mudas, mutaciones, poza y madrigueras.'
            : hud.gameOverReason || 'No quedan cangrejos activos en el hábitat.'}
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E6D5B8]/15">
          <div>
            <div className="text-xs text-[#E6D5B8]/70">Días</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold">{hud.day}</div>
          </div>
          <div>
            <div className="text-xs text-[#E6D5B8]/70">Especies</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold">
              {hud.speciesPresent}/{Object.keys(SPECIES_GUIDE).length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#E6D5B8]/70">Mudas</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold">{hud.moltsCompleted}</div>
          </div>
          <div>
            <div className="text-xs text-[#E6D5B8]/70">Rescates</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold">{hud.rescuedCount}</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          {isVictory && hud.canAdvanceHabitat && onAdvanceHabitat && (
            <button
              type="button"
              onClick={onAdvanceHabitat}
              className="sm:flex-1 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] font-semibold text-sm transition-colors cursor-pointer"
            >
              Mudarse de hábitat (×{(hud.nacarMultiplier + 0.25).toFixed(2)})
            </button>
          )}
          {isVictory && onContinueFree && (
            <button
              type="button"
              onClick={onContinueFree}
              className="sm:flex-1 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] font-semibold text-sm transition-colors cursor-pointer"
            >
              Seguir en modo libre
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className={`sm:flex-1 min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors cursor-pointer ${
              isVictory
                ? 'bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5]'
                : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9]'
            }`}
          >
            {isVictory ? 'Reiniciar colonia' : 'Reintentar'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GuideModalProps {
  achievements: AchievementsSnapshot;
  onClose: () => void;
}

const ACHIEVEMENT_FILTERS: { id: 'ALL' | AchievementCategory; label: string }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'MUDAS', label: 'Mudas' },
  { id: 'ESPECIES', label: 'Especies' },
  { id: 'ECOSISTEMA', label: 'Ecosistema' },
  { id: 'CUIDADO', label: 'Cuidado' },
];

export function GuideModal({ achievements, onClose }: GuideModalProps) {
  const entries = Object.values(SPECIES_GUIDE);
  const [achFilter, setAchFilter] = useState<'ALL' | AchievementCategory>('ALL');
  const achievementsRef = useRef<HTMLElement | null>(null);
  const speciesRef = useRef<HTMLElement | null>(null);
  const mechanicsRef = useRef<HTMLElement | null>(null);

  const scrollTo = (el: HTMLElement | null) => {
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredAchievements =
    achFilter === 'ALL'
      ? achievements.items
      : achievements.items.filter((item) => item.category === achFilter);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08171A]/80 safe-pad">
      <div className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-4 sm:p-6 md:p-8 text-[#F7F1E5]">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-[#F7F1E5]">
              Guía ecológica, clima y evolución
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#E6D5B8]/80">
              Logros del santuario, las {entries.length} especies de cangrejo, vínculos y convivencia entre Terrario y Playa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-[#F7F1E5] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section jump bar */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-[#E6D5B8]/14 pb-3.5">
          <button
            type="button"
            onClick={() => scrollTo(achievementsRef.current)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-[#173E46] hover:bg-[#1E4F59] border border-[#FDE68A]/25 text-xs font-semibold text-[#FDE68A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Logros ({achievements.unlockedCount}/{achievements.totalCount})</span>
          </button>
          <button
            type="button"
            onClick={() => scrollTo(speciesRef.current)}
            className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-xs font-medium text-[#E6D5B8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Especies ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => scrollTo(mechanicsRef.current)}
            className="px-3 py-1.5 min-h-[38px] rounded-lg bg-[#173E46] hover:bg-[#1E4F59] text-xs font-medium text-[#E6D5B8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Clima, evolución y cuidados
          </button>
        </div>

        {/* Achievements Section */}
        <section ref={achievementsRef} aria-label="Logros del santuario" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-[#F7F1E5]">
                <Trophy className="w-5 h-5 text-[#FDE68A]" />
                <span>Logros del santuario</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#E6D5B8]/80">
                Hitos históricos de tu colonia. Cada logro desbloqueado otorga Perlas para equipo e impulsos.
              </p>
            </div>
            <div className="font-mono tabular-nums text-sm font-semibold text-[#FDE68A] bg-[#14373E] border border-[#FDE68A]/25 rounded-lg px-3 py-1.5">
              {achievements.unlockedCount} / {achievements.totalCount} completados
            </div>
          </div>

          {/* Highlight Milestone Counters */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/14 px-3.5 py-2.5">
              <div className="text-[11px] uppercase tracking-wide text-[#E6D5B8]/65">Mudas totales</div>
              <div className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#FDE68A]">
                {achievements.stats.totalMolts}
              </div>
            </div>
            <div className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/14 px-3.5 py-2.5">
              <div className="text-[11px] uppercase tracking-wide text-[#E6D5B8]/65">Especies raras descubiertas</div>
              <div className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#67E8F9]">
                {achievements.stats.rareSpeciesDiscovered} / 3
              </div>
            </div>
            <div className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/14 px-3.5 py-2.5">
              <div className="text-[11px] uppercase tracking-wide text-[#E6D5B8]/65">Salud máx. del ecosistema</div>
              <div className="mt-0.5 font-mono tabular-nums text-xl font-bold text-[#86EFAC]">
                {achievements.stats.maxEcosystemHealth}%
              </div>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {ACHIEVEMENT_FILTERS.map((f) => {
              const active = achFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAchFilter(f.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#D95D39] text-[#FFFDF9]'
                      : 'bg-[#14373E] text-[#E6D5B8]/85 hover:bg-[#173E46] hover:text-[#F7F1E5]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Visual Achievement Badges */}
          <AchievementBadges items={filteredAchievements} />
        </section>

        <section ref={speciesRef} className="mt-7 pt-6 border-t border-[#E6D5B8]/15">
          <h3 className="text-base font-semibold text-[#F7F1E5]">Especies de cangrejo ({entries.length})</h3>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
            {entries.map((sp) => (
              <div key={sp.id} className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/14 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-semibold text-[#F7F1E5]">{sp.commonName}</div>
                    <div className="text-xs italic text-[#E6D5B8]/70">{sp.scientificName}</div>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#0F2D33] text-[#E6D5B8]/85 shrink-0">
                    {sp.rarity}
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-[#E6D5B8]/90 leading-relaxed">{sp.behaviorFact}</p>
                <div className="mt-3 pt-2.5 border-t border-[#E6D5B8]/12 space-y-1 text-xs text-[#E6D5B8]/80">
                  <div>
                    <span className="font-semibold text-[#F7F1E5]">Dieta:</span> {sp.diet}
                  </div>
                  <div>
                    <span className="font-semibold text-[#F7F1E5]">Refugio:</span> {sp.burrowStyle}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section ref={mechanicsRef} className="mt-6 pt-5 border-t border-[#E6D5B8]/15">
          <h3 className="text-base font-semibold text-[#F7F1E5]">Estaciones, clima, evolución [E] y hábitats</h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs md:text-sm text-[#E6D5B8]/90">
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDBA74]">Ciclo estacional (cada 3 días):</span> La paleta del entorno cambia entre Primavera, Verano, Otoño e Invierno. Primavera y Otoño abundan en hojarasca y brotes; Verano acelera las mudas y el Invierno ralentiza la ecdisis y reduce el alimento natural.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#67E8F9]">Árbol evolutivo [E]:</span> Al completar 2 y 4 mudas exitosas, los cangrejos mutan en ramas Coraza, Branquial o Ágil con nuevas formas visuales y ventajas de supervivencia.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDE68A]">Modo Terrario y Modo Playa:</span> Cambia libremente en cualquier momento entre tu Terrario de cristal (capacidad compacta de 5 a 8 cangrejos) y la Playa abierta (12 a 24 ejemplares). Envía cangrejos directamente de un hábitat a otro desde su tarjeta o el Inventario.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#93C5FD]">Microclima y tormentas de costa:</span> En Terrario el aspersor y la lámpara regulan la neblina y el aspecto del cristal (puedes cambiar entre los 5 estilos en cualquier instante); en la Playa llegan mareas oceánicas y tormentas con conchas nacaradas.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDE68A]">Anillo ámbar vibrante y muda:</span> Excava [2] el anillo ámbar para rescatar atrapados, pero espera a que el anillo punteado de muda endurezca antes de abrirlo.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FCA5A5]">Aves costeras (Modo Playa):</span> Dentro del terrario de cristal tus cangrejos están protegidos; al visitar el Modo Playa, garzas y gaviotas sobrevuelan la arena abierta y deberás plantar mangles [5] o ahuyentarlas.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#86EFAC]">Decoración natural [6] y natación acuática:</span> Coloca corales, rocas y algas para elevar la felicidad. Al entrar en la poza o en la marea, los cangrejos frenan al contacto, reman con sus patas dejando estelas y burbujas, y rehidratan sus branquias con brillo húmedo.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDA4AF]">Danzas de cortejo nupcial:</span> Antes de aparearse, los adultos realizan pasos laterales, espirales y reverencias. Con alta felicidad y salud ejecutan una danza compleja que garantiza crías vigorosas y nácar extra.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDA4AF]">Personalidad y vínculo:</span> Cada cangrejo es Audaz, Tímido,
              Curioso, Perezoso, Juguetón o Glotón, y tiene una comida favorita. Cuidarlo, alimentarlo y rescatarlo sube su
              vínculo (4 corazones): los Confiados no huyen, los Amigos te siguen y los Inseparables producen +25% nácar.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#93C5FD]">Cargar y soltar:</span> Mantén pulsado y arrastra un cangrejo
              para llevarlo. Suéltalo en el agua para hidratarlo con un chapuzón. Si lo sueltas en movimiento rebota y se desliza. A los
              juguetones les encanta; a los tímidos les estresa hasta que confían en ti.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#D9F99D]">Hongos y comida podrida:</span> El sustrato empapado y sin
              oxígeno cría hongos que enferman a los cangrejos cercanos. Ráspalos con Observar o elimínalos con Excavar
              (que además airea). Retira los restos de comida podrida antes de que se conviertan en moho.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDBA74]">Capacidad por hábitat y estilo único:</span> El Terrario acoge un grupo cercano (+1 por expansión) mientras la Playa alberga una colonia amplia (+2 por expansión). Abre cofres para conseguir pieles, ropa y auras únicas para cada cangrejo.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3 sm:col-span-2">
              <span className="font-semibold text-[#F9A8D4]">Encargos, Perlas y guardado:</span> Completa los encargos del
              panel superior para ganar Perlas, y recoge cofres flotantes en el agua. Las Perlas activan impulsos y la Pinza
              automática. La partida se guarda sola cada 20 segundos y al pausar.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3 sm:col-span-2">
              <span className="font-semibold text-[#FDE68A]">Entorno táctil y hallazgos [1]:</span> Con Observar [1] puedes chapotear en la poza (hidrata cangrejos y ahuyenta pececillos), sacudir mangles para soltar hojas, voltear rocas o tocar corales para subir la felicidad, raspar rocas calcáreas, recoger caracolas/ostras perlíferas y hacer clic derecho para guiar a un cangrejo.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

