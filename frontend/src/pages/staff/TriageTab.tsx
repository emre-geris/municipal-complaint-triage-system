import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

import { apiErrorMessage } from '../../api/client'
import { useStaffQueue } from '../../api/staff'
import type { StaffQueueItem } from '../../api/types'
import { CategoryTag } from '../../components/ui/badges'
import { IconList } from '../../components/ui/icons'
import {
  CATEGORY_SLUGS,
  PRIORITY_SLUGS,
  STATUS_SLUGS,
  categoryBySlug,
  priorityBySlug,
  statusBySlug,
  type CategorySlug,
  type PrioritySlug,
  type StatusSlug,
} from '../../domain/taxonomy'
import {
  ANALYSIS_BADGES,
  CATEGORY_VISUALS,
  ROW_SELECTED,
  ROW_SHADOW,
  STATUS_VISUALS,
  UNCLASSIFIED_ROW,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import { fmtAgo } from '../../utils/dates'
import { TriageDetail } from './TriageDetail'
import styles from './TriageTab.module.css'

function UrgencyBadge({ item }: { item: StaffQueueItem }) {
  if (item.priority_slug) {
    const visual = URGENCY_VISUALS[item.priority_slug]
    const priority = priorityBySlug[item.priority_slug]
    return (
      <span
        className={styles.urgBadge}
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
    <span className={styles.urgBadge} style={{ background: badge.bg, color: badge.fg }}>
      {badge.label}
    </span>
  )
}

function QueueRow({
  item,
  selected,
  onSelect,
}: {
  item: StaffQueueItem
  selected: boolean
  onSelect: () => void
}) {
  const visual = item.priority_slug
    ? URGENCY_VISUALS[item.priority_slug]
    : UNCLASSIFIED_ROW
  const status = STATUS_VISUALS[item.status]
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
      className={styles.row}
      style={{
        background: selected ? ROW_SELECTED.bg : visual.rowBg,
        borderColor: selected ? ROW_SELECTED.border : visual.rowBorder,
        borderLeftColor: visual.edge,
        boxShadow: selected ? ROW_SELECTED.shadow : ROW_SHADOW,
      }}
    >
      <UrgencyBadge item={item} />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{item.text}</span>
        <span className={styles.rowMeta}>
          <span className={styles.rowRef}>{item.reference}</span>
          <span aria-hidden="true">·</span>
          <span className={styles.rowLoc}>{item.address ?? 'Konum belirtilmedi'}</span>
          {item.report_count > 1 && (
            <span className={styles.tagReports}>+{item.report_count} bildirim</span>
          )}
          {item.duplicate_suggested && (
            <span className={styles.tagSuggested}>mükerrer önerisi</span>
          )}
          {item.moderation_flagged && (
            <span className={styles.tagModeration}>moderasyon</span>
          )}
          {item.ai_needs_review && (
            <span className={styles.tagReview}>incele</span>
          )}
          {item.secondary_categories.length > 0 && (
            <span className={styles.tagSecondary}>
              +{item.secondary_categories.length} ilgili kategori
            </span>
          )}
        </span>
      </span>
      {item.category_slug ? (
        <span className={styles.rowCat}>
          <CategoryTag category={item.category_slug} variant="plain" />
        </span>
      ) : (
        <span className={styles.rowCatPending}>
          {item.analysis_status === 'failed' ? 'Analiz başarısız' : 'AI analizi bekliyor'}
        </span>
      )}
      <span
        className={styles.statusPill}
        style={{ background: status.bg, color: status.fg }}
      >
        <span
          className={styles.statusDot}
          style={{ background: status.dot }}
          aria-hidden="true"
        />
        {statusBySlug[item.status].label}
      </span>
      <span className={styles.rowTime}>{fmtAgo(item.created_at)}</span>
    </div>
  )
}

/**
 * Triyaj: server-filtered queue (urgency / status / category chips and
 * the topbar ?q= search), urgency-edged rows with duplicate/moderation
 * tags, and the 452px detail aside with staff actions. ?ac= deep-links
 * a complaint (notifications bell, overview queue, density map).
 */
export function TriageTab() {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const ac = searchParams.get('ac')

  const [fUrg, setFUrg] = useState<PrioritySlug | null>(null)
  const [fStatus, setFStatus] = useState<StatusSlug | null>(null)
  const [fCat, setFCat] = useState<CategorySlug | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(
    ac ? Number(ac) : null,
  )

  useEffect(() => {
    if (ac) setSelectedId(Number(ac))
  }, [ac])

  const {
    data: queue,
    isLoading,
    isError,
    error,
  } = useStaffQueue({
    priority: fUrg ?? undefined,
    status: fStatus ?? undefined,
    category: fCat ?? undefined,
    q: q || undefined,
  })
  const items = queue?.items ?? []

  return (
    <div className={`tabpane ${styles.root}`}>
      <div className={styles.filters}>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Aciliyet</span>
          <div className={styles.chipRow}>
            {PRIORITY_SLUGS.map((slug) => {
              const active = fUrg === slug
              const v = URGENCY_VISUALS[slug]
              return (
                <button
                  key={slug}
                  className={styles.chip}
                  style={
                    active
                      ? { background: v.badgeBg, borderColor: v.badgeBg, color: v.badgeFg }
                      : undefined
                  }
                  onClick={() => setFUrg(active ? null : slug)}
                >
                  <span aria-hidden="true" style={active ? undefined : { color: v.pin }}>
                    {priorityBySlug[slug].icon}
                  </span>
                  {priorityBySlug[slug].label}
                </button>
              )
            })}
          </div>
        </div>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Durum</span>
          <div className={styles.chipRow}>
            {STATUS_SLUGS.map((slug) => {
              const active = fStatus === slug
              const v = STATUS_VISUALS[slug]
              return (
                <button
                  key={slug}
                  className={styles.chip}
                  style={
                    active
                      ? { background: v.bg, borderColor: v.dot, color: v.fg }
                      : undefined
                  }
                  onClick={() => setFStatus(active ? null : slug)}
                >
                  <span
                    aria-hidden="true"
                    className={styles.filterDot}
                    style={{ background: v.dot }}
                  />
                  {statusBySlug[slug].label}
                </button>
              )
            })}
          </div>
        </div>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Kategori</span>
          <div className={styles.chipRow}>
            {CATEGORY_SLUGS.map((slug) => {
              const active = fCat === slug
              const v = CATEGORY_VISUALS[slug]
              return (
                <button
                  key={slug}
                  className={styles.chip}
                  style={
                    active
                      ? { background: v.ink, borderColor: v.ink, color: '#fff' }
                      : undefined
                  }
                  onClick={() => setFCat(active ? null : slug)}
                >
                  <span
                    aria-hidden="true"
                    className={styles.filterDot}
                    style={{ background: active ? '#fff' : v.accent }}
                  />
                  {categoryBySlug[slug].label}
                </button>
              )
            })}
          </div>
        </div>
        <span className={styles.countLabel}>
          {queue?.total ?? 0} şikayet · aciliyete göre
        </span>
      </div>

      <div className={`triage-body ${styles.body}`}>
        <div className={styles.list}>
          <div className={styles.listInner}>
            {items.map((item) => (
              <QueueRow
                key={item.id}
                item={item}
                selected={item.id === selectedId}
                onSelect={() => setSelectedId(item.id)}
              />
            ))}
            {isLoading && (
              <div className={styles.listEmpty} role="status">
                Şikayetler yükleniyor…
              </div>
            )}
            {isError && (
              <div className={styles.listError} role="alert">
                {apiErrorMessage(error, 'Şikayetler yüklenemedi. Bağlantınızı kontrol edin; liste otomatik olarak yeniden denenir.')}
              </div>
            )}
            {!isLoading && !isError && items.length === 0 && (
              <div className={styles.listEmpty}>
                Filtrelere uyan şikayet bulunamadı.
              </div>
            )}
          </div>
        </div>

        <aside className={`triage-aside ${styles.aside}`}>
          {selectedId !== null ? (
            <TriageDetail
              complaintId={selectedId}
              onClose={() => setSelectedId(null)}
            />
          ) : (
            <div className={styles.emptyWrap}>
              <div className={styles.emptyInner}>
                <div className={styles.emptyIcon}>
                  <IconList size={24} strokeWidth={2} />
                </div>
                <div className={styles.emptyTitle}>Detay için bir şikayet seçin</div>
                <div className={styles.emptySub}>
                  LLM muhakemesi, iletişim bilgileri ve işlem aksiyonları burada
                  görünür
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
