import { useState } from 'react';
import BACKDROP_URL from '../assets/images/crab_sanctuary_title_backdrop_1794965198296.jpg';

interface TitleScreenProps {
  onStart: () => void;
  onContinue?: () => void;
  onOpenGuide: () => void;
  onOpenLog: () => void;
  logCount: number;
}

export function TitleScreen({ onStart, onContinue, onOpenGuide, onOpenLog, logCount }: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0F2D33] select-none">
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

      {/* Measured contrast scrim preserving the vibrant shore art on the right */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0B2025]/92 via-[#0B2025]/62 to-[#0B2025]/15"
      />

      <div className="relative z-10 flex flex-col justify-between h-full max-w-3xl px-8 py-10 md:px-14 md:py-14">
        <div className="text-sm font-medium text-[#E6D5B8]/80 tracking-wide">
          De terrario de cristal a santuario de estuario
        </div>

        <div className="space-y-6 max-w-xl">
          {/* Bespoke inline SVG title lockup */}
          <svg
            viewBox="0 0 540 132"
            className="w-full max-w-[460px] h-auto overflow-visible"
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
              fontFamily="Fraunces, Georgia, serif"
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
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="500"
              fontSize="20"
              letterSpacing="0.06em"
            >
              Santuario Costero
            </text>
          </svg>

          <p className="text-base md:text-lg leading-relaxed text-[#F7F1E5]/90 max-w-lg">
            Cada cangrejo tiene nombre, personalidad y su propia historia. Gánate su confianza, cárgalos, aliméntalos
            con su comida favorita y protégelos de hongos, sequías y aves, mientras tu colonia pasa del terrario de
            cristal al estuario abierto.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onContinue && (
              <button
                type="button"
                onClick={onContinue}
                className="px-7 py-3.5 min-h-[46px] rounded-lg bg-[#D95D39] hover:bg-[#E26C4A] active:scale-[0.98] text-[#FFFDF9] font-semibold text-base transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
              >
                Continuar santuario
              </button>
            )}
            <button
              type="button"
              onClick={onStart}
              className={`px-7 py-3.5 min-h-[46px] rounded-lg active:scale-[0.98] font-semibold text-base transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A] ${
                onContinue
                  ? 'bg-[#0F2D33]/85 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5]'
                  : 'bg-[#D95D39] hover:bg-[#E26C4A] text-[#FFFDF9]'
              }`}
            >
              {onContinue ? 'Nueva partida' : 'Iniciar santuario'}
            </button>

            <button
              type="button"
              onClick={onOpenLog}
              className="px-5 py-3.5 min-h-[46px] rounded-lg bg-[#0F2D33]/85 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5] font-medium text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
            >
              Bitácora {logCount > 0 ? `(${logCount})` : ''}
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="px-5 py-3.5 min-h-[46px] rounded-lg bg-[#0F2D33]/85 hover:bg-[#173E46] border border-[#E6D5B8]/25 text-[#F7F1E5] font-medium text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE68A]"
            >
              Guía ecológica
            </button>
          </div>
        </div>

        <div className="text-xs md:text-sm text-[#E6D5B8]/75 font-medium tracking-wide">
          Teclas 1–6 Herramientas · Arrastrar: cargar cangrejos · T Tienda · E Evolución · B Bitácora · F Velocidad · Espacio Pausa
        </div>
      </div>
    </div>
  );
}
