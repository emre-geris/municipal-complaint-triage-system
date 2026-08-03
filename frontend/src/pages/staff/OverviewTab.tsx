import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { useStaffQueue, useStaffStats } from '../../api/staff'
import type { StaffStats } from '../../api/types'
import { CommandBackdrop } from '../../components/layout/EditorialBackdrops'
import { EditorialHero } from '../../components/layout/EditorialHero'
import {
  ComplaintDensityMap,
  type DensityPoint,
} from '../../components/map/ComplaintDensityMap'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  IconChat,
  IconChevronDown,
  IconClock,
  IconExpand,
  IconFlag,
  IconPlus,
  IconTrendUp,
} from '../../components/ui/icons'
import {
  categoryByDepartment,
  categoryLabelByDepartment,
  priorityBySlug,
  priorityLabel,
  priorityLabelUpper,
} from '../../domain/taxonomy'
import {
  CATEGORY_VISUALS,
  DURATION_BAR_GRADIENTS,
  UNIT_RATE_GRADIENTS,
  URGENCY_VISUALS,
} from '../../domain/visuals'
import type { TranslationKey } from '../../i18n/dictionaries/tr'
import { useLocale, useT } from '../../i18n/LocaleContext'
import { fmtAgo } from '../../utils/dates'
import {
  durationDeltaCopy,
  openDeltaCopy,
  resolvedDeltaCopy,
  type DeltaCopy,
  type DeltaTone,
} from './deltaCopy'
import styles from './OverviewTab.module.css'

const PERIOD_OPTIONS: { value: StaffStats['period']; labelKey: TranslationKey }[] = [
  { value: '30d', labelKey: 'period.thisMonth' },
  { value: '90d', labelKey: 'period.last3' },
  { value: 'all', labelKey: 'common.all' },
]

const TOP_DEPARTMENTS = 5

function KpiCard({
  tileClass,
  icon,
  label,
  value,
  delta,
}: {
  tileClass: string
  icon: ReactNode
  label: string
  value: ReactNode
  delta: ReactNode
}) {
  return (
    <div className={styles.kpiCard}>
      <div className={styles.kpiHead}>
        <div className={`${styles.kpiTile} ${tileClass}`}>{icon}</div>
        <div className={styles.kpiMeta}>
          <div className={styles.kpiLabel}>{label}</div>
          <div className={styles.kpiValue}>{value}</div>
        </div>
      </div>
      <div className={styles.kpiDelta}>{delta}</div>
    </div>
  )
}

const DELTA_CLASS: Record<DeltaTone, string> = {
  good: styles.deltaGood,
  bad: styles.deltaBad,
  muted: styles.deltaMuted,
}

function Delta({ copy }: { copy: DeltaCopy }) {
  return <span className={DELTA_CLASS[copy.tone]}>{copy.text}</span>
}

/**
 * Genel Bakış (Komuta Merkezi): live KPI cards, real-coordinate density
 * mini-map, resolution duration histogram with a working period selector,
 * kritik/yüksek intervention queue and department resolution rates.
 */
