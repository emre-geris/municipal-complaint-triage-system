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
  categoryLabel,
  priorityBySlug,
  priorityLabel,
  priorityLabelUpper,
  statusLabel,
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
import { useLocale, useT } from '../../i18n/LocaleContext'
import { fmtAgo } from '../../utils/dates'
import { TriageDetail } from './TriageDetail'
import styles from './TriageTab.module.css'

function UrgencyBadge({ item }: { item: StaffQueueItem }) {
  const t = useT()
  const { locale } = useLocale()
  if (item.priority_slug) {
    const visual = URGENCY_VISUALS[item.priority_slug]
    const priority = priorityBySlug[item.priority_slug]
    return (
      <span
        className={styles.urgBadge}
        style={{ background: visual.badgeBg, color: visual.badgeFg }}
      >
        <span aria-hidden="true">{priority.icon}</span>
        {priorityLabelUpper(item.priority_slug, locale)}
      </span>
    )
  }
  const badge =
    item.analysis_status === 'failed' ? ANALYSIS_BADGES.failed : ANALYSIS_BADGES.pending
  const label = item.analysis_status === 'failed' ? t('tri.badge.error') : t('tri.badge.analyzing')
  return (
    <span className={styles.urgBadge} style={{ background: badge.bg, color: badge.fg }}>
      {label}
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
  const t = useT()
  const { locale } = useLocale()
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
          <span className={styles.rowLoc}>{item.address ?? t('ov.noLocation')}</span>
          {item.report_count > 1 && (
            <span className={styles.tagReports}>{t('tri.tag.reports', { n: item.report_count })}</span>
          )}
          {item.duplicate_suggested && (
            <span className={styles.tagSuggested}>{t('tri.tag.duplicate')}</span>
          )}
          {item.moderation_flagged && (
            <span className={styles.tagModeration}>{t('tri.tag.moderation')}</span>
          )}
          {item.ai_needs_review && (
            <span className={styles.tagReview}>{t('tri.tag.review')}</span>
          )}
          {item.secondary_categories.length > 0 && (
            <span className={styles.tagSecondary}>
              {t('tri.tag.secondary', { n: item.secondary_categories.length })}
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
          {item.analysis_status === 'failed' ? t('tri.analysisFailed') : t('tri.analysisPending')}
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
        {statusLabel(item.status, locale)}
      </span>
      <span className={styles.rowTime}>{fmtAgo(item.created_at, locale)}</span>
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
  const t = useT()
  const { locale } = useLocale()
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
          <span className={styles.filterLabel}>{t('common.urgency')}</span>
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
                  {priorityLabel(slug, locale)}
                </button>
              )
            })}
          </div>
        </div>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>{t('common.status')}</span>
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
                  {statusLabel(slug, locale)}
                </button>
              )
            })}
          </div>
        </div>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>{t('common.category')}</span>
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
                  {categoryLabel(slug, locale)}
                </button>
              )
            })}
          </div>
        </div>
        <span className={styles.countLabel}>
          {t('tri.filter.count', { n: queue?.total ?? 0 })}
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
                {t('tri.loading')}
              </div>
            )}
            {isError && (
              <div className={styles.listError} role="alert">
                {apiErrorMessage(error, t('tri.loadError'))}
              </div>
            )}
            {!isLoading && !isError && items.length === 0 && (
              <div className={styles.listEmpty}>
                {t('tri.empty')}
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
                <div className={styles.emptyTitle}>{t('tri.detail.emptyTitle')}</div>
                <div className={styles.emptySub}>{t('tri.detail.emptySub')}</div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
