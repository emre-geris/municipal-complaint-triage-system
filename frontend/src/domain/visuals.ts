/**
 * Urgency and status color tables extracted verbatim from the prototype's
 * URG() / STATUS() definitions. Labels, icons and ordering live in
 * domain.json (see taxonomy.ts) — this module carries only the visual
 * values, mirrored here for dynamic/inline contexts (badges, rows,
 * Leaflet pins) that tokens.css cannot reach.
 */
import type { CategorySlug, PrioritySlug, StatusSlug } from './taxonomy'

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

export interface CategoryVisual {
  /** Vivid hue — dots, left-edge accents, chart bars, map swatches. */
  accent: string
  /** Soft tint — chip background. */
  bg: string
  /** Darkened hue — chip/label text (AA-legible on `bg` and on white). */
  ink: string
}

/**
 * Evocative per-category colors (user decision 2026-07-27): each category
 * carries one memorable hue used consistently everywhere (Su=blue,
 * Çevre=green, …). Hues are chosen to stay distinct from the priority
 * palette (red/amber/gold/gray) so a row's category and urgency never
 * read as the same signal. This is the sanctioned inline-color home for
 * dynamic category contexts (chips, rows, bars, pins).
 */
export const CATEGORY_VISUALS: Record<CategorySlug, CategoryVisual> = {
  guvenlik_ve_istismar: { accent: '#8257A8', bg: '#EFEAF6', ink: '#5E3D86' },
  yapi_ve_altyapi: { accent: '#C06B45', bg: '#F6E9E2', ink: '#9A4E2C' },
  su_ve_kanalizasyon: { accent: '#2E77B5', bg: '#E3EDF6', ink: '#235C8C' },
  cevre_ve_temizlik: { accent: '#3E9E5B', bg: '#E3F1E8', ink: '#2E7A45' },
  ulasim_ve_trafik: { accent: '#C79A3A', bg: '#F5EEDB', ink: '#8A6A1E' },
  zabita_ve_kamu_duzeni: { accent: '#4C5560', bg: '#E9EBEE', ink: '#3A424C' },
  veterinerlik: { accent: '#2E9C9C', bg: '#E1F0F0', ink: '#1F7A7A' },
  genel_diger: { accent: '#7C8A92', bg: '#EBEEEF', ink: '#55636B' },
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

/** Triage row selection (prototype `enrich()` selected branch). */
export const ROW_SELECTED = {
  bg: '#EEF4F0',
  border: '#9DC3C2',
  shadow: '0 4px 14px rgba(77,114,152,.14)',
} as const

export const ROW_SHADOW = '0 1px 2px rgba(38,49,59,.03)'

/** Derived: rows whose AI analysis hasn't produced a priority yet.
 * Neutral (dusuk) palette for pending, KPI-red tile palette for failed —
 * pending user approval per CLAUDE.md. */
export const ANALYSIS_BADGES = {
  pending: { bg: '#E7ECEA', fg: '#566169', label: 'ANALİZ' },
  failed: { bg: '#FBE3DF', fg: '#C0483B', label: 'HATA' },
} as const

export const UNCLASSIFIED_ROW = {
  rowBg: '#fff',
  rowBorder: '#EAEFEA',
  edge: '#EAEFEA',
} as const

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
