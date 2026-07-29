import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { apiErrorMessage } from '../../api/client'
import { usePublicStats } from '../../api/stats'
import { useTracking } from '../../api/tracking'
import type { PublicStats, Tracking, TrackingStep } from '../../api/types'
import { AppShell } from '../../components/layout/AppShell'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  categoryByDepartment,
  categoryLabel,
  categoryLabelByDepartment,
  statusLabel,
  type StatusSlug,
} from '../../domain/taxonomy'
import { CATEGORY_VISUALS } from '../../domain/visuals'
import type { TranslationKey } from '../../i18n/dictionaries/tr'
import { useLocale, useT, type TFunction } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import { fmtDayTime } from '../../utils/dates'
import styles from './TrackingPage.module.css'

type StepState = 'done' | 'active' | 'todo'

interface TimelineRow {
  key: string
  title: string
  desc: string
  state: StepState
  rejected?: boolean
}

function latestStepAt(steps: TrackingStep[], status: StatusSlug): string | null {
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    if (steps[i].status === status) return steps[i].at
  }
  return null
}

/**
 * Real status history mapped onto the prototype's timeline design.
 * Stage states derive from the *current* status (not raw step existence)
 * so an objection that reverts Çözüldü → İşlemde shows Çözüldü as todo
 * again. Kapatıldı/Reddedildi rows appear only when reached.
 */
function buildTimeline(tracking: Tracking, t: TFunction, locale: Locale): TimelineRow[] {
  const { steps, status } = tracking
  const createdAt = latestStepAt(steps, 'alindi') ?? tracking.created_at
  const islemdeAt = latestStepAt(steps, 'islemde')
  const cozulduAt = latestStepAt(steps, 'cozuldu')
  const pre = (at: string | null) => (at ? `${fmtDayTime(at, locale)} — ` : '')

  if (status === 'reddedildi') {
    const rejectedAt = latestStepAt(steps, 'reddedildi')
    const rows: TimelineRow[] = [
      {
        key: 'alindi',
        title: statusLabel('alindi', locale),
        state: 'done',
        desc: t('track.tl.alindi.desc', { at: fmtDayTime(createdAt, locale) }),
      },
    ]
    if (islemdeAt) {
      rows.push({
        key: 'islemde',
        title: statusLabel('islemde', locale),
        state: 'done',
        desc: `${pre(islemdeAt)}${t('track.tl.islemde.routed')}`,
      })
    }
    rows.push({
      key: 'reddedildi',
      title: statusLabel('reddedildi', locale),
      state: 'done',
      rejected: true,
      desc: `${pre(rejectedAt)}${t('track.tl.reddedildi.desc')}`,
    })
    return rows
  }

  const currentOrder = status === 'alindi' ? 1 : status === 'islemde' ? 2 : 3
  const rows: TimelineRow[] = [
    {
      key: 'alindi',
      title: statusLabel('alindi', locale),
      state: currentOrder > 1 ? 'done' : 'active',
      desc: t('track.tl.alindi.desc', { at: fmtDayTime(createdAt, locale) }),
    },
    {
      key: 'islemde',
      title: statusLabel('islemde', locale),
      state: currentOrder > 2 ? 'done' : currentOrder === 2 ? 'active' : 'todo',
      desc:
        currentOrder > 2
          ? `${pre(islemdeAt)}${t('track.tl.islemde.doneDesc')}`
          : currentOrder === 2
            ? `${pre(islemdeAt)}${t('track.tl.islemde.activeDesc')}`
            : t('track.tl.islemde.todoDesc'),
    },
    {
      key: 'cozuldu',
      title: statusLabel('cozuldu', locale),
      state: currentOrder === 3 ? 'done' : 'todo',
      desc:
        currentOrder === 3
          ? `${pre(cozulduAt)}${t('track.tl.cozuldu.doneDesc')}`
          : t('track.tl.cozuldu.todoDesc'),
    },
  ]
  if (status === 'kapatildi') {
    const closedAt = latestStepAt(steps, 'kapatildi')
    rows.push({
      key: 'kapatildi',
      title: statusLabel('kapatildi', locale),
      state: 'done',
      desc: `${pre(closedAt)}${t('track.tl.kapatildi.desc')}`,
    })
  }
  return rows
}

