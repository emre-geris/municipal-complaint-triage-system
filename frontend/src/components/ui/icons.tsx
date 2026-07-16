/**
 * Inline stroke icons. Paths lifted verbatim from the prototype where they
 * exist (leaf brand mark, chat bubble, bell, logout, hamburger, chevrons,
 * search, sun); the remaining ones follow the same feather-style stroke
 * language for screens the prototype does not cover.
 */
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function base(size: number | undefined, props: IconProps) {
  const { size: _omit, ...rest } = props
  return {
    width: size ?? 18,
    height: size ?? 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...rest,
  }
}

/** Brand leaf (sidebar logo tile) */
export function IconLeaf({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6" />
    </svg>
  )
}

/** Chat bubble — "Şikayet Bildir" */
export function IconChat({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

/** List — "Şikayetlerim" */
export function IconList({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  )
}

/** Search — "Şikayet Sorgula" */
export function IconSearch({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

/** Dashboard squares — staff "Genel Bakış" */
export function IconDashboard({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  )
}

/** Flag — staff "Triyaj" */
export function IconFlag({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1Z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  )
}

/** Clock — KPI "Ort. Çözüm Süresi" */
export function IconClock({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

/** Trending up — KPI "Bu Ay Çözülen" */
export function IconTrendUp({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M22 7 13.5 15.5 8.5 10.5 2 17" />
      <path d="M16 7h6v6" />
    </svg>
  )
}

/** Plus — staff FAB "Yeni kayıt" */
export function IconPlus({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2.4}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

/** Chevron down — compact selectors */
export function IconChevronDown({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2.4}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/** Map pin — staff "Harita" nav (prototype path, verbatim) */
export function IconMapPin({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

/** Expand arrows — overview map "Tam ekran" button (prototype, verbatim) */
export function IconExpand({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2.2}>
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  )
}

/** Bar chart — staff "Raporlar" nav (prototype path, verbatim) */
export function IconBarChart({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="18" y1="20" x2="18" y2="10" />
    </svg>
  )
}

export function IconBell({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  )
}

export function IconLogout({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

export function IconMenu({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  )
}

export function IconChevronLeft({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2.2}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

export function IconEye({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function IconLock({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

/* ---- weather (topbar chip) ---- */

export function IconSun({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export function IconPartlyCloudy({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M12 2v2M4.9 4.9l1.4 1.4M2 12h2M20 12h2M19.1 4.9l-1.4 1.4" />
      <path d="M15.947 12.65a4 4 0 0 0-5.925-4.128" />
      <path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" />
    </svg>
  )
}

export function IconCloud({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </svg>
  )
}

export function IconFog({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M17.5 12H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="M6 16h12M8 20h8" />
    </svg>
  )
}

export function IconRain({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M17.5 15H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="M8 19v2M12 18v3M16 19v2" />
    </svg>
  )
}

export function IconSnow({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M17.5 15H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="M8 19h.01M12 21h.01M16 19h.01" />
    </svg>
  )
}

export function IconStorm({ size, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} strokeWidth={2}>
      <path d="M17.5 14H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="m13 14-3 5h4l-3 5" />
    </svg>
  )
}
