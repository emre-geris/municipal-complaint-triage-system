import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet.heat'

import {
  PRIORITY_SLUGS,
  priorityBySlug,
  priorityLabel,
  type PrioritySlug,
} from '../../domain/taxonomy'
import { PIN_RING_COLOR, URGENCY_VISUALS } from '../../domain/visuals'
import { useLocale, useT } from '../../i18n/LocaleContext'
import styles from './ComplaintDensityMap.module.css'

export interface DensityPoint {
  id: number
  lat: number
  lon: number
  priority_slug: PrioritySlug
  /** Accessible pin label, e.g. "Kritik: Ana boru patladı…" */
  label: string
}

/** Istanbul city center — fallback view while no complaint has coordinates */
const ISTANBUL: [number, number] = [41.015, 28.98]

/** Prototype pin scale: kritik pins dominate, low priorities recede. */
const PIN_SIZE: Record<PrioritySlug, number> = {
  kritik: 40,
  yuksek: 34,
  orta: 28,
  dusuk: 28,
}
const PIN_Z: Record<PrioritySlug, number> = { kritik: 5, yuksek: 4, orta: 2, dusuk: 2 }

/** Pin glyph size: 11px on the overview mini-map, 12px on the Harita tab. */
const GLYPH_PX = { mini: 11, full: 12 } as const

type Variant = keyof typeof GLYPH_PX

/** Teardrop divIcon (rotated rounded square) — prototype pin, verbatim. */
const iconCache = new Map<string, L.DivIcon>()

function teardropIcon(priority: PrioritySlug, variant: Variant): L.DivIcon {
  const key = `${variant}:${priority}`
  const cached = iconCache.get(key)
  if (cached) return cached
  const size = PIN_SIZE[priority]
  const visual = URGENCY_VISUALS[priority]
  const glyph = priorityBySlug[priority].icon
  const ring =
    priority === 'kritik'
      ? `<span style="position:absolute;inset:-7px;border-radius:50% 50% 50% 2px;border:3px solid ${PIN_RING_COLOR}"></span>`
      : ''
  const icon = L.divIcon({
    html:
      `<span style="position:relative;display:grid;place-items:center;width:${size}px;height:${size}px;` +
      `border-radius:50% 50% 50% 2px;background:${visual.pin};border:2.5px solid #fff;` +
      `box-shadow:0 4px 10px rgba(38,49,59,.32);transform:rotate(45deg)">` +
      `<span style="transform:rotate(-45deg);color:#fff;font:800 ${GLYPH_PX[variant]}px 'Hanken Grotesk',sans-serif" aria-hidden="true">${glyph}</span>` +
      `${ring}</span>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  })
  iconCache.set(key, icon)
  return icon
}

/* Density gradient: sparse = muted gray, dense = deep red. Keep in sync with
   the `.heatBar` legend gradient in ComplaintDensityMap.module.css. */
const HEAT_GRADIENT: Record<number, string> = {
  0.0: 'rgba(122,140,150,0.45)',
  0.4: '#77A6B6',
  0.65: '#C79A3A',
  0.85: '#C06B45',
  1.0: '#B23A2E',
}

/** Complaint-density heat layer (leaflet.heat) — one unit of heat per report. */
function HeatLayer({ points }: { points: DensityPoint[] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    const heat = L.heatLayer(
      points.map((p) => [p.lat, p.lon, 1] as [number, number, number]),
      // max:2 → a lone report reads warm (amber), overlapping reports climb to
      // red, so the layer shows genuine concentration on sparse demo data.
      { radius: 48, blur: 30, max: 2, maxZoom: 15, minOpacity: 0.35, gradient: HEAT_GRADIENT },
    ).addTo(map)
    return () => {
      map.removeLayer(heat)
    }
  }, [map, points])
  return null
}

/** Frame all pins once when data first arrives; later polls keep the view. */
function FitOnce({ points }: { points: DensityPoint[] }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || points.length === 0) return
    done.current = true
    map.fitBounds(
      L.latLngBounds(points.map((p) => [p.lat, p.lon] as [number, number])),
      { padding: [48, 48], maxZoom: 13 },
    )
  }, [map, points])
  return null
}

/**
 * Real-coordinate complaint density map (Leaflet + OSM) with the
 * prototype's teardrop urgency pins. Fills its positioned parent.
 * The "mini" variant (overview card) keeps scroll zoom off with a
 * compact legend pill; the "full" variant (Harita tab) adds the
 * prototype's zoom controls and detailed ACİLİYET legend.
 */
export function ComplaintDensityMap({
  points,
  onSelect,
  variant = 'mini',
  loading = false,
  heat = false,
}: {
  points: DensityPoint[]
  onSelect?: (complaintId: number) => void
  variant?: Variant
  /** Data still on its way — keeps the "no pins" copy from flashing. */
  loading?: boolean
  /** Render the density heat layer instead of the teardrop pins. */
  heat?: boolean
}) {
  const t = useT()
  const { locale } = useLocale()
  const mapRef = useRef<L.Map | null>(null)
  const full = variant === 'full'
  return (
    <div className={styles.wrap}>
      <MapContainer
        ref={mapRef}
        center={ISTANBUL}
        zoom={11}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={full}
        style={{ position: 'absolute', inset: 0 }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitOnce points={points} />
        {heat
          ? <HeatLayer points={points} />
          : points.map((point) => (
              <Marker
                key={point.id}
                position={[point.lat, point.lon]}
                icon={teardropIcon(point.priority_slug, variant)}
                alt={point.label}
                title={point.label}
                zIndexOffset={PIN_Z[point.priority_slug] * 100}
                eventHandlers={onSelect ? { click: () => onSelect(point.id) } : undefined}
              />
            ))}
      </MapContainer>
      {points.length === 0 && (
        <div className={styles.empty} role={loading ? 'status' : undefined}>
          {loading ? t('map.mapLoading') : t('map.noPins')}
        </div>
      )}
      {full && (
        <div className={styles.zoom}>
          <button
            className={`${styles.zoomBtn} ${styles.zoomBtnFirst}`}
            aria-label={t('map.zoomIn')}
            onClick={() => mapRef.current?.zoomIn()}
          >
            +
          </button>
          <button
            className={styles.zoomBtn}
            aria-label={t('map.zoomOut')}
            onClick={() => mapRef.current?.zoomOut()}
          >
            −
          </button>
        </div>
      )}
      {full && heat ? (
        <div className={styles.legendFull} aria-hidden="true">
          <div className={styles.legendFullTitle}>{t('map.densityLegend')}</div>
          <div className={styles.heatScaleBar} />
          <div className={styles.heatScaleLabels}>
            <span>{t('map.heatLow')}</span>
            <span>{t('map.heatHigh')}</span>
          </div>
        </div>
      ) : full ? (
        <div className={styles.legendFull} aria-hidden="true">
          <div className={styles.legendFullTitle}>{t('map.urgencyLegend')}</div>
          {PRIORITY_SLUGS.map((slug) => (
            <div key={slug} className={styles.legendFullRow}>
              <span
                className={styles.legendFullSwatch}
                style={{ background: URGENCY_VISUALS[slug].pin }}
              />
              {priorityLabel(slug, locale)}
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.legend} aria-hidden="true">
          {PRIORITY_SLUGS.map((slug) => (
            <span key={slug} className={styles.legendItem}>
              <span
                className={styles.legendSwatch}
                style={{ background: URGENCY_VISUALS[slug].pin }}
              />
              {priorityLabel(slug, locale)}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
