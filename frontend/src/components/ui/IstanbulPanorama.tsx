import type { CSSProperties } from 'react'

/**
 * Wide, atmospheric Istanbul Bosphorus panorama (1440x320) drawn in the same
 * vector language as {@link IstanbulSilhouette} but with *different*
 * landmarks — a Süleymaniye-style mosque cluster, the Maiden's Tower (Kız
 * Kulesi) on its islet, a ferry (vapur) and a moon — so it layers *behind*
 * the crisp foreground skyline in the editorial hero to give a deep,
 * duotone-tinted, awwwards-style backdrop. Purely decorative (aria-hidden);
 * gull/window twinkles reuse keyframes from styles/base.css. Kept in a narrow
 * teal range so a low-opacity parent layer reads as distance/haze, not a
 * competing element. Fully MCP-independent — no generated raster involved.
 */
export function IstanbulPanorama({ style }: { style?: CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax meet" style={style}>
      <defs>
        <radialGradient id="ip-moon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f1f8e6" />
          <stop offset="60%" stopColor="#dcefc0" />
          <stop offset="100%" stopColor="#cdebb6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* moon + soft halo */}
      <circle cx="1108" cy="60" r="78" fill="url(#ip-moon)" opacity="0.5" />
      <circle cx="1108" cy="60" r="30" fill="#eef6df" />
      <circle cx="1124" cy="52" r="26" fill="#2e5462" opacity="0.28" />

      {/* distant gulls, higher than the foreground flock */}
      <g fill="none" stroke="#8fb0b1" strokeLinecap="round">
        <path d="M360 40 q8 -9.5 16 -1.3 q8 -9.5 16 -1.3" strokeWidth="2.2" style={{ animation: 'gullFlyB 7s ease-in-out .3s infinite' }} />
        <path d="M720 30 q7 -8.5 14 -1.1 q7 -8.5 14 -1.1" strokeWidth="2" style={{ animation: 'gullFly 6.6s ease-in-out 1.4s infinite' }} />
        <path d="M900 48 q6.5 -8 13 -1 q6.5 -8 13 -1" strokeWidth="1.9" style={{ animation: 'gullFlyB 7.4s ease-in-out 2.1s infinite' }} />
      </g>

      {/* ---- Süleymaniye-style mosque cluster (distant, left) ---- */}
      <g fill="#587f8b">
        {/* four minarets */}
        <g>
          <rect x="152" y="118" width="7" height="132" />
          <polygon points="149,118 162,118 155.5,96" />
          <rect x="150" y="164" width="11" height="4" />
          <rect x="296" y="118" width="7" height="132" />
          <polygon points="293,118 306,118 299.5,96" />
          <rect x="294" y="164" width="11" height="4" />
          <rect x="196" y="140" width="6" height="110" />
          <polygon points="193,140 205,140 199,122" />
          <rect x="194.5" y="176" width="9" height="4" />
          <rect x="256" y="140" width="6" height="110" />
          <polygon points="253,140 265,140 259,122" />
          <rect x="254.5" y="176" width="9" height="4" />
        </g>
        {/* prayer hall + semi-domes + central dome */}
        <rect x="176" y="206" width="108" height="44" />
        <path d="M182 210 a34 40 0 0 1 68 0 z" opacity="0.85" transform="translate(-14 0)" />
        <path d="M182 210 a34 40 0 0 1 68 0 z" opacity="0.85" transform="translate(48 0)" />
        <path d="M175 208 a55 66 0 0 1 110 0 z" />
        {/* central-dome finial (alem) */}
        <rect x="229" y="128" width="2" height="16" />
        <circle cx="230" cy="126" r="3" />
      </g>

      {/* ---- Maiden's Tower (Kız Kulesi) on its islet ---- */}
      <g>
        <ellipse cx="612" cy="256" rx="52" ry="8" fill="#3f6672" />
        <g fill="#5d8591">
          <rect x="598" y="214" width="28" height="42" />
          <rect x="594" y="208" width="36" height="7" />
          <rect x="600" y="204" width="24" height="5" />
          <polygon points="612,182 628,205 596,205" />
          <rect x="611" y="168" width="2" height="15" />
          <circle cx="612" cy="167" r="2.4" />
        </g>
        <rect x="608" y="224" width="8" height="12" fill="#cfe9b4" style={{ animation: 'twinkleWin 4s ease-in-out 1.1s infinite' }} />
      </g>

      {/* ---- Vapur (ferry) crossing the strait ---- */}
      <g>
        <path d="M876 246 L1002 246 L990 264 L888 264 Z" fill="#456d79" />
        <rect x="902" y="228" width="66" height="18" fill="#4f7885" />
        <rect x="955" y="216" width="9" height="13" fill="#3f6672" />
        {/* cabin windows */}
        <g fill="#cfe9b4" opacity="0.9">
          <rect x="909" y="233" width="7" height="8" />
          <rect x="922" y="233" width="7" height="8" style={{ animation: 'twinkleWin 4s ease-in-out .6s infinite' }} />
          <rect x="935" y="233" width="7" height="8" />
          <rect x="948" y="233" width="7" height="8" style={{ animation: 'twinkleWin 4s ease-in-out 1.7s infinite' }} />
        </g>
        {/* drifting smoke */}
        <g fill="#7ca0aa" opacity="0.45">
          <circle cx="960" cy="210" r="5" />
          <circle cx="952" cy="201" r="6.5" />
          <circle cx="941" cy="191" r="8" />
        </g>
      </g>

      {/* ---- water shimmer ---- */}
      <g stroke="#79a2ac" strokeLinecap="round" fill="none">
        <path d="M120 268 h150 M320 268 h90 M470 268 h180 M700 268 h120 M880 268 h160 M1090 268 h150 M1290 268 h110" strokeWidth="2.4" opacity="0.34" />
        <path d="M60 284 h110 M220 284 h150 M420 284 h100 M560 284 h170 M780 284 h120 M940 284 h150 M1150 284 h130" strokeWidth="2.2" opacity="0.26" />
        <path d="M160 300 h180 M400 300 h120 M580 300 h150 M780 300 h130 M960 300 h170 M1190 300 h120" strokeWidth="2" opacity="0.2" />
      </g>
    </svg>
  )
}
