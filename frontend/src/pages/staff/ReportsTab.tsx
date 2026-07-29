import { useState, type ReactNode } from 'react'

import { useStaffStats } from '../../api/staff'
import { usePublicStats } from '../../api/stats'
import type { StaffStats } from '../../api/types'
import { useReveal } from '../../components/hooks/useReveal'
import { ReportBackdrop } from '../../components/layout/EditorialBackdrops'
import { EditorialHero } from '../../components/layout/EditorialHero'
import { useLocale, useT } from '../../i18n/LocaleContext'
import { formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import { RingChart } from '../../components/ui/RingChart'
import {
  categoryByDepartment,
  categoryLabel,
  categoryLabelByDepartment,
  priorityLabel,
  statusLabel,
} from '../../domain/taxonomy'
import {
  CATEGORY_VISUALS,
  DURATION_BAR_GRADIENTS,
  STAR_VISUALS,
  STATUS_VISUALS,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import { fmtDay } from '../../utils/dates'
import { PERIOD_KEY, PrintableSummary } from './PrintableSummary'
import { ReportsTrend } from './ReportsTrend'
import { buildReportCsv, downloadCsv } from './reportCsv'
import {
  durationDeltaCopy,
  openDeltaCopy,
  resolvedDeltaCopy,
  type DeltaCopy,
  type DeltaTone,
} from './deltaCopy'
import styles from './ReportsTab.module.css'

const PERIODS: StaffStats['period'][] = ['30d', '90d', 'all']

const DELTA_CLASS: Record<DeltaTone, string> = {
  good: styles.deltaGood,
  bad: styles.deltaBad,
  muted: styles.deltaMuted,
}

function KpiCard({
  label,
  value,
  unit,
  delta,
}: {
  label: string
  value: ReactNode
  unit?: string
  delta: DeltaCopy
}) {
  return (
    <div className={styles.kpiCard}>
      <div className={styles.kpiLabel}>{label}</div>
      <div className={styles.kpiValue}>
        {value}
        {unit && <span className={styles.kpiUnit}> {unit}</span>}
      </div>
      <div className={`${styles.kpiDelta} ${DELTA_CLASS[delta.tone]}`}>{delta.text}</div>
    </div>
  )
}

/** A report section that fades/rises in the first time it scrolls into view. */
function RevealSection({ children }: { children: ReactNode }) {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className={`reveal ${styles.section}`}>
      {children}
    </section>
  )
}

function SectionHeader({
  index,
  eyebrow,
  title,
  note,
}: {
  index: string
  eyebrow: string
  title: string
  note?: string
}) {
  return (
    <div className={styles.sectionHead}>
      <span className={styles.sectionEyebrow}>
        <span className={styles.sectionNum}>{index}</span>
        {eyebrow}
      </span>
      <h2 className={styles.sectionTitle}>
        {title}
        {note && <span className={styles.sectionNote}> — {note}</span>}
      </h2>
    </div>
  )
}

interface BarRow {
  key: string
  label: ReactNode
  color: string
  value: number
}

function BarList({ rows, empty }: { rows: BarRow[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <div className={styles.emptyNote}>{empty}</div>
  return (
    <div className={styles.barList}>
      {rows.map((row) => (
        <div key={row.key} className={styles.barRow}>
          <span className={styles.barLabel}>{row.label}</span>
          <div className={styles.barTrack}>
            <div
              className={styles.barFill}
              style={{
                width: `${Math.round((row.value / max) * 100)}%`,
                background: row.color,
              }}
            />
          </div>
          <span className={styles.barValue}>{row.value}</span>
        </div>
      ))}
    </div>
  )
}

function DistCard({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: ReactNode
}) {
  return (
    <div className={styles.card}>
      <div className={styles.cardTitle}>
        {title}
        {note && <span className={styles.cardTitleNote}> — {note}</span>}
      </div>
      {children}
    </div>
  )
}

/**
 * Raporlar: the analytical reporting suite. A period selector drives the
 * whole page (staff + public stats); sections cover a KPI band, the weekly
 * trend, distributions, category performance, satisfaction and a recent-
 * resolutions log, plus PDF/CSV export. Genel Bakış is the curated summary
 * of this page.
 */
export function ReportsTab() {
  const t = useT()
  const { locale } = useLocale()
  const [period, setPeriod] = useState<StaffStats['period']>('30d')
  const { data: stats, isError: statsError } = useStaffStats(period)
  const { data: pub, isError: pubError } = usePublicStats(period)
  const error = statsError || pubError

  const rates = stats?.department_rates ?? []
  const totalAll = rates.reduce((sum, r) => sum + r.total, 0)
  const resolvedAll = rates.reduce((sum, r) => sum + r.resolved, 0)
  const overallRate = totalAll > 0 ? Math.round((resolvedAll / totalAll) * 100) : null

  const rating = pub?.satisfaction_avg ?? null
  const starCount = rating !== null ? Math.round(rating) : 0
  const ratingDist = stats?.rating_distribution ?? []
  const maxRating = Math.max(1, ...ratingDist.map((r) => r.count))

  const updatedAt = new Date().toLocaleString(locale === 'en' ? 'en-GB' : 'tr-TR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

  const categoryRows: BarRow[] = (stats?.category_counts ?? []).map((row) => ({
    key: row.category_slug,
    label: (
      <span style={{ color: CATEGORY_VISUALS[row.category_slug].ink }}>
        {categoryLabel(row.category_slug, locale)}
      </span>
    ),
    color: CATEGORY_VISUALS[row.category_slug].accent,
    value: row.count,
  }))

  const priorityRows: BarRow[] = (stats?.priority_split ?? [])
    .filter((row) => row.count > 0)
    .map((row) => ({
      key: row.priority_slug,
      label: priorityLabel(row.priority_slug, locale),
      color: URGENCY_VISUALS[row.priority_slug].pin,
      value: row.count,
    }))

  const statusRows: BarRow[] = (stats?.status_counts ?? []).map((row) => ({
    key: row.status_slug,
    label: statusLabel(row.status_slug, locale),
    color: STATUS_VISUALS[row.status_slug].dot,
    value: row.count,
  }))

  const durationRows: BarRow[] = (stats?.duration_histogram ?? []).map((row, index) => ({
    key: row.label,
    label: `${row.label} ${t('common.days')}`,
    color: DURATION_BAR_GRADIENTS[index] ?? DURATION_BAR_GRADIENTS[DURATION_BAR_GRADIENTS.length - 1],
    value: row.count,
  }))

  const recent = pub?.recently_resolved ?? []

  return (
    <main className={`tabpane ${styles.root}`}>
      <EditorialHero
        backdrop={<ReportBackdrop />}
        eyebrow={`İBB · İSTANBUL · ${t(PERIOD_KEY[period])}`}
        title={t('rep.title')}
        subtitle={t('rep.subtitle', { at: updatedAt })}
        actions={
          <>
            <div className={styles.heroTabs} role="group" aria-label={t('rep.periodAria')}>
              {PERIODS.map((value) => (
                <button
                  key={value}
                  className={
                    period === value
                      ? `${styles.heroTab} ${styles.heroTabActive}`
                      : styles.heroTab
                  }
                  onClick={() => setPeriod(value)}
                >
                  {t(PERIOD_KEY[value])}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.heroBtn}
              onClick={() =>
                downloadCsv(
                  `sehir-masasi-rapor-${period}.csv`,
                  buildReportCsv(stats, pub, period, t, locale),
                )
              }
            >
              {t('rep.csv')}
            </button>
            <button type="button" className={styles.heroBtnPrimary} onClick={() => window.print()}>
              {t('rep.pdf')}
            </button>
          </>
        }
        aside={
          <>
            <RingChart
              value={(overallRate ?? 0) / 100}
              size={128}
              color="var(--hero-accent)"
              trackColor="rgba(255,255,255,0.16)"
              ariaLabel={t('rep.ringAria', { n: overallRate ?? 0 })}
              center={
                <div>
                  <div className={styles.heroRingVal}>
                    {overallRate != null ? t('common.pct', { n: overallRate }) : '—'}
                  </div>
                  <div className={styles.heroRingLabel}>{t('rep.ringLabel')}</div>
                </div>
              }
            />
            <div className={styles.heroStats}>
              <div className={styles.heroStat}>
                <div className={styles.heroStatVal}>
                  {stats ? formatInt(stats.open_count, locale) : '—'}
                </div>
                <div className={styles.heroStatLabel}>{t('rep.heroOpen')}</div>
              </div>
              <div className={styles.heroStat}>
                <div className={styles.heroStatVal}>
                  {rating !== null ? formatOneDecimal(rating, locale) : '—'}
                  {rating !== null && <span className={styles.heroStatUnit}>/5</span>}
                </div>
                <div className={styles.heroStatLabel}>{t('rep.heroSatisfaction')}</div>
              </div>
            </div>
          </>
        }
      />
      <PrintableSummary period={period} />

      {error && (
        <p className={styles.loadError} role="alert">
          {t('rep.loadError')}
        </p>
      )}

      <RevealSection>
        <div className={styles.kpiGrid}>
          <KpiCard
            label={t('rep.kpi.open')}
            value={stats ? formatInt(stats.open_count, locale) : '—'}
            delta={openDeltaCopy(stats?.open_delta_pct ?? null, t)}
          />
          <KpiCard
            label={t('rep.kpi.resolvedPeriod')}
            value={stats ? formatInt(stats.resolved_count, locale) : '—'}
            delta={resolvedDeltaCopy(stats?.resolved_delta_pct ?? null, t)}
          />
          <KpiCard
            label={t('rep.kpi.avgTime')}
            value={
              stats?.avg_resolution_days != null
                ? formatOneDecimal(stats.avg_resolution_days, locale)
                : '—'
            }
            unit={t('common.days')}
            delta={durationDeltaCopy(stats?.avg_resolution_delta_days ?? null, t, locale)}
          />
          <KpiCard
            label={t('rep.kpi.rate')}
            value={overallRate != null ? t('common.pct', { n: overallRate }) : '—'}
            delta={{ tone: 'muted', text: t('rep.kpi.rateDelta') }}
          />
          <KpiCard
            label={t('rep.kpi.critical')}
            value={stats ? formatInt(stats.critical_pending, locale) : '—'}
            delta={{ tone: 'bad', text: t('rep.kpi.criticalDelta') }}
          />
          <KpiCard
            label={t('rep.kpi.satisfaction')}
            value={rating !== null ? formatOneDecimal(rating, locale) : '—'}
            unit={rating !== null ? '/5' : undefined}
            delta={{
              tone: 'muted',
              text: pub ? t('rep.feedbackCount', { n: pub.satisfaction_count }) : '—',
            }}
          />
        </div>
      </RevealSection>

      <RevealSection>
        <SectionHeader
          index="01"
          eyebrow={t('rep.sec.trend.eyebrow')}
          title={t('rep.sec.trend.title')}
          note={t('rep.sec.trend.note')}
        />
        <div className={styles.card}>
          <ReportsTrend
            incoming={stats?.weekly_incoming ?? []}
            resolved={pub?.weekly_resolved ?? []}
            avgDays={pub?.weekly_avg_days ?? []}
            loading={!stats || !pub}
          />
        </div>
      </RevealSection>

      <RevealSection>
        <SectionHeader
          index="02"
          eyebrow={t('rep.sec.dist.eyebrow')}
          title={t('rep.sec.dist.title')}
        />
        <div className={styles.distGrid}>
          <DistCard title={t('rep.dist.category')} note={t('rep.note.open')}>
            <BarList rows={categoryRows} empty={t('rep.empty.classifiedOpen')} />
          </DistCard>
          <DistCard title={t('rep.dist.priority')} note={t('rep.note.open')}>
            <BarList rows={priorityRows} empty={t('rep.empty.classifiedOpen')} />
          </DistCard>
          <DistCard title={t('rep.dist.status')} note={t('rep.note.all')}>
            <BarList rows={statusRows} empty={t('rep.empty.noComplaints')} />
          </DistCard>
          <DistCard title={t('rep.dist.duration')} note={t('rep.note.resolvedPeriod')}>
            <BarList rows={durationRows} empty={t('rep.empty.resolvedPeriod')} />
          </DistCard>
        </div>
      </RevealSection>

      <RevealSection>
        <SectionHeader
          index="03"
          eyebrow={t('rep.sec.perf.eyebrow')}
          title={t('rep.sec.perf.title')}
          note={t('rep.sec.perf.note')}
        />
        <div className={styles.card}>
          {rates.length > 0 ? (
            <table className={styles.perfTable}>
              <thead>
                <tr>
                  <th>{t('rep.perf.thCategory')}</th>
                  <th className={styles.numCol}>{t('rep.perf.thTotal')}</th>
                  <th className={styles.numCol}>{t('rep.perf.thResolved')}</th>
                  <th className={styles.rateCol}>{t('rep.perf.thRate')}</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((row) => {
                  const category = categoryByDepartment[row.department_slug]
                  return (
                    <tr key={row.department_slug}>
                      <td>
                        <span
                          className={styles.perfDot}
                          style={{ background: CATEGORY_VISUALS[category.slug].accent }}
                        />
                        {categoryLabelByDepartment(row.department_slug, locale)}
                      </td>
                      <td className={styles.numCol}>{row.total}</td>
                      <td className={styles.numCol}>{row.resolved}</td>
                      <td className={styles.rateCol}>
                        <div className={styles.rateBarWrap}>
                          <div className={styles.rateTrack}>
                            <div
                              className={styles.rateFill}
                              style={{
                                width: `${row.rate_pct}%`,
                                background: CATEGORY_VISUALS[category.slug].accent,
                              }}
                            />
                          </div>
                          <span className={styles.ratePct}>{t('common.pct', { n: row.rate_pct })}</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyNote}>{t('rep.perf.empty')}</div>
          )}
        </div>
      </RevealSection>

      <RevealSection>
        <SectionHeader
          index="04"
          eyebrow={t('rep.sec.sat.eyebrow')}
          title={t('rep.sec.sat.title')}
        />
        <div className={styles.rg2col}>
          <DistCard title={t('rep.sat.title')}>
            {rating !== null ? (
              <>
                <div className={styles.satRow}>
                  <span className={styles.satValue}>
                    {formatOneDecimal(rating, locale)}
                    <span className={styles.satOutOf}>/5</span>
                  </span>
                  <span className={styles.satStars} aria-hidden="true">
                    {'★'.repeat(starCount)}
                    {'☆'.repeat(5 - starCount)}
                  </span>
                </div>
                <div className={styles.satCaption}>
                  {t('rep.sat.caption', {
                    count: pub!.satisfaction_count,
                    pct: pub!.rated_share_pct ?? 0,
                  })}
                </div>
                <div className={styles.ratingDist}>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingDist.find((r) => r.rating === star)?.count ?? 0
                    return (
                      <div key={star} className={styles.ratingRow}>
                        <span className={styles.ratingStar} style={{ color: STAR_VISUALS.on }}>
                          {star}★
                        </span>
                        <div className={styles.barTrack}>
                          <div
                            className={styles.barFill}
                            style={{
                              width: `${Math.round((count / maxRating) * 100)}%`,
                              background: STAR_VISUALS.on,
                            }}
                          />
                        </div>
                        <span className={styles.barValue}>{count}</span>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : (
              <div className={styles.emptyNote}>{t('rep.sat.empty')}</div>
            )}
          </DistCard>

          <DistCard title={t('rep.recent.title')}>
            {recent.length > 0 ? (
              <table className={styles.recentTable}>
                <tbody>
                  {recent.map((row, index) => (
                    <tr key={index}>
                      <td className={styles.recentText}>{row.masked_text}</td>
                      <td className={styles.recentCat}>
                        {row.department_slug ? (
                          <span
                            style={{
                              color:
                                CATEGORY_VISUALS[categoryByDepartment[row.department_slug].slug]
                                  .ink,
                            }}
                          >
                            {categoryLabelByDepartment(row.department_slug, locale)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={styles.recentDays}>
                        {formatOneDecimal(row.duration_days, locale)} {t('common.days')}
                      </td>
                      <td className={styles.recentDate}>{fmtDay(row.resolved_at, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className={styles.emptyNote}>{t('rep.recent.empty')}</div>
            )}
          </DistCard>
        </div>
      </RevealSection>
    </main>
  )
}
