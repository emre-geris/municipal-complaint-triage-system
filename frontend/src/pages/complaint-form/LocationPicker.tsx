import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

import { useT } from '../../i18n/LocaleContext'
import styles from './LocationPicker.module.css'

export interface LatLon {
  lat: number
  lon: number
}

/** Istanbul city center — initial map view */
const ISTANBUL: [number, number] = [41.015, 28.98]

/** Prototype's picked-location pin (red map pin, white core) as a divIcon. */
const pinIcon = L.divIcon({
  html: '<svg width="30" height="30" viewBox="0 0 24 24" fill="#B23A2E" stroke="#fff" stroke-width="1.5"><path d="M12 22s8-6.5 8-12a8 8 0 1 0-16 0c0 5.5 8 12 8 12Z"></path><circle cx="12" cy="10" r="2.6" fill="#fff" stroke="none"></circle></svg>',
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
})

function MapController({
  value,
  pickMode,
  onPick,
}: {
  value: LatLon | null
  pickMode: boolean
  onPick: (position: LatLon) => void
}) {
  const map = useMap()

  // Pan/zoom are always live; pickMode only gates click-to-place
  useMapEvents({
    click: (event) => {
      if (pickMode) onPick({ lat: event.latlng.lat, lon: event.latlng.lng })
    },
  })

  useEffect(() => {
    if (value) map.panTo([value.lat, value.lon])
  }, [map, value])

  return null
}

export function LocationPicker({
  value,
  pickMode,
  onPick,
}: {
  value: LatLon | null
  pickMode: boolean
  onPick: (position: LatLon) => void
}) {
  const t = useT()
  const mapRef = useRef<L.Map | null>(null)
  return (
    <>
      <MapContainer
        ref={mapRef}
        center={value ? [value.lat, value.lon] : ISTANBUL}
        zoom={12}
        zoomControl={false}
        attributionControl={false}
        style={{
          position: 'absolute',
          inset: 0,
          cursor: pickMode ? 'crosshair' : undefined,
        }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapController value={value} pickMode={pickMode} onPick={onPick} />
        {value && <Marker position={[value.lat, value.lon]} icon={pinIcon} />}
      </MapContainer>
      <div className={styles.zoom}>
        <button
          type="button"
          className={`${styles.zoomBtn} ${styles.zoomBtnFirst}`}
          aria-label={t('map.zoomIn')}
          onClick={() => mapRef.current?.zoomIn()}
        >
          +
        </button>
        <button
          type="button"
          className={styles.zoomBtn}
          aria-label={t('map.zoomOut')}
          onClick={() => mapRef.current?.zoomOut()}
        >
          −
        </button>
      </div>
    </>
  )
}
