import { useState } from 'react';
import BACKDROP_URL from '../assets/images/crab_sanctuary_title_backdrop_1794965198296.jpg';
import { PrivacyModal } from './GameModals';

interface TitleScreenProps {
  onStart: () => void;
  onContinue?: () => void;
  onOpenGuide: () => void;
  onOpenLog: () => void;
  logCount: number;
  privacyOpen?: boolean;
  onOpenPrivacy?: () => void;
  onClosePrivacy?: () => void;
}

export function TitleScreen({
  onStart,
  onContinue,
  onOpenGuide,
  onOpenLog,
  logCount,
  privacyOpen: controlledPrivacyOpen,
  onOpenPrivacy,
  onClosePrivacy,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [internalPrivacyOpen, setInternalPrivacyOpen] = useState(false);

  const isPrivacyOpen = controlledPrivacyOpen ?? internalPrivacyOpen;
  const openPrivacy = () => (onOpenPrivacy ? onOpenPrivacy() : setInternalPrivacyOpen(true));
  const closePrivacy = () => (onClosePrivacy ? onClosePrivacy() : setInternalPrivacyOpen(false));

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0F2D33] select-none">
      {isPrivacyOpen && <PrivacyModal onClose={closePrivacy} />}
      {!imgFailed ? (
        <img
          src={BACKDROP_URL}
          alt="Estuario costero de manglares con cangrejos violinistas y ermitaños sobre arena húmeda"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#1D4E56] via-[#2B4C3F] to-[#8E785D]"
        />
      )}

      {/* Measured contrast scrim preserving the vibrant shore art */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-[#0B2025]/92 via-[#0B2025]/72 to-[#0B2025]/45 md:via-[#0B2025]/62 md:to-[#0B2025]/15"
      />

      <div className="relative z-10 h-full overflow-y-auto safe-pad">
        <div className="min-h-full flex flex-col justify-between gap-4 sm:gap-6 max-w-4xl mx-auto px-2 py-2 sm:px-6 sm:py-6 md:px-10 md:py-10">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-medium text-[#E6D5B8]/85 tracking-wide min-w-0">
              De terrario de cristal a santuario de estuario
            </div>
            <button
              type="button"
              onClick={openPrivacy}
              className="px-3 py-1.5 min-h-[36px] rounded-md bg-[#0B2025]/70 hover:bg-[#173E46] border border-[#E6D5B8]/20 text-[#E6D5B8]/85 hover:text-[#F7F1E5] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
            >
              Privacidad
            </button>
          </div>

          <div className="space-y-3.5 sm:space-y-5 max-w-xl my-auto">
            {/* Bespoke inline SVG title lockup */}
            <svg
              viewBox="0 0 540 132"
              className="w-full max-w-[320px] sm:max-w-[440px] md:max-w-[460px] h-auto overflow-visible"
              role="img"
              aria-label="Cangrejal — Santuario Costero"
            >
              {/* Minimalist fiddler crab emblem */}
              <g transform="translate(34, 48)" fill="none" stroke="#D95D39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <ellipse cx="0" cy="4" rx="16" ry="11" fill="#D95D39" fillOpacity="0.16" />
                <path d="M-15 0 Q-26 -8 -23 -15 Q-17 -19 -11 -11" />
                <path d="M14 2 C26 -14 44 -10 38 4 C33 14 18 11 14 2 Z" fill="#D95D39" fillOpacity="0.28" />
                <path d="M-14 8 L-24 15 M-11 11 L-18 20 M12 10 L21 17 M9 13 L15 21" />
                <line x1="-5" y1="-7" x2="-6" y2="-14" />
                <line x1="5" y1="-7" x2="6" y2="-14" />
                <circle cx="-6" cy="-15" r="1.5" fill="#F7F1E5" stroke="none" />
                <circle cx="6" cy="-15" r="1.5" fill="#F7F1E5" stroke="none" />
              </g>

              <text
                x="92"
                y="64"
                fill="#F7F1E5"
                fontFamily="Fraunces Variable, Georgia, serif"
                fontWeight="700"
                fontSize="60"
                letterSpacing="-0.02em"
              >
                Cangrejal
              </text>
              <text
                x="95"
                y="100"
                fill="#E6D5B8"
                fontFamily="Plus Jakarta Sans Variable, sans-serif"
                fontWeight="500"
                fontSize="20"
                letterSpacing="0.06em"
              >
                Santuario Costero
              </text>
            </svg>

            <p className="text-sm sm:text-base md:text-lg leading-relaxed text-[#F7F1E5]/92 max-w-lg">
              Crea un santuario vivo. Cuida a tus cangrejos, descubre especies y evoluciona tu colonia desde un pequeño
              terrario hasta un estuario abierto.
            </p>

            <div className="flex flex-wrap gap-1.5 text-[11px] sm:text-xs font-semibold" aria-label="Características del juego">
              {['Cuida tu colonia', 'Descubre especies', 'Explora y evoluciona'].map((feature) => (
                <span key={feature} className="px-2.5 py-1 rounded-full border border-[#E6D5B8]/30 bg-[#0B2025]/75 text-[#E6D5B8]">{feature}</span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              {onContinue && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="px-6 sm:px-7 py-3 min-h-[46px] rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] active:scale-[0.98] text-[#FFFDF9] font-semibold text-sm sm:text-base transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
                >
                  Continuar santuario
                </button>
              )}
              <button
                type="button"
                onClick={onStart}
                className={`px-6 sm:px-7 py-3 min-h-[46px] rounded-lg active:scale-[0.98] font-semibold text-sm sm:text-base transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A] ${
                  onContinue
                    ? 'bg-[#0F2D33]/88 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5]'
                    : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9]'
                }`}
              >
                {onContinue ? 'Nueva partida' : 'Crear mi santuario'}
              </button>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={onOpenLog}
                  className="px-4 sm:px-5 py-3 min-h-[46px] rounded-lg bg-[#0F2D33]/88 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5] font-medium text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
                >
                  Bitácora {logCount > 0 ? `(${logCount})` : ''}
                </button>

                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="px-4 sm:px-5 py-3 min-h-[46px] rounded-lg bg-[#0F2D33]/88 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5] font-medium text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
                >
                  Guía ecológica
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11px] sm:text-xs md:text-sm text-[#E6D5B8]/78 font-medium tracking-wide">
            <span className="md:hidden">
              Toca un cangrejo para conectar · Arrastra para cargar · Usa la barra inferior para cuidar tu colonia
            </span>
            <span className="hidden md:inline">
              Teclas 1–6 Herramientas · Arrastrar: cargar cangrejos · T Tienda · E Evolución · B Bitácora · F Velocidad · Espacio Pausa
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
