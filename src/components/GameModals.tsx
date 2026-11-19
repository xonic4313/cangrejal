import { X } from 'lucide-react';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { HudSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenGuide: () => void;
  onOpenLog: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onOpenGuide, onOpenLog, onBackToTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#08171A]/75 p-4">
      <div className="w-full max-w-md rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/20 p-6 text-[#F7F1E5]">
        <h2 className="font-display text-2xl font-bold text-[#F7F1E5]">Santuario en pausa</h2>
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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#08171A]/78 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-7 text-[#F7F1E5]">
        <div className="text-xs font-medium text-[#E6D5B8]/75">
          {isVictory ? 'Equilibrio ecológico alcanzado' : 'Colonia extinguida'}
        </div>
        <h2 className="mt-1 font-display text-3xl font-bold text-[#F7F1E5]">
          {isVictory
            ? hud.habitatTier < 4
              ? 'Terrario en equilibrio pleno'
              : 'Estuario costero próspero'
            : hud.habitatTier < 4
            ? 'El terrario quedó vacío'
            : 'El estuario quedó vacío'}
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

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {isVictory && hud.canAdvanceHabitat && onAdvanceHabitat && (
            <button
              type="button"
              onClick={onAdvanceHabitat}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#FDE68A] hover:bg-[#FEF08A] text-[#0B2025] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Mudarse de hábitat (×{(hud.nacarMultiplier + 0.25).toFixed(2)})
            </button>
          )}
          {isVictory && onContinueFree && (
            <button
              type="button"
              onClick={onContinueFree}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Seguir en modo libre
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className={`flex-1 min-h-[44px] px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ${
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
  onClose: () => void;
}

export function GuideModal({ onClose }: GuideModalProps) {
  const entries = Object.values(SPECIES_GUIDE);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08171A]/80 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#0F2D33] border border-[#E6D5B8]/25 p-6 md:p-8 text-[#F7F1E5]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F7F1E5]">
              Guía ecológica, clima y evolución
            </h2>
            <p className="mt-1 text-sm text-[#E6D5B8]/80">
              Las {entries.length} especies de cangrejo, personalidades, vínculos, retos del hábitat y progresión al Modo Playa.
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

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {entries.map((sp) => (
            <div key={sp.id} className="rounded-lg bg-[#14373E] border border-[#E6D5B8]/14 p-4">
              <div className="text-base font-semibold text-[#F7F1E5]">{sp.commonName}</div>
              <div className="text-xs italic text-[#E6D5B8]/70">{sp.scientificName}</div>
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

        <div className="mt-6 pt-5 border-t border-[#E6D5B8]/15">
          <h3 className="text-base font-semibold text-[#F7F1E5]">Estaciones, clima, evolución [E] y hábitats</h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs md:text-sm text-[#E6D5B8]/90">
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDBA74]">Ciclo estacional (cada 3 días):</span> La paleta del entorno cambia entre Primavera, Verano, Otoño e Invierno. Primavera y Otoño abundan en hojarasca y brotes; Verano acelera las mudas y el Invierno ralentiza la ecdisis y reduce el alimento natural.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#67E8F9]">Árbol evolutivo [E]:</span> Al completar 2 y 4 mudas exitosas, los cangrejos mutan en ramas Coraza, Branquial o Ágil con nuevas formas visuales y ventajas de supervivencia.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDE68A]">Terrarios (Hábitats 1–3) y Modo Playa (Hábitat 4):</span> Empiezas en un terrario de cristal bajo techo, con poza de agua y microclima controlado. Cada vez que expandas al Nivel 4 puedes mudarte a un vivero mayor hasta desbloquear el Modo Playa en el estuario real.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#93C5FD]">Microclima y tormentas de costa:</span> En terrario el aspersor y la lámpara regulan la neblina y humedad; más adelante en el Modo Playa llegan mareas oceánicas y tormentas de verano que dejan conchas nacaradas.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDE68A]">Anillo ámbar vibrante y muda:</span> Excava [2] el anillo ámbar para rescatar atrapados, pero espera a que el anillo punteado de muda endurezca antes de abrirlo.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FCA5A5]">Aves costeras (Modo Playa):</span> Dentro del terrario de cristal tus cangrejos están protegidos; al desbloquear el Modo Playa (Hábitat 4), garzas y gaviotas sobrevuelan la arena abierta y deberás plantar mangles [5] o ahuyentarlas.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#86EFAC]">Decoración natural [6] y física acuática:</span> Coloca corales, rocas y algas para elevar la felicidad. Al entrar en la poza del terrario (o la marea en la playa) los cangrejos flotan, generan ondas y rehidratan sus branquias.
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
              para llevarlo. Suéltalo en el agua para hidratarlo. Si lo sueltas en movimiento rebota y se desliza. A los
              juguetones les encanta; a los tímidos les estresa hasta que confían en ti.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#D9F99D]">Hongos y comida podrida:</span> El sustrato empapado y sin
              oxígeno cría hongos que enferman a los cangrejos cercanos. Ráspalos con Observar o elimínalos con Excavar
              (que además airea). Retira los restos de comida podrida antes de que se conviertan en moho.
            </div>
            <div className="rounded-lg bg-[#14373E]/70 p-3">
              <span className="font-semibold text-[#FDBA74]">Territorio y espacio:</span> Si la colonia supera su capacidad
              los cangrejos se estresan y los machos pelean más. Haz clic sobre una pelea para separarlos. Los ermitaños que
              crecen necesitan una caracola nueva: recoge una caracola de la orilla.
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
        </div>
      </div>
    </div>
  );
}

