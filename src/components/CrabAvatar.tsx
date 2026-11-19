import { CRAB_AURAS } from '../game/crabTraits';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { CrabAccessory, CrabAura, CrabSpecies, EvolutionBranch, EvolutionTier } from '../game/types';

interface CrabAvatarProps {
  species: CrabSpecies;
  evolutionBranch?: EvolutionBranch;
  evolutionTier?: EvolutionTier;
  customGlaze?: string | null;
  customAccessory?: CrabAccessory;
  customAura?: CrabAura;
  happy?: boolean;
  sizeClass?: string;
}

export function CrabAvatar({
  species,
  evolutionBranch = 'NONE',
  evolutionTier = 0,
  customGlaze = null,
  customAccessory = 'NONE',
  customAura = 'NONE',
  happy = false,
  sizeClass = 'w-12 h-12 sm:w-16 sm:h-16',
}: CrabAvatarProps) {
  const accent = SPECIES_GUIDE[species].accentHex;
  const isFiddler = species === 'FIDDLER';
  const isHermit = species === 'HERMIT';
  const auraHex = CRAB_AURAS.find((a) => a.id === customAura)?.hex ?? null;
  const evoRing =
    evolutionTier > 0
      ? evolutionBranch === 'ARMORED'
        ? '#F59E0B'
        : evolutionBranch === 'AMPHIBIOUS'
        ? '#38BDF8'
        : '#4ADE80'
      : null;

  return (
    <div
      className={`relative flex items-center justify-center ${sizeClass} rounded-full bg-[#091A1E] border shrink-0`}
      style={{
        borderColor: auraHex ?? evoRing ?? customGlaze ?? `${accent}66`,
        boxShadow: auraHex
          ? `0 0 14px ${auraHex}44`
          : happy
          ? `0 0 10px ${accent}2E`
          : undefined,
      }}
    >
      <svg viewBox="0 0 48 48" className="w-[78%] h-[78%]" aria-hidden="true">
        {auraHex && (
          <>
            <circle cx="24" cy="26" r="19" fill={auraHex} fillOpacity="0.14" />
            <circle cx="10" cy="14" r="1.3" fill={auraHex} />
            <circle cx="38" cy="36" r="1.2" fill={auraHex} />
          </>
        )}
        {customAccessory === 'SHELL_CLOAK' && (
          <path
            d="M15 24 Q9 34 14 40 Q24 43 34 40 Q39 34 33 24 Z"
            fill="#F9A8D4"
            fillOpacity="0.72"
            stroke="#BE185D"
            strokeWidth="1.2"
          />
        )}
        {isHermit && (
          <path
            d="M17 16 C20 8, 30 9, 31 18 C32 24, 24 26, 19 22 Z"
            fill={customGlaze ?? '#C28A5B'}
            fillOpacity="0.45"
            stroke="#E6D5B8"
            strokeWidth="1.8"
          />
        )}
        <ellipse
          cx="24"
          cy="28"
          rx="11"
          ry="7.5"
          fill={customGlaze ?? accent}
          fillOpacity={customGlaze ? 0.48 : 0.3}
          stroke={customGlaze ?? accent}
          strokeWidth="2.2"
        />
        {/* Left claw */}
        <path
          d="M13 24 C8 19, 9 13, 14 15 C16 16, 15 21, 13 24 Z"
          fill={customGlaze ?? accent}
          fillOpacity="0.4"
          stroke={customGlaze ?? accent}
          strokeWidth="2"
        />
        {/* Right claw (larger for fiddler) */}
        <path
          d={
            isFiddler
              ? 'M34 25 C41 14, 46 19, 41 27 C38 30, 35 28, 34 25 Z'
              : 'M35 24 C40 19, 39 13, 34 15 C32 16, 33 21, 35 24 Z'
          }
          fill={customGlaze ?? accent}
          fillOpacity="0.55"
          stroke={customGlaze ?? accent}
          strokeWidth="2"
        />
        {/* Legs */}
        <path
          d="M14 31 L8 36 M16 33 L11 39 M34 31 L40 36 M32 33 L37 39"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Eye stalks */}
        <line x1="20" y1="21" x2="19" y2="16" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <line x1="28" y1="21" x2="29" y2="16" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="19" cy="15.5" r="2.1" fill="#1C1917" stroke="#F7F1E5" strokeWidth="0.6" />
        <circle cx="29" cy="15.5" r="2.1" fill="#1C1917" stroke="#F7F1E5" strokeWidth="0.6" />
        <circle cx="18.3" cy="14.8" r="0.75" fill="#FFFDF9" />
        <circle cx="28.3" cy="14.8" r="0.75" fill="#FFFDF9" />

        {/* Clothes & Accessories */}
        {customAccessory === 'PEARL_CROWN' && (
          <g>
            <path d="M18 19 L19 11 L22 15 L24 9 L26 15 L29 11 L30 19 Z" fill="#FBBF24" stroke="#78350F" strokeWidth="1" />
            <circle cx="24" cy="13.5" r="2.1" fill="#FDF2F8" />
          </g>
        )}
        {customAccessory === 'SEA_FLOWER' && (
          <g transform="translate(17, 21)">
            <circle cx="0" cy="-3.2" r="2" fill="#F9A8D4" />
            <circle cx="3" cy="-1" r="2" fill="#F9A8D4" />
            <circle cx="1.8" cy="2.4" r="2" fill="#F9A8D4" />
            <circle cx="-1.8" cy="2.4" r="2" fill="#F9A8D4" />
            <circle cx="-3" cy="-1" r="2" fill="#F9A8D4" />
            <circle cx="0" cy="0" r="1.6" fill="#FDE68A" />
          </g>
        )}
        {customAccessory === 'MINI_LANTERN' && (
          <g>
            <path d="M26 21 Q34 8 38 13" fill="none" stroke="#E6D5B8" strokeWidth="1.4" />
            <circle cx="38" cy="14" r="4.5" fill="#67E8F9" fillOpacity="0.35" />
            <circle cx="38" cy="14" r="2.2" fill="#A5F3FC" />
          </g>
        )}
        {customAccessory === 'MYSTIC_HORNS' && (
          <g>
            <path d="M19 21 Q13 11 10 9 Q15 15 17 21 Z" fill="#C4B5FD" stroke="#EDE9FE" strokeWidth="1" />
            <path d="M29 21 Q35 11 38 9 Q33 15 31 21 Z" fill="#C4B5FD" stroke="#EDE9FE" strokeWidth="1" />
          </g>
        )}
        {customAccessory === 'STAR_CAPE' && (
          <polygon
            points="24,22 25.4,25.6 29.2,25.8 26.2,28.1 27.2,31.8 24,29.6 20.8,31.8 21.8,28.1 18.8,25.8 22.6,25.6"
            fill="#FDBA74"
            stroke="#9A3412"
            strokeWidth="0.9"
          />
        )}
        {customAccessory === 'KELP_SCARF' && (
          <g>
            <path d="M15 33 Q24 37.5 33 33" fill="none" stroke="#10B981" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M29 34 Q35 37 33.5 42 L30 40 Z" fill="#6EE7B7" />
          </g>
        )}
        {customAccessory === 'PIRATE_BANDANA' && (
          <g>
            <path d="M15.5 22 Q24 14 32.5 22 Q24 24 15.5 22 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.9" />
            <circle cx="15" cy="22" r="1.8" fill="#FCA5A5" />
            <path d="M14 22 L9.5 19.5 M14 22.5 L10 25" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
        {customAccessory === 'CAPTAIN_HAT' && (
          <g>
            <ellipse cx="24" cy="20" rx="9" ry="3.2" fill="#1E3A8A" stroke="#0F172A" strokeWidth="0.9" />
            <rect x="17" y="13" width="14" height="6.8" rx="2.5" fill="#1D4ED8" stroke="#0F172A" strokeWidth="0.9" />
            <rect x="17.5" y="18" width="13" height="1.6" fill="#FBBF24" />
            <circle cx="24" cy="15.8" r="1.5" fill="#FBBF24" />
          </g>
        )}
        {customAccessory === 'SHELL_CLOAK' && <circle cx="24" cy="24" r="2" fill="#FDE68A" stroke="#BE185D" strokeWidth="0.8" />}
      </svg>
    </div>
  );
}
