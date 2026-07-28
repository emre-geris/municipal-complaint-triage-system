import styles from './EditorialHero.module.css'

const ACCENT = '#cdebb6'

/** A rectangular grid of small accent dots (awwwards editorial texture). */
function DotGrid({
  x,
  y,
  cols,
  rows,
  gap,
  r = 2.2,
  opacity = 0.4,
}: {
  x: number
  y: number
  cols: number
  rows: number
  gap: number
  r?: number
  opacity?: number
}) {
  const dots = []
  for (let c = 0; c < cols; c++) {
    for (let rw = 0; rw < rows; rw++) {
      dots.push(<circle key={`${c}-${rw}`} cx={x + c * gap} cy={y + rw * gap} r={r} />)
    }
  }
  return (
    <g fill={ACCENT} opacity={opacity}>
      {dots}
    </g>
  )
}

/**
 * Reports cover art — a diagonal editorial composition: two skewed colour
 * blocks sweeping from the top-right, concentric rings anchored bottom-left,
 * crossing hairlines and a dot-grid cluster. Deliberately distinct from the
 * command backdrop so no two surfaces repeat the same motif.
 */
export function ReportBackdrop() {
  return (
    <>
      <span
        className={styles.glowBlob}
        style={{
          width: 320,
          height: 320,
          left: -60,
          top: -130,
          background: `radial-gradient(circle, rgba(205,235,182,0.22), transparent 66%)`,
        }}
      />
      <svg
        className={styles.backdropSvg}
        viewBox="0 0 1200 300"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="rb-block" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={ACCENT} stopOpacity="0.9" />
            <stop offset="1" stopColor="#5b8793" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        {/* diagonal colour blocks from the top-right */}
        <polygon points="770,-20 1240,-20 1240,320 1000,320" fill="url(#rb-block)" opacity="0.16" />
        <polygon points="905,-20 985,-20 1190,320 1110,320" fill={ACCENT} opacity="0.08" />
        {/* concentric rings anchored bottom-left */}
        <g fill="none" stroke={ACCENT}>
          <circle cx="90" cy="312" r="168" strokeOpacity="0.2" strokeWidth="1.5" />
          <circle cx="90" cy="312" r="120" strokeOpacity="0.13" strokeWidth="1.5" />
          <circle cx="90" cy="312" r="74" strokeOpacity="0.09" strokeWidth="1.5" />
        </g>
        {/* crossing hairlines */}
        <g stroke={ACCENT} strokeOpacity="0.24" strokeWidth="1.4">
          <line x1="540" y1="-20" x2="742" y2="320" />
          <line x1="602" y1="-20" x2="804" y2="320" />
        </g>
        <DotGrid x={726} y={40} cols={5} rows={3} gap={17} opacity={0.42} />
      </svg>
    </>
  )
}

/**
 * Genel Bakış cover art — a radial "command / live-ops" composition:
 * concentric radar rings and a static sweep wedge on the right (sitting
 * behind the CANLI indicator), a centre crosshair, a left-side dot grid and
 * scan lines. A different visual language from the Reports backdrop.
 */
export function CommandBackdrop() {
  return (
    <>
      <span
        className={styles.glowBlob}
        style={{
          width: 380,
          height: 380,
          right: '11%',
          top: '50%',
          marginTop: -190,
          background: `radial-gradient(circle, rgba(205,235,182,0.26), transparent 62%)`,
        }}
      />
      <svg
        className={styles.backdropSvg}
        viewBox="0 0 1200 300"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="cb-sweep" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0" stopColor={ACCENT} stopOpacity="0" />
            <stop offset="1" stopColor={ACCENT} stopOpacity="0.28" />
          </linearGradient>
        </defs>
        {/* static radar sweep wedge */}
        <path d="M980 150 L980 -70 A220 220 0 0 1 1170 46 Z" fill="url(#cb-sweep)" opacity="0.5" />
        {/* concentric radar rings */}
        <g fill="none" stroke={ACCENT}>
          <circle cx="980" cy="150" r="58" strokeOpacity="0.3" strokeWidth="1.4" />
          <circle cx="980" cy="150" r="110" strokeOpacity="0.2" strokeWidth="1.4" />
          <circle cx="980" cy="150" r="166" strokeOpacity="0.13" strokeWidth="1.4" />
          <circle cx="980" cy="150" r="228" strokeOpacity="0.08" strokeWidth="1.4" />
        </g>
        {/* centre crosshair */}
        <g stroke={ACCENT} strokeOpacity="0.22" strokeWidth="1.2">
          <line x1="760" y1="150" x2="1200" y2="150" />
          <line x1="980" y1="-30" x2="980" y2="300" />
        </g>
        {/* left-side dot grid + scan lines */}
        <DotGrid x={70} y={70} cols={6} rows={6} gap={26} opacity={0.34} />
        <g stroke={ACCENT} strokeOpacity="0.12" strokeWidth="1">
          <line x1="0" y1="96" x2="690" y2="96" />
          <line x1="0" y1="212" x2="630" y2="212" />
        </g>
      </svg>
    </>
  )
}
