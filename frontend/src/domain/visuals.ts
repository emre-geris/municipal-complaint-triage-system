/**
 * Urgency and status color tables extracted verbatim from the prototype's
 * URG() / STATUS() definitions. Labels, icons and ordering live in
 * domain.json (see taxonomy.ts) — this module carries only the visual
 * values, mirrored here for dynamic/inline contexts (badges, rows,
 * Leaflet pins) that tokens.css cannot reach.
 */
import type { PrioritySlug, StatusSlug } from './taxonomy'

export interface UrgencyVisual {
  badgeBg: string
  badgeFg: string
  pin: string
  edge: string
  rowBg: string
  rowBorder: string
}

export const URGENCY_VISUALS: Record<PrioritySlug, UrgencyVisual> = {
  kritik: {
    badgeBg: '#B23A2E',
    badgeFg: '#fff',
    pin: '#B23A2E',
    edge: '#B23A2E',
    rowBg: '#FEF6F5',
    rowBorder: '#F1D3CE',
  },
  yuksek: {
    badgeBg: '#B26B18',
    badgeFg: '#fff',
    pin: '#C58A2A',
    edge: '#E3C39B',
    rowBg: '#fff',
    rowBorder: '#EAEFEA',
  },
  orta: {
    badgeBg: '#F3E7C6',
    badgeFg: '#7A5E12',
    pin: '#C7A63E',
    edge: '#EAEFEA',
    rowBg: '#fff',
    rowBorder: '#EAEFEA',
  },
  dusuk: {
    badgeBg: '#E7ECEA',
    badgeFg: '#566169',
    pin: '#7E8C93',
    edge: '#EAEFEA',
    rowBg: '#fff',
    rowBorder: '#EAEFEA',
  },
}

export interface StatusVisual {
  bg: string
  fg: string
  dot: string
}

/**
 * The prototype's STATUS() table styles only alindi/islemde/cozuldu.
 * "kapatildi" and "reddedildi" are derived from the design system
 * (kapatildi reuses the dusuk neutral badge palette, reddedildi the
 * kritik/alert red family) — pending user approval per CLAUDE.md.
 */
export const STATUS_VISUALS: Record<StatusSlug, StatusVisual> = {
  alindi: { bg: '#EEF1F0', fg: '#566169', dot: '#8A97A0' },
  islemde: { bg: '#E7EFF4', fg: '#3C5C7D', dot: '#4D7298' },
  cozuldu: { bg: '#E7F3DA', fg: '#4A6B2E', dot: '#6E9E45' },
  kapatildi: { bg: '#E7ECEA', fg: '#566169', dot: '#7E8C93' },
  reddedildi: { bg: '#FEF6F5', fg: '#B23A2E', dot: '#B23A2E' },
}

/** Rating stars — the prototype's `stars` table (filled/empty). */
export const STAR_VISUALS = { on: '#C58A2A', off: '#CBD5CF' } as const

/** Kritik map pin halo (prototype `pins` table). */
export const PIN_RING_COLOR = 'rgba(178,58,46,.28)'

/** Çözüm Süresi Dağılımı bar gradients by bucket (prototype `durBars`). */
export const DURATION_BAR_GRADIENTS = [
  'linear-gradient(180deg,#B3D89C,#8CBE7A)',
  'linear-gradient(180deg,#9DCE86,#6FB06A)',
  'linear-gradient(180deg,#9DC3C2,#77A6B6)',
  'linear-gradient(180deg,#9DC3C2,#77A6B6)',
  'linear-gradient(180deg,#A9B8C4,#77A6B6)',
] as const

/** Birim Performansı fill gradients by rank (prototype `unitPerf`). */
export const UNIT_RATE_GRADIENTS = [
  'linear-gradient(90deg,#B3D89C,#8CBE7A)',
  'linear-gradient(90deg,#9DCE86,#7CB86E)',
  'linear-gradient(90deg,#9DC3C2,#77A6B6)',
  'linear-gradient(90deg,#9DC3C2,#7BA0B4)',
  'linear-gradient(90deg,#A9B8C4,#77A6B6)',
] as const
