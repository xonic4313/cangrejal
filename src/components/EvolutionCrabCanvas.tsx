import { CRAB_AURAS } from '../game/crabTraits';
import { SPECIES_GUIDE } from '../game/speciesInfo';
import type { CrabAccessory, CrabAura, CrabSpecies, EvolutionBranch, EvolutionTier } from '../game/types';

interface EvolutionCrabCanvasProps {
  species: CrabSpecies;
  evolutionBranch: EvolutionBranch;
  evolutionTier: EvolutionTier;
  customGlaze?: string | null;
  customAccessory?: CrabAccessory;
  customAura?: CrabAura;
  isPreview?: boolean;
}

export function EvolutionCrabCanvas({
  species,
  evolutionBranch,
  evolutionTier,
  customGlaze = null,
  customAccessory = 'NONE',
  customAura = 'NONE',
  isPreview = false,
}: EvolutionCrabCanvasProps) {
  const guide = SPECIES_GUIDE[species];
  const shellMain = customGlaze ?? guide.accentHex;
  const isFiddler = species === 'FIDDLER';
  const isHermit = species === 'HERMIT';
  const isGhost = species === 'GHOST';
  const isCoconut = species === 'COCONUT';
  const auraInfo = CRAB_AURAS.find((a) => a.id === customAura);
  const auraHex = auraInfo?.hex ?? null;

  const branchGlow =
    evolutionTier > 0
      ? evolutionBranch === 'ARMORED'
        ? '#F59E0B'
        : evolutionBranch === 'AMPHIBIOUS'
        ? '#38BDF8'
        : '#4ADE80'
      : null;

  const ringColor = auraHex ?? branchGlow ?? shellMain;

  return (
    <svg
      viewBox="0 0 220 220"
      className="w-full h-full select-none"
      aria-label={`Ilustración evolutiva de ${guide.commonName}`}
    >
      <defs>
        <radialGradient id="crabHubGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={ringColor} stopOpacity={evolutionTier > 0 ? 0.28 : 0.14} />
          <stop offset="68%" stopColor={ringColor} stopOpacity="0.05" />
          <stop offset="100%" stopColor="#06161B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="carapaceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={shellMain} stopOpacity={isGhost ? 0.72 : 0.95} />
          <stop offset="100%" stopColor="#122E35" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Celestial medallion halo */}
      <circle cx="110" cy="112" r="96" fill="url(#crabHubGlow)" />
      <circle
        cx="110"
        cy="112"
        r="86"
        fill="none"
        stroke={ringColor}
        strokeOpacity={evolutionTier > 0 ? 0.42 : 0.2}
        strokeWidth={isPreview ? 1.4 : 1.8}
        strokeDasharray={isPreview ? '5 4' : undefined}
      />
      <circle
        cx="110"
        cy="112"
        r="74"
        fill="none"
        stroke="#E6D5B8"
        strokeOpacity="0.14"
        strokeWidth="1"
      />

      {/* Tier 2/3 Amphibious luminous water-ring aura & bubble crown */}
      {evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 2 && (
        <g opacity={evolutionTier >= 3 ? 0.96 : 0.85}>
          <ellipse
            cx="110"
            cy="118"
            rx="72"
            ry="50"
            fill="none"
            stroke="#22D3EE"
            strokeWidth={evolutionTier >= 3 ? 2.5 : 2}
            strokeDasharray="10 6"
          />
          <circle cx="48" cy="96" r="2.8" fill="#67E8F9" />
          <circle cx="172" cy="98" r="2.8" fill="#67E8F9" />
          <circle cx="62" cy="156" r="2.2" fill="#A5F3FC" />
          <circle cx="158" cy="156" r="2.2" fill="#A5F3FC" />
          {evolutionTier >= 3 && (
            <>
              <ellipse
                cx="110"
                cy="116"
                rx="82"
                ry="58"
                fill="none"
                stroke="#06B6D4"
                strokeWidth="1.4"
                strokeOpacity="0.65"
                strokeDasharray="4 7"
              />
              <circle cx="110" cy="52" r="4.2" fill="#67E8F9" fillOpacity="0.45" stroke="#CFFAFE" strokeWidth="1.2" />
              <circle cx="94" cy="57" r="2.5" fill="#A5F3FC" fillOpacity="0.7" />
              <circle cx="126" cy="57" r="2.5" fill="#A5F3FC" fillOpacity="0.7" />
            </>
          )}
        </g>
      )}

      {/* Tier 2/3 Agile constellation halo */}
      {evolutionBranch === 'AGILE' && evolutionTier >= 2 && (
        <g opacity={evolutionTier >= 3 ? 0.95 : 0.82}>
          <path
            d="M46 98 L68 74 M174 98 L152 74 M52 146 L72 162 M168 146 L148 162"
            stroke="#34D399"
            strokeWidth={evolutionTier >= 3 ? 2 : 1.5}
            strokeLinecap="round"
            strokeDasharray="3 4"
          />
          {evolutionTier >= 3 && (
            <path
              d="M36 120 L54 114 M184 120 L166 114 M110 42 L110 58"
              stroke="#6EE7B7"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </g>
      )}

      {/* Hermit spiral shell behind body */}
      {isHermit && (
        <g>
          <path
            d="M84 110 C78 68, 124 48, 144 76 C158 96, 142 126, 114 126 C96 126, 86 118, 84 110 Z"
            fill="#C79A6B"
            stroke="#F7F1E5"
            strokeOpacity="0.5"
            strokeWidth="2"
          />
          <path
            d="M110 74 C126 74, 134 90, 122 102 C112 112, 98 106, 102 92"
            fill="none"
            stroke="#6B4423"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Optional Shell Cloak accessory behind carapace */}
      {customAccessory === 'SHELL_CLOAK' && (
        <path
          d="M72 104 Q54 148 76 168 Q110 180 144 168 Q166 148 148 104 Z"
          fill="#F9A8D4"
          fillOpacity="0.48"
          stroke="#F472B6"
          strokeWidth="1.6"
        />
      )}

      {/* Jointed walking legs (left & right) */}
      <g
        fill="none"
        stroke={evolutionBranch === 'AGILE' && evolutionTier >= 1 ? '#4ADE80' : shellMain}
        strokeWidth={isCoconut ? 5.2 : 4.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.92"
      >
        {/* Left legs */}
        <path d="M74 114 L52 104 L38 118" />
        <path d="M72 124 L46 124 L34 142" />
        <path d="M75 134 L52 146 L44 164" />
        <path d="M84 142 L68 160 L64 176" />
        {/* Right legs */}
        <path d="M146 114 L168 104 L182 118" />
        <path d="M148 124 L174 124 L186 142" />
        <path d="M145 134 L168 146 L176 164" />
        <path d="M136 142 L152 160 L156 176" />
      </g>

      {/* Agile Tier 1/3 sensory leg chevrons */}
      {evolutionBranch === 'AGILE' && evolutionTier >= 1 && (
        <g stroke={evolutionTier >= 3 ? '#6EE7B7' : '#A7F3D0'} strokeWidth={evolutionTier >= 3 ? 2.2 : 1.8} strokeLinecap="round" fill="none">
          <path d="M46 106 L54 102" />
          <path d="M174 106 L166 102" />
          <path d="M42 126 L50 123" />
          <path d="M178 126 L170 123" />
          {evolutionTier >= 3 && (
            <>
              <path d="M47 148 L56 144" />
              <path d="M173 148 L164 144" />
            </>
          )}
        </g>
      )}

      {/* Amphibious Tier 1/3 iridescent gill plumes on flanks */}
      {evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 1 && (
        <g fill="#22D3EE" fillOpacity={evolutionTier >= 3 ? 0.75 : 0.55} stroke="#A5F3FC" strokeWidth="1.4">
          <path d="M70 112 C56 108, 52 118, 66 122 C54 122, 54 132, 68 132 Z" />
          <path d="M150 112 C164 108, 168 118, 154 122 C166 122, 166 132, 152 132 Z" />
          {evolutionTier >= 3 && (
            <>
              <path d="M68 134 C53 136, 52 146, 66 146 Z" fill="#06B6D4" />
              <path d="M152 134 C167 136, 168 146, 154 146 Z" fill="#06B6D4" />
            </>
          )}
        </g>
      )}

      {/* Left Cheliped (Claw) */}
      <g>
        <path
          d="M78 104 C64 90, 56 76, 62 64 C68 54, 80 58, 78 72 C84 64, 92 70, 84 86 Z"
          fill="url(#carapaceGrad)"
          stroke={evolutionBranch === 'AGILE' && evolutionTier >= 1 ? '#4ADE80' : '#F7F1E5'}
          strokeOpacity="0.72"
          strokeWidth="2"
        />
        {evolutionBranch === 'ARMORED' && evolutionTier >= 2 && (
          <path
            d="M59 76 L51 70 L61 65 M64 88 L56 84"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>

      {/* Right Cheliped (Asymmetric giant claw for Fiddler crabs) */}
      <g>
        {isFiddler ? (
          <path
            d="M140 104 C156 96, 174 78, 176 58 C178 40, 156 36, 142 52 C154 58, 152 72, 138 78 C148 78, 160 88, 146 98 Z"
            fill="url(#carapaceGrad)"
            stroke={evolutionBranch === 'AGILE' && evolutionTier >= 1 ? '#4ADE80' : '#FDE68A'}
            strokeWidth="2.2"
          />
        ) : (
          <path
            d="M142 104 C156 90, 164 76, 158 64 C152 54, 140 58, 142 72 C136 64, 128 70, 136 86 Z"
            fill="url(#carapaceGrad)"
            stroke={evolutionBranch === 'AGILE' && evolutionTier >= 1 ? '#4ADE80' : '#F7F1E5'}
            strokeOpacity="0.72"
            strokeWidth="2"
          />
        )}
        {evolutionBranch === 'ARMORED' && evolutionTier >= 2 && (
          <path
            d="M162 76 L170 70 L160 65 M156 88 L164 84"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>

      {/* Main Carapace */}
      <ellipse
        cx="110"
        cy="120"
        rx={isCoconut ? 44 : 40}
        ry={isCoconut ? 34 : 30}
        fill="url(#carapaceGrad)"
        stroke={evolutionBranch === 'ARMORED' && evolutionTier >= 1 ? '#FBBF24' : '#F7F1E5'}
        strokeOpacity={evolutionBranch === 'ARMORED' && evolutionTier >= 1 ? 0.92 : 0.65}
        strokeWidth={evolutionBranch === 'ARMORED' && evolutionTier >= 1 ? 3.2 : 2.2}
      />

      {/* Armored Tier 1/2/3 calcified dorsal plates, spikes & royal crest */}
      {evolutionBranch === 'ARMORED' && evolutionTier >= 1 && (
        <g>
          <path
            d="M84 114 Q110 100 136 114 Q128 134 110 138 Q92 134 84 114 Z"
            fill="#FDE68A"
            fillOpacity={evolutionTier >= 3 ? 0.34 : 0.22}
            stroke="#F59E0B"
            strokeWidth="1.8"
          />
          <path d="M95 110 L110 98 L125 110" fill="none" stroke="#FBBF24" strokeWidth="1.6" />
          {evolutionTier >= 3 && (
            <path
              d="M94 123 Q110 112 126 123 Q120 133 110 136 Q100 133 94 123 Z"
              fill="#FBBF24"
              fillOpacity="0.45"
              stroke="#FEF08A"
              strokeWidth="1.4"
            />
          )}
        </g>
      )}
      {evolutionBranch === 'ARMORED' && evolutionTier >= 2 && (
        <g fill="#FBBF24" stroke="#78350F" strokeWidth="1">
          <polygon points="69,112 60,104 71,103" />
          <polygon points="67,125 57,122 68,118" />
          <polygon points="151,112 160,104 149,103" />
          <polygon points="153,125 163,122 152,118" />
          <polygon points="110,89 105,79 115,79" />
          {evolutionTier >= 3 && (
            <>
              <polygon points="94,91 88,80 98,84" fill="#FDE68A" />
              <polygon points="126,91 132,80 122,84" fill="#FDE68A" />
            </>
          )}
        </g>
      )}

      {/* Amphibious Tier 1/2 dorsal hydro-crest */}
      {evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 1 && (
        <g fill="none" stroke="#67E8F9" strokeLinecap="round">
          <path d="M88 118 Q110 108 132 118" strokeWidth="2" strokeOpacity="0.75" />
          <path d="M94 128 Q110 120 126 128" strokeWidth="1.6" strokeOpacity="0.6" />
        </g>
      )}

      {/* Agile Tier 1/2/3 bioluminescent dorsal constellation markings */}
      {evolutionBranch === 'AGILE' && evolutionTier >= 1 && (
        <g>
          <path
            d="M88 124 L100 112 L110 120 L120 112 L132 124"
            fill="none"
            stroke="#6EE7B7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {evolutionTier >= 2 && (
            <>
              <circle cx="100" cy="112" r="3" fill="#A7F3D0" />
              <circle cx="110" cy="120" r="3.4" fill="#34D399" stroke="#ECFDF5" strokeWidth="1" />
              <circle cx="120" cy="112" r="3" fill="#A7F3D0" />
              <circle cx="92" cy="132" r="2.2" fill="#6EE7B7" />
              <circle cx="128" cy="132" r="2.2" fill="#6EE7B7" />
            </>
          )}
          {evolutionTier >= 3 && (
            <circle cx="110" cy="103" r="3.6" fill="#6EE7B7" stroke="#ECFDF5" strokeWidth="1.2" />
          )}
        </g>
      )}

      {/* Subtle dorsal highlight */}
      <ellipse cx="99" cy="108" rx="14" ry="6" fill="#FFFFFF" fillOpacity="0.14" transform="rotate(-12 99 108)" />

      {/* Eye stalks & expressive eyes */}
      <g>
        <line
          x1="96"
          y1="94"
          x2="92"
          y2="78"
          stroke={evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 2 ? '#FBBF24' : shellMain}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <line
          x1="124"
          y1="94"
          x2="128"
          y2="78"
          stroke={evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 2 ? '#FBBF24' : shellMain}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {evolutionBranch === 'AMPHIBIOUS' && evolutionTier >= 1 && (
          <>
            <circle cx="92" cy="78" r="8" fill="none" stroke="#38BDF8" strokeWidth="1.4" strokeOpacity="0.7" />
            <circle cx="128" cy="78" r="8" fill="none" stroke="#38BDF8" strokeWidth="1.4" strokeOpacity="0.7" />
          </>
        )}
        <circle cx="92" cy="78" r="5.2" fill="#10191C" stroke="#F7F1E5" strokeWidth="1.4" />
        <circle cx="128" cy="78" r="5.2" fill="#10191C" stroke="#F7F1E5" strokeWidth="1.4" />
        <circle cx="90.5" cy="76.5" r="1.8" fill="#FFFDF9" />
        <circle cx="126.5" cy="76.5" r="1.8" fill="#FFFDF9" />
      </g>

      {/* Pearl Crown / Accessory support if equipped */}
      {customAccessory === 'PEARL_CROWN' && (
        <g transform="translate(86, 62)">
          <path d="M6 26 L10 10 L18 18 L24 6 L30 18 L38 10 L42 26 Z" fill="#FBBF24" stroke="#78350F" strokeWidth="1.4" />
          <circle cx="24" cy="17" r="3.5" fill="#FDF2F8" />
        </g>
      )}
    </svg>
  );
}