export function OverviewTab() {
  const navigate = useNavigate()
  const t = useT()
  const { locale } = useLocale()
  const { data: stats, isLoading: statsLoading, isError: statsError } = useStaffStats('30d')
  const [chartPeriod, setChartPeriod] = useState<StaffStats['period']>('30d')
  const { data: chartStats } = useStaffStats(chartPeriod)
  const { data: queue, isLoading: queueLoading, isError: queueError } = useStaffQueue()
  const [periodOpen, setPeriodOpen] = useState(false)
  const [unitsExpanded, setUnitsExpanded] = useState(false)
  const periodRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!periodOpen) return
    const onDown = (event: MouseEvent) => {
      if (periodRef.current && !periodRef.current.contains(event.target as Node)) {
        setPeriodOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [periodOpen])

  const items = queue?.items ?? []
  const urgent = items
    .filter(
      (item) =>
        (item.priority_slug === 'kritik' || item.priority_slug === 'yuksek') &&
        (item.status === 'alindi' || item.status === 'islemde'),
    )
    .slice(0, 4)

  const mapPoints: DensityPoint[] = items
    .filter(
      (item) =>
        item.lat !== null && item.lon !== null && item.priority_slug !== null,
    )
    .map((item) => ({
      id: item.id,
      lat: item.lat as number,
      lon: item.lon as number,
      priority_slug: item.priority_slug!,
      label: `${priorityLabel(item.priority_slug!, locale)}: ${item.text}`,
    }))

  const buckets = chartStats?.duration_histogram ?? []
  const maxCount = Math.max(1, ...buckets.map((bucket) => bucket.count))
  const periodLabelKey =
    PERIOD_OPTIONS.find((option) => option.value === chartPeriod)?.labelKey ??
    'period.thisMonth'
  const periodLabel = t(periodLabelKey)

  const departmentRates = stats?.department_rates ?? []
  const visibleUnits = unitsExpanded
    ? departmentRates
    : departmentRates.slice(0, TOP_DEPARTMENTS)

  const openTriage = (id: number) => navigate(`/personel/triyaj?ac=${id}`)

  return (
    <div className="tabpane">
      <div className={styles.heroWrap}>
        <EditorialHero
          compact
          backdrop={<CommandBackdrop />}
          eyebrow={t('ov.eyebrow')}
          title={t('ov.title')}
          subtitle={t('ov.subtitle')}
          aside={
            <span className={`live-pulse ${styles.heroLivePill}`}>
              <span className={styles.heroLiveDot} aria-hidden="true" />
              {t('ov.canli')}
            </span>
          }
        />
        {(statsError || queueError) && (
          <p className={styles.loadError} role="alert">
            {t('ov.liveError')}
          </p>
        )}
      </div>

      <section className={`rg4 ${styles.kpiGrid}`}>
        <KpiCard
          tileClass={styles.tileGreen}
          icon={<IconChat size={24} strokeWidth={2} />}
          label={t('ov.kpi.open')}
          value={
            stats ? (
              <CountUp value={stats.open_count} format={(v) => formatInt(v, locale)} />
            ) : (
              '—'
            )
          }
          delta={<Delta copy={openDeltaCopy(stats?.open_delta_pct ?? null, t)} />}
        />
        <KpiCard
          tileClass={styles.tileTeal}
          icon={<IconClock size={24} />}
          label={t('ov.kpi.avgTime')}
          value={
            stats?.avg_resolution_days != null ? (
              <>
                <CountUp
                  value={stats.avg_resolution_days}
                  format={(v) => formatOneDecimal(v, locale)}
                />
                <span className={styles.kpiUnit}> {t('common.days')}</span>
              </>
            ) : (
              '—'
            )
          }
          delta={
            <Delta
              copy={durationDeltaCopy(stats?.avg_resolution_delta_days ?? null, t, locale)}
            />
          }
        />
        <KpiCard
          tileClass={styles.tileTeal}
          icon={<IconTrendUp size={24} />}
          label={t('ov.kpi.resolved')}
          value={
            stats ? (
              <CountUp value={stats.resolved_count} format={(v) => formatInt(v, locale)} />
            ) : (
              '—'
            )
          }
          delta={<Delta copy={resolvedDeltaCopy(stats?.resolved_delta_pct ?? null, t)} />}
        />
        <KpiCard
          tileClass={styles.tileRed}
          icon={<IconFlag size={24} strokeWidth={2} />}
          label={t('ov.kpi.critical')}
          value={
            stats ? (
              <CountUp value={stats.critical_pending} format={(v) => formatInt(v, locale)} />
            ) : (
              '—'
            )
          }
          delta={
            <span className={styles.deltaBad}>
              <b>0</b> <span className={styles.deltaMuted}>{t('ov.kpi.criticalDelta')}</span>
            </span>
          }
        />
      </section>

      <section className={`rg2 ${styles.grid}`}>
        <div className={styles.column}>
          <div className={`${styles.card} ${styles.mapCard}`}>
            <div className={styles.cardHead}>
              <div className={styles.cardTitle}>{t('ov.card.locations')}</div>
              <button
                className={styles.fullscreenBtn}
                onClick={() => navigate('/personel/harita')}
              >
                {t('ov.fullscreen')} <IconExpand size={14} />
              </button>
            </div>
            <div className={styles.mapBody}>
              <ComplaintDensityMap
                points={mapPoints}
                onSelect={openTriage}
                loading={queueLoading}
              />
            </div>
          </div>

          <div className={`${styles.card} ${styles.chartCard}`}>
            <div className={styles.chartHead}>
              <div className={styles.cardTitle}>{t('ov.card.durationDist')}</div>
              <button
                className={styles.reportLink}
                onClick={() => navigate('/personel/raporlar')}
              >
                {t('ov.seeReports')}
              </button>
              <div className={styles.periodWrap} ref={periodRef}>
                <button
                  className={styles.periodBtn}
                  onClick={() => setPeriodOpen((value) => !value)}
                  aria-expanded={periodOpen}
                >
                  {periodLabel} <IconChevronDown size={13} />
                </button>
                {periodOpen && (
                  <div className={`pop ${styles.periodMenu}`} role="menu">
                    {PERIOD_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        role="menuitem"
                        className={
                          option.value === chartPeriod
                            ? `${styles.periodOption} ${styles.periodOptionActive}`
                            : styles.periodOption
                        }
                        onClick={() => {
                          setChartPeriod(option.value)
                          setPeriodOpen(false)
                        }}
                      >
                        {t(option.labelKey)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div
              key={chartPeriod}
              className={`anim in ${styles.chartRow}`}
              role="img"
              aria-label={`${t('ov.card.durationDist')} (${periodLabel}): ${buckets
                .map((bucket) => `${bucket.label} ${t('common.days')} ${bucket.count}`)
                .join(', ')}`}
            >
              <div className={styles.yAxis}>
                <span>{maxCount}</span>
                <span>{maxCount >= 2 ? Math.round(maxCount / 2) : ' '}</span>
                <span>0</span>
              </div>
              <div className={styles.plot}>
                <div className={styles.gridLines} aria-hidden="true">
                  <div className={styles.gridTop} />
                  <div className={styles.gridMid} />
                  <div className={styles.gridBottom} />
                </div>
                <div className={`barsrow ${styles.bars}`}>
                  {buckets.map((bucket, index) => (
                    <div
                      key={bucket.label}
                      className={styles.barCell}
                      title={t('ov.chart.barTitle', { n: bucket.count })}
                    >
                      <div
                        className={`gbar ${styles.bar}`}
                        style={{
                          height: `${(bucket.count / maxCount) * 100}%`,
                          background:
                            DURATION_BAR_GRADIENTS[index] ??
                            DURATION_BAR_GRADIENTS[DURATION_BAR_GRADIENTS.length - 1],
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className={styles.barLabels}>
                  {buckets.map((bucket) => (
                    <span key={bucket.label} className={styles.barLabel}>
                      {bucket.label} {t('common.days')}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.column}>
          <div className={`${styles.card} ${styles.queueCard}`}>
            <div className={styles.queueHead}>
              <div className={styles.cardTitle}>{t('ov.queue.title')}</div>
              <button
                className={styles.linkBtn}
                onClick={() => navigate('/personel/triyaj')}
              >
                {t('ov.queue.seeAll')}
              </button>
            </div>
            {urgent.map((item) => {
              const priority = priorityBySlug[item.priority_slug!]
              const visual = URGENCY_VISUALS[item.priority_slug!]
              return (
                <button
                  key={item.id}
                  className={styles.queueRow}
                  onClick={() => openTriage(item.id)}
                >
                  <span
                    className={styles.urgBadge}
                    style={{ background: visual.badgeBg, color: visual.badgeFg }}
                  >
                    <span aria-hidden="true">{priority.icon}</span>
                    {priorityLabelUpper(item.priority_slug!, locale)}
                  </span>
                  <span className={styles.queueText}>
                    <span className={styles.queueTitle}>{item.text}</span>
                    <span className={styles.queueLoc}>
                      {item.address ?? t('ov.noLocation')}
                    </span>
                  </span>
                  <span className={styles.queueTime}>{fmtAgo(item.created_at, locale)}</span>
                  <span className={styles.queueArrow} aria-hidden="true">
                    →
                  </span>
                </button>
              )
            })}
            {urgent.length === 0 && (
              <div className={styles.queueEmpty} role={queueLoading ? 'status' : undefined}>
                {queueLoading ? t('common.loading') : t('ov.queue.empty')}
              </div>
            )}
            <button
              className={styles.queueFootBtn}
              onClick={() => navigate('/personel/triyaj')}
            >
              {t('ov.queue.openAll')}
            </button>
          </div>

          <div className={`anim in ${styles.card} ${styles.unitCard}`}>
            <div className={styles.chartHead}>
              <div className={styles.cardTitle}>{t('ov.units.title')}</div>
              <button
                className={styles.reportLink}
                onClick={() => navigate('/personel/raporlar')}
              >
                {t('ov.seeReports')}
              </button>
              {departmentRates.length > TOP_DEPARTMENTS && (
                <button
                  className={styles.linkBtn}
                  onClick={() => setUnitsExpanded((value) => !value)}
                >
                  {unitsExpanded ? t('ov.units.collapse') : t('ov.units.all')}
                </button>
              )}
            </div>
            <div className={styles.unitRows}>
              {visibleUnits.map((unit, index) => (
                <div key={unit.department_slug} className={`perfrow ${styles.perfRow}`}>
                  <span
                    className={styles.unitLabel}
                    style={{
                      color:
                        CATEGORY_VISUALS[categoryByDepartment[unit.department_slug].slug]
                          .ink,
                    }}
                  >
                    {categoryLabelByDepartment(unit.department_slug, locale)}
                  </span>
                  <div className={styles.unitTrack}>
                    <div
                      className={`gfill ${styles.unitFill}`}
                      style={
                        {
                          '--w': `${unit.rate_pct}%`,
                          background:
                            UNIT_RATE_GRADIENTS[index] ??
                            UNIT_RATE_GRADIENTS[UNIT_RATE_GRADIENTS.length - 1],
                        } as React.CSSProperties
                      }
                    />
                  </div>
                  <span className={styles.unitPct}>{t('common.pct', { n: unit.rate_pct })}</span>
                </div>
              ))}
              {departmentRates.length === 0 && (
                <div className={styles.unitEmpty} role={statsLoading ? 'status' : undefined}>
                  {statsLoading ? t('common.loading') : t('ov.units.empty')}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={styles.spacer} />

      <button
        className={`spring ${styles.fab}`}
        onClick={() => navigate('/sikayet-bildir')}
        aria-label={t('ov.newRecord')}
        title={t('ov.newRecord')}
      >
        <IconPlus size={26} />
      </button>
    </div>
  )
}
