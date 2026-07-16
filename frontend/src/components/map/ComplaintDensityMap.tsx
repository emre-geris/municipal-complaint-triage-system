import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

import {
  PRIORITY_SLUGS,
  priorityBySlug,
  type PrioritySlug,
} from '../../domain/taxonomy'
import { PIN_RING_COLOR, URGENCY_VISUALS } from '../../domain/visuals'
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

/** Teardrop divIcon (rotated rounded square) — prototype pin, verbatim. */
const iconCache = new Map<PrioritySlug, L.DivIcon>()

function teardropIcon(priority: PrioritySlug): L.DivIcon {
  const cached = iconCache.get(priority)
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
      `<span style="transform:rotate(-45deg);color:#fff;font:800 11px 'Hanken Grotesk',sans-serif" aria-hidden="true">${glyph}</span>` +
      `${ring}</span>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  })
  iconCache.set(priority, icon)
  return icon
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
 * prototype's teardrop urgency pins and legend. Fills its positioned
 * parent; the overview card embeds it small, the M6 Harita tab reuses
 * it full-screen. Scroll zoom stays off so the dashboard page scrolls
 * freely over the card.
 */
export function ComplaintDensityMap({
  points,
  onSelect,
}: {
  points: DensityPoint[]
  onSelect?: (complaintId: number) => void
}) {
  return (
    <div className={styles.wrap}>
      <MapContainer
        center={ISTANBUL}
        zoom={11}
        zoomControl={false}
        attributionControl={false}
        scrollWheelZoom={false}
        style={{ position: 'absolute', inset: 0 }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitOnce points={points} />
        {points.map((point) => (
          <Marker
            key={point.id}
            position={[point.lat, point.lon]}
            icon={teardropIcon(point.priority_slug)}
            alt={point.label}
            title={point.label}
            zIndexOffset={PIN_Z[point.priority_slug] * 100}
            eventHandlers={onSelect ? { click: () => onSelect(point.id) } : undefined}
          />
        ))}
      </MapContainer>
      {points.length === 0 && (
        <div className={styles.empty}>Haritada gösterilecek konumlu şikayet yok</div>
      )}
      <div className={styles.legend} aria-hidden="true">
        {PRIORITY_SLUGS.map((slug) => (
          <span key={slug} className={styles.legendItem}>
            <span
              className={styles.legendSwatch}
              style={{ background: URGENCY_VISUALS[slug].pin }}
            />
            {priorityBySlug[slug].label}
          </span>
        ))}
      </div>
    </div>
  )
}
