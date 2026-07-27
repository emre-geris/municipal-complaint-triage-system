import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { useStaffQueue } from '../../api/staff'
import type { StaffQueueItem } from '../../api/types'
import {
  ComplaintDensityMap,
  type DensityPoint,
} from '../../components/map/ComplaintDensityMap'
import {
  PRIORITY_SLUGS,
  categoryBySlug,
  priorityBySlug,
  type PrioritySlug,
} from '../../domain/taxonomy'
import { ANALYSIS_BADGES, CATEGORY_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import { fmtAgo } from '../../utils/dates'
import styles from './MapTab.module.css'

function SelectedBadge({ item }: { item: StaffQueueItem }) {
  if (item.priority_slug) {
    const visual = URGENCY_VISUALS[item.priority_slug]
    const priority = priorityBySlug[item.priority_slug]
    return (
      <span
        className={styles.cardBadge}
        style={{ background: visual.badgeBg, color: visual.badgeFg }}
      >
        <span aria-hidden="true">{priority.icon}</span>
        {priority.labelUpper}
      </span>
    )
  }
  const badge =
    item.analysis_status === 'failed' ? ANALYSIS_BADGES.failed : ANALYSIS_BADGES.pending
  return (
    <span className={styles.cardBadge} style={{ background: badge.bg, color: badge.fg }}>
      {badge.label}
    </span>
  )
}

/**
 * Harita: the overview density map full-screen — urgency filter chips,
 * live pin count, prototype zoom controls / ACİLİYET legend, and the
 * bottom-right complaint card with a "Triyajda aç" hand-off. ?ac=
 * deep-links a complaint (triage detail's "Haritada gör").
 */
export function MapTab() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const ac = searchParams.get('ac')

  const [fUrg, setFUrg] = useState<PrioritySlug | null>(null)
  const [mode, setMode] = useState<'pins' | 'heat'>('pins')
  const [selectedId, setSelectedId] = useState<number | null>(
    ac ? Number(ac) : null,
  )
  useEffect(() => {
    if (ac) setSelectedId(Number(ac))
  }, [ac])

  const { data: queue, isLoading, isError } = useStaffQueue()
  const items = queue?.items ?? []

  const points: DensityPoint[] = items
    .filter(
      (item) =>
        item.lat !== null &&
        item.lon !== null &&
        item.priority_slug !== null &&
        (fUrg === null || item.priority_slug === fUrg),
    )
    .map((item) => ({
      id: item.id,
      lat: item.lat as number,
      lon: item.lon as number,
      priority_slug: item.priority_slug!,
      label: `${priorityBySlug[item.priority_slug!].label}: ${item.text}`,
    }))

  const selected =
    selectedId !== null ? (items.find((item) => item.id === selectedId) ?? null) : null

  return (
    <div className={`tabpane ${styles.root}`}>
      <div className={styles.filterBar}>
        <div className={styles.modeToggle} role="group" aria-label="Harita görünümü">
          <button
            className={
              mode === 'pins' ? `${styles.modeBtn} ${styles.modeBtnActive}` : styles.modeBtn
            }
            onClick={() => setMode('pins')}
          >
            Pinler
          </button>
          <button
            className={
              mode === 'heat' ? `${styles.modeBtn} ${styles.modeBtnActive}` : styles.modeBtn
            }
            onClick={() => setMode('heat')}
          >
            Isı Haritası
          </button>
        </div>
        <div className={styles.chipRow}>
          {PRIORITY_SLUGS.map((slug) => (
            <button
              key={slug}
              className={
                fUrg === slug ? `${styles.chip} ${styles.chipActive}` : styles.chip
              }
              onClick={() => setFUrg(fUrg === slug ? null : slug)}
            >
              <span aria-hidden="true">{priorityBySlug[slug].icon}</span>
              {priorityBySlug[slug].label}
            </button>
          ))}
        </div>
        <span
          className={isError ? styles.countError : styles.countLabel}
          role={isError ? 'alert' : undefined}
        >
          {isLoading
            ? 'Yükleniyor…'
            : isError
              ? 'Şikayetler yüklenemedi; otomatik olarak yeniden denenir.'
              : `${points.length} şikayet görünüyor`}
        </span>
      </div>

      <div className={styles.mapArea}>
        <ComplaintDensityMap
          points={points}
          onSelect={setSelectedId}
          variant="full"
          loading={isLoading}
          heat={mode === 'heat'}
        />
        {mode === 'pins' && selected && (
          <div className={`pop ${styles.card}`}>
            <div className={styles.cardHead}>
              <SelectedBadge item={selected} />
              <button
                className={styles.cardClose}
                aria-label="Kapat"
                onClick={() => setSelectedId(null)}
              >
                ✕
              </button>
            </div>
            <div className={styles.cardText}>{selected.text}</div>
            <div className={styles.cardMeta}>
              {selected.category_slug ? (
                <span
                  style={{
                    color: CATEGORY_VISUALS[selected.category_slug].ink,
                    fontWeight: 600,
                  }}
                >
                  {categoryBySlug[selected.category_slug].label}
                </span>
              ) : (
                'AI analizi bekliyor'
              )}{' '}
              · {selected.address ?? 'Konum belirtilmedi'}
            </div>
            <div className={styles.cardRef}>
              {selected.reference} · {fmtAgo(selected.created_at)}
            </div>
            <button
              className={styles.cardAction}
              onClick={() => navigate(`/personel/triyaj?ac=${selected.id}`)}
            >
              Triyajda aç
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