const DOT_CLASS: Record<StepState, string> = {
  done: styles.tlDone,
  active: styles.tlActive,
  todo: styles.tlTodo,
}

function Timeline({ rows }: { rows: TimelineRow[] }) {
  return (
    <div className={styles.timeline}>
      {rows.map((row, index) => (
        <div key={row.key} className={styles.tlRow}>
          <div className={styles.tlRail}>
            <span
              className={`${styles.tlDot} ${row.rejected ? styles.tlRejectedDot : DOT_CLASS[row.state]}`}
              aria-hidden="true"
            >
              {row.state === 'done' ? (row.rejected ? '✕' : '✓') : index + 1}
            </span>
            {index < rows.length - 1 && (
              <span
                className={`${styles.tlLine} ${row.state === 'done' && !row.rejected ? styles.tlLineDone : ''}`}
              />
            )}
          </div>
          <div className={styles.tlBody}>
            <div
              className={`${styles.tlTitle} ${row.state === 'todo' ? styles.tlTitleTodo : ''}`}
            >
              {row.title}
            </div>
            <div className={styles.tlDesc}>{row.desc}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

const CheckPath = <path d="M20 6 9 17l-5-5" />
const ClockPaths = (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>
)

const STAGES = [
  {
    no: '01',
    status: 'alindi',
    descKey: 'track.stage.1.desc',
    card: styles.stageFirst,
    dot: styles.stageDot1,
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {CheckPath}
      </svg>
    ),
  },
  {
    no: '02',
    status: 'islemde',
    descKey: 'track.stage.2.desc',
    card: styles.stageMid,
    dot: styles.stageDot2,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {ClockPaths}
      </svg>
    ),
  },
  {
    no: '03',
    status: 'cozuldu',
    descKey: 'track.stage.3.desc',
    card: styles.stageMid,
    dot: styles.stageDot3,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="m2 12 5 5L12 9" />
        <path d="m12 15 4 4 6-9" />
      </svg>
    ),
  },
  {
    no: '04',
    status: 'kapatildi',
    descKey: 'track.stage.4.desc',
    card: styles.stageLast,
    dot: styles.stageDot4,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
] as const satisfies readonly {
  status: StatusSlug
  descKey: TranslationKey
  [k: string]: unknown
}[]

function StageExplainer() {
  const t = useT()
  const { locale } = useLocale()
  return (
    <section className={styles.stagesCard}>
      <div className={styles.cardEyebrow}>{t('track.stage.eyebrow')}</div>
      <div className={styles.cardHeading}>{t('track.stage.heading')}</div>
      <div className="trk-steps" style={{ marginTop: 20 }}>
        {STAGES.map((stage, index) => (
          <div key={stage.no} style={{ display: 'contents' }}>
            {index > 0 && (
              <div className="trk-arrow">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </div>
            )}
            <div className={`${styles.stageCard} ${stage.card}`}>
              <div className={styles.stageTop}>
                <span className={`${styles.stageDot} ${stage.dot}`}>{stage.icon}</span>
                <span className={styles.stageNo}>{stage.no}</span>
              </div>
              <div className={styles.stageTitle}>{statusLabel(stage.status, locale)}</div>
              <div className={styles.stageDesc}>{t(stage.descKey)}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** "2 gün" chips; sub-day resolutions read "aynı gün". */
function fmtDurationDays(days: number, t: TFunction): string {
  return days < 1 ? t('track.sameDay') : `${Math.round(days)} ${t('common.days')}`
}

const RECENT_COLLAPSED_COUNT = 3

function RecentlyResolvedCard({ stats }: { stats: PublicStats | undefined }) {
  const [expanded, setExpanded] = useState(false)
  const t = useT()
  const { locale } = useLocale()
  const items = stats?.recently_resolved ?? []
  const visible = expanded ? items : items.slice(0, RECENT_COLLAPSED_COUNT)
  return (
    <div className={styles.bottomCard}>
      <div className={styles.cardEyebrow}>{t('track.recent.eyebrow')}</div>
      <div className={styles.cardHeading}>{t('track.recent.heading')}</div>
      {items.length === 0 ? (
        <div className={styles.recentEmpty}>{t('track.recent.empty')}</div>
      ) : (
        <div className={styles.recentList}>
          {visible.map((item) => (
            <div key={item.resolved_at + item.masked_text} className={styles.recentRow}>
              <span className={styles.recentIcon}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  {CheckPath}
                </svg>
              </span>
              <span className={styles.recentMain}>
                <span className={styles.recentTitle}>{item.masked_text}</span>
                <span className={styles.recentSub}>
                  {item.address}
                  {item.address && item.department_slug ? ' · ' : ''}
                  {item.department_slug && (
                    <span
                      style={{
                        color:
                          CATEGORY_VISUALS[
                            categoryByDepartment[item.department_slug].slug
                          ].ink,
                        fontWeight: 600,
                      }}
                    >
                      {categoryLabelByDepartment(item.department_slug, locale)}
                    </span>
                  )}
                </span>
              </span>
              <span className={styles.recentDays}>{fmtDurationDays(item.duration_days, t)}</span>
            </div>
          ))}
        </div>
      )}
      {items.length > RECENT_COLLAPSED_COUNT && (
        <button className={styles.recentToggle} onClick={() => setExpanded((value) => !value)}>
          {expanded ? t('track.recent.less') : t('track.recent.all')}
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={expanded ? styles.deltaFlip : undefined}>
            {expanded ? <path d="m18 15-6-6-6 6" /> : <path d="M5 12h14M13 5l7 7-7 7" />}
          </svg>
        </button>
      )}
    </div>
  )
}

function DeltaArrow({ down }: { down?: boolean }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={down ? styles.deltaFlip : undefined}>
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  )
}

/** Smooth Catmull-Rom sparkline over the 8-bucket weekly series. */
function sparkPath(values: (number | null)[]): { line: string; area: string } | null {
  const points = values
    .map((value, index) => ({ value, index }))
    .filter((p): p is { value: number; index: number } => p.value !== null)
  if (points.length < 2) return null
  const min = Math.min(...points.map((p) => p.value))
  const max = Math.max(...points.map((p) => p.value))
  const span = max - min || 1
  const x = (index: number) => (index / (values.length - 1)) * 260
  const y = (value: number) => 60 - ((value - min) / span) * 46
  const coords = points.map((p) => [x(p.index), y(p.value)] as const)
  let line = `M${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[Math.min(coords.length - 1, i + 2)]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    line += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  const last = coords[coords.length - 1]
  const area = `${line} L${last[0].toFixed(1)} 74 L${coords[0][0].toFixed(1)} 74 Z`
  return { line, area }
}

function Sparkline({ values, stroke }: { values: (number | null)[]; stroke: string }) {
  const path = useMemo(() => sparkPath(values), [values])
  const t = useT()
  if (!path) return <div className={styles.sparkEmpty}>{t('track.spark.empty')}</div>
  return (
    <svg viewBox="0 0 260 74" preserveAspectRatio="none" className={styles.spark} aria-hidden="true">
      <path d={path.area} fill={stroke} opacity=".16" />
      <path d={path.line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const PERIOD_OPTIONS: {
  value: PublicStats['period']
  labelKey: TranslationKey
  headingKey: TranslationKey
}[] = [
  { value: '30d', labelKey: 'period.thisMonth', headingKey: 'track.perf.heading.30d' },
  { value: '90d', labelKey: 'period.last3', headingKey: 'track.perf.heading.90d' },
  { value: 'all', labelKey: 'common.all', headingKey: 'track.perf.heading.all' },
]

function PerfDelta({
  positive,
  children,
  down,
}: {
  positive: boolean
  down?: boolean
  children: ReactNode
}) {
  return (
    <div className={`${styles.perfDelta} ${positive ? '' : styles.perfDeltaMuted}`}>
      <DeltaArrow down={down} />
      {children}
    </div>
  )
}

function PerformanceCard({
  stats,
  period,
  onPeriodChange,
}: {
  stats: PublicStats | undefined
  period: PublicStats['period']
  onPeriodChange: (period: PublicStats['period']) => void
}) {
  const t = useT()
  const { locale } = useLocale()
  const headingKey =
    PERIOD_OPTIONS.find((option) => option.value === period)?.headingKey ??
    'track.perf.heading.30d'
  const resolvedDelta = stats?.resolved_delta_pct ?? null
  const avgDelta = stats?.avg_resolution_delta_days ?? null
  const satDelta = stats?.satisfaction_delta ?? null
  return (
    <div className={styles.bottomCard}>
      <div className={styles.perfHead}>
        <div className={styles.perfHeadMain}>
          <div className={styles.cardEyebrow}>{t('track.perf.eyebrow')}</div>
          <div className={styles.cardHeading}>{t(headingKey)}</div>
        </div>
        <div className={styles.perfSelectWrap}>
          <select
            className={styles.perfSelect}
            value={period}
            onChange={(event) => onPeriodChange(event.target.value as PublicStats['period'])}
            aria-label={t('track.perf.periodAria')}
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
          <span className={styles.perfCaret}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </div>
      </div>
      <div className={styles.perfCols}>
        <div className={styles.perfCol}>
          <span className={`${styles.perfIcon} ${styles.perfIconGreen}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <div className={styles.perfValue}>
            {stats ? (
              <CountUp value={stats.resolved_count} format={(v) => formatInt(v, locale)} />
            ) : (
              '—'
            )}
          </div>
          <div className={styles.perfLabel}>{t('track.perf.resolved')}</div>
          {resolvedDelta !== null && resolvedDelta !== 0 && (
            <PerfDelta positive={resolvedDelta > 0} down={resolvedDelta < 0}>
              %{Math.abs(resolvedDelta)}{' '}
              {resolvedDelta > 0 ? t('track.delta.increase') : t('track.delta.decrease')}
            </PerfDelta>
          )}
        </div>
        <div className={styles.perfCol}>
          <span className={`${styles.perfIcon} ${styles.perfIconTeal}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {ClockPaths}
            </svg>
          </span>
          <div className={styles.perfValue}>
            {stats?.avg_resolution_days == null ? (
              '—'
            ) : (
              <>
                <CountUp
                  value={stats.avg_resolution_days}
                  format={(v) => formatOneDecimal(v, locale)}
                />
                <span className={styles.perfUnit}> {t('common.days')}</span>
              </>
            )}
          </div>
          <div className={styles.perfLabel}>{t('track.perf.avgTime')}</div>
          {avgDelta !== null && avgDelta !== 0 && (
            <PerfDelta positive={avgDelta < 0} down={avgDelta > 0}>
              {formatOneDecimal(Math.abs(avgDelta), locale)} {t('common.days')}{' '}
              {avgDelta < 0 ? t('track.delta.improve') : t('track.delta.slowdown')}
            </PerfDelta>
          )}
        </div>
        <div className={styles.perfCol}>
          <span className={`${styles.perfIcon} ${styles.perfIconGreen}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {CheckPath}
            </svg>
          </span>
          <div className={styles.perfValue}>
            {stats?.satisfaction_avg == null ? (
              '—'
            ) : (
              <>
                <CountUp
                  value={stats.satisfaction_avg}
                  format={(v) => formatOneDecimal(v, locale)}
                />
                <span className={styles.perfUnit}>/5</span>
              </>
            )}
          </div>
          <div className={styles.perfLabel}>{t('track.perf.satisfaction')}</div>
          {satDelta !== null && satDelta !== 0 ? (
            <PerfDelta positive={satDelta > 0} down={satDelta < 0}>
              {formatOneDecimal(Math.abs(satDelta), locale)} {t('track.points')}{' '}
              {satDelta > 0 ? t('track.delta.increase') : t('track.delta.drop')}
            </PerfDelta>
          ) : stats && stats.satisfaction_count > 0 ? (
            <div className={`${styles.perfDelta} ${styles.perfDeltaMuted}`}>
              {t('track.perf.reviews', { n: stats.satisfaction_count })}
            </div>
          ) : null}
        </div>
      </div>
      <div className={styles.sparkGrid}>
        <Sparkline values={stats?.weekly_resolved ?? []} stroke="var(--chart-green)" />
        <Sparkline values={stats?.weekly_avg_days ?? []} stroke="var(--brand-400)" />
      </div>
    </div>
  )
}

export function TrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [input, setInput] = useState(() => searchParams.get('ref') ?? '')
  const [submittedRef, setSubmittedRef] = useState(() => searchParams.get('ref') ?? '')
  const [period, setPeriod] = useState<PublicStats['period']>('30d')
  const t = useT()
  const { locale } = useLocale()

  const tracking = useTracking(submittedRef)
  const { data: stats } = usePublicStats(period)

  const timeline = useMemo(
    () => (tracking.data ? buildTimeline(tracking.data, t, locale) : []),
    [tracking.data, t, locale],
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = input.trim()
    if (!value) return
    if (value === submittedRef) {
      void tracking.refetch()
    } else {
      setSubmittedRef(value)
    }
    setSearchParams({ ref: value }, { replace: true })
  }

  const result = tracking.data
  const metaLine = result
    ? [result.category_slug ? categoryLabel(result.category_slug, locale) : null]
        .filter(Boolean)
        .join(' · ')
    : ''

  return (
    <AppShell title={t('track.pageTitle')}>
      <div data-screen-label="Şikayet Takibi">
        <section className={styles.intro}>
          <h1 className={styles.pageTitle}>{t('track.pageTitle')}</h1>
          <p className={styles.pageSub}>{t('track.pageSub')}</p>
        </section>

        <section className={`rg2 ${styles.queryGrid}`}>
          <div className={styles.queryCard}>
            <form onSubmit={submit}>
              <label className={styles.queryLabel} htmlFor="trk-input">
                {t('track.queryLabel')}
              </label>
              <div className={styles.queryRow}>
                <input
                  id="trk-input"
                  type="text"
                  placeholder="ŞKT - 2026 - ____"
                  className={styles.queryInput}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                />
                <button type="submit" className={`spring ${styles.queryBtn}`}>
                  {t('track.queryBtn')}
                </button>
              </div>
            </form>
            <div className={styles.queryHint}>{t('track.queryHint')}</div>
            {tracking.isLoading && <div className={styles.queryLoading}>{t('track.querying')}</div>}
            {tracking.isError && (
              <div className={styles.queryError} role="alert">
                {apiErrorMessage(tracking.error, t('track.queryError'))}
              </div>
            )}
            {result && (
              <div className={`pop ${styles.popBox}`}>
                <span className={styles.popIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    {CheckPath}
                  </svg>
                </span>
                <div className={styles.popMain}>
                  <div className={styles.popRef}>{result.reference}</div>
                  <div className={styles.popTitle}>
                    {result.masked_text
                      ? `${result.masked_text} — ${statusLabel(result.status, locale)}`
                      : t('track.assessing')}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className={styles.helpCard}>
            <div aria-hidden="true" className={styles.helpGlow} />
            <div className={styles.helpBody}>
              <div className={styles.helpMain}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.9)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={styles.helpSendIcon}>
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
                <div className={styles.helpEyebrow}>{t('track.help.eyebrow')}</div>
                <div className={styles.helpTitle}>{t('track.help.title')}</div>
                <div className={styles.helpText}>{t('track.help.text')}</div>
              </div>
              <div className={styles.helpPhone}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.92)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 11.5a16 16 0 0 0 6 6l1-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
                </svg>
                <div className={styles.helpPhoneMeta}>
                  <div className={styles.helpPhoneLabel}>{t('track.help.centerLabel')}</div>
                  <div className={styles.helpPhoneNumber}>153</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {result && (
          <section className={`pop ${styles.historyCard}`}>
            <div className={styles.cardEyebrow}>{t('track.history.eyebrow')}</div>
            <div className={styles.cardHeading}>{result.reference}</div>
            {metaLine && (
              <div
                className={styles.historyMeta}
                style={
                  result.category_slug
                    ? { color: CATEGORY_VISUALS[result.category_slug].ink }
                    : undefined
                }
              >
                {metaLine}
              </div>
            )}
            <p className={styles.historyText}>
              {result.masked_text ?? t('track.history.assessing')}
            </p>
            <Timeline rows={timeline} />
          </section>
        )}

        <StageExplainer />

        <section className={`rg2 ${styles.bottomGrid}`}>
          <RecentlyResolvedCard stats={stats} />
          <PerformanceCard stats={stats} period={period} onPeriodChange={setPeriod} />
        </section>
      </div>
    </AppShell>
  )
}
