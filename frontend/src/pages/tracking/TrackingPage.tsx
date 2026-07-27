import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { apiErrorMessage } from '../../api/client'
import { usePublicStats } from '../../api/stats'
import { useTracking } from '../../api/tracking'
import type { PublicStats, Tracking, TrackingStep } from '../../api/types'
import { AppShell } from '../../components/layout/AppShell'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  categoryBySlug,
  categoryByDepartment,
  statusBySlug,
  type StatusSlug,
} from '../../domain/taxonomy'
import { CATEGORY_VISUALS } from '../../domain/visuals'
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
function buildTimeline(tracking: Tracking): TimelineRow[] {
  const { steps, status } = tracking
  const createdAt = latestStepAt(steps, 'alindi') ?? tracking.created_at
  const islemdeAt = latestStepAt(steps, 'islemde')
  const cozulduAt = latestStepAt(steps, 'cozuldu')

  if (status === 'reddedildi') {
    const rejectedAt = latestStepAt(steps, 'reddedildi')
    const rows: TimelineRow[] = [
      {
        key: 'alindi',
        title: 'Alındı',
        state: 'done',
        desc: `${fmtDayTime(createdAt)} — şikayetiniz kaydedildi ve değerlendirmeye alındı.`,
      },
    ]
    if (islemdeAt) {
      rows.push({
        key: 'islemde',
        title: 'İşlemde',
        state: 'done',
        desc: `${fmtDayTime(islemdeAt)} — ilgili müdürlüğe yönlendirildi.`,
      })
    }
    rows.push({
      key: 'reddedildi',
      title: 'Reddedildi',
      state: 'done',
      rejected: true,
      desc: `${rejectedAt ? `${fmtDayTime(rejectedAt)} — ` : ''}şikayetiniz değerlendirme sonucunda uygun bulunmadı.`,
    })
    return rows
  }

  const currentOrder = status === 'alindi' ? 1 : status === 'islemde' ? 2 : 3
  const rows: TimelineRow[] = [
    {
      key: 'alindi',
      title: 'Alındı',
      state: currentOrder > 1 ? 'done' : 'active',
      desc: `${fmtDayTime(createdAt)} — şikayetiniz kaydedildi ve değerlendirmeye alındı.`,
    },
    {
      key: 'islemde',
      title: 'İşlemde',
      state: currentOrder > 2 ? 'done' : currentOrder === 2 ? 'active' : 'todo',
      desc:
        currentOrder > 2
          ? `${islemdeAt ? `${fmtDayTime(islemdeAt)} — ` : ''}ilgili müdürlüğe yönlendirildi, ekip görevlendirildi.`
          : currentOrder === 2
            ? `${islemdeAt ? `${fmtDayTime(islemdeAt)} — ` : ''}ilgili müdürlüğe yönlendirildi, ekip planlaması yapılıyor.`
            : 'İlgili müdürlüğe yönlendirilecek.',
    },
    {
      key: 'cozuldu',
      title: 'Çözüldü',
      state: currentOrder === 3 ? 'done' : 'todo',
      desc:
        currentOrder === 3
          ? `${cozulduAt ? `${fmtDayTime(cozulduAt)} — ` : ''}sorun giderildi.`
          : 'Çözüm tamamlandığında bildirimle haberdar olacaksınız.',
    },
  ]
  if (status === 'kapatildi') {
    const closedAt = latestStepAt(steps, 'kapatildi')
    rows.push({
      key: 'kapatildi',
      title: 'Kapatıldı',
      state: 'done',
      desc: `${closedAt ? `${fmtDayTime(closedAt)} — ` : ''}şikayet kapatıldı.`,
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
    title: 'Alındı',
    desc: 'Bildiriminiz kaydedildi ve değerlendirmeye alındı.',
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
    title: 'İşlemde',
    desc: 'İlgili müdürlüğe yönlendirildi, ekip planlanıyor.',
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
    title: 'Çözüldü',
    desc: 'Sorun giderildi; bildirimle bilgilendirileceksiniz.',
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
    title: 'Kapatıldı',
    desc: 'Şikayetiniz tamamlandı.',
    card: styles.stageLast,
    dot: styles.stageDot4,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
]

function StageExplainer() {
  return (
    <section className={styles.stagesCard}>
      <div className={styles.cardEyebrow}>Durum aşamaları</div>
      <div className={styles.cardHeading}>Şikayetiniz nasıl ilerler?</div>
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
              <div className={styles.stageTitle}>{stage.title}</div>
              <div className={styles.stageDesc}>{stage.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** "2 gün" chips; sub-day resolutions read "aynı gün". */
function fmtDurationDays(days: number): string {
  return days < 1 ? 'aynı gün' : `${Math.round(days)} gün`
}

const RECENT_COLLAPSED_COUNT = 3

function RecentlyResolvedCard({ stats }: { stats: PublicStats | undefined }) {
  const [expanded, setExpanded] = useState(false)
  const items = stats?.recently_resolved ?? []
  const visible = expanded ? items : items.slice(0, RECENT_COLLAPSED_COUNT)
  return (
    <div className={styles.bottomCard}>
      <div className={styles.cardEyebrow}>Son çözülenler</div>
      <div className={styles.cardHeading}>Yakın zamanda çözüldü</div>
      {items.length === 0 ? (
        <div className={styles.recentEmpty}>Çözülen şikayetler burada listelenecek.</div>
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
                      {categoryByDepartment[item.department_slug].label}
                    </span>
                  )}
                </span>
              </span>
              <span className={styles.recentDays}>{fmtDurationDays(item.duration_days)}</span>
            </div>
          ))}
        </div>
      )}
      {items.length > RECENT_COLLAPSED_COUNT && (
        <button className={styles.recentToggle} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Daha az göster' : 'Tüm çözülenleri gör'}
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
  if (!path) return <div className={styles.sparkEmpty}>Haftalık veri birikiyor</div>
  return (
    <svg viewBox="0 0 260 74" preserveAspectRatio="none" className={styles.spark} aria-hidden="true">
      <path d={path.area} fill={stroke} opacity=".16" />
      <path d={path.line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const PERIOD_OPTIONS: { value: PublicStats['period']; label: string; heading: string }[] = [
  { value: '30d', label: 'Bu ay', heading: 'Bu ayın verileri' },
  { value: '90d', label: 'Son 3 ay', heading: 'Son 3 ayın verileri' },
  { value: 'all', label: 'Tümü', heading: 'Tüm zamanların verileri' },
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
  const heading =
    PERIOD_OPTIONS.find((option) => option.value === period)?.heading ?? 'Bu ayın verileri'
  const resolvedDelta = stats?.resolved_delta_pct ?? null
  const avgDelta = stats?.avg_resolution_delta_days ?? null
  const satDelta = stats?.satisfaction_delta ?? null
  return (
    <div className={styles.bottomCard}>
      <div className={styles.perfHead}>
        <div className={styles.perfHeadMain}>
          <div className={styles.cardEyebrow}>Performans Özeti</div>
          <div className={styles.cardHeading}>{heading}</div>
        </div>
        <div className={styles.perfSelectWrap}>
          <select
            className={styles.perfSelect}
            value={period}
            onChange={(event) => onPeriodChange(event.target.value as PublicStats['period'])}
            aria-label="Dönem seç"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
            {stats ? <CountUp value={stats.resolved_count} format={formatInt} /> : '—'}
          </div>
          <div className={styles.perfLabel}>Çözülen şikayet</div>
          {resolvedDelta !== null && resolvedDelta !== 0 && (
            <PerfDelta positive={resolvedDelta > 0} down={resolvedDelta < 0}>
              %{Math.abs(resolvedDelta)} {resolvedDelta > 0 ? 'artış' : 'azalış'}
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
                <CountUp value={stats.avg_resolution_days} format={formatOneDecimal} />
                <span className={styles.perfUnit}> gün</span>
              </>
            )}
          </div>
          <div className={styles.perfLabel}>Ortalama çözüm süresi</div>
          {avgDelta !== null && avgDelta !== 0 && (
            <PerfDelta positive={avgDelta < 0} down={avgDelta > 0}>
              {formatOneDecimal(Math.abs(avgDelta))} gün {avgDelta < 0 ? 'iyileşme' : 'yavaşlama'}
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
                <CountUp value={stats.satisfaction_avg} format={formatOneDecimal} />
                <span className={styles.perfUnit}>/5</span>
              </>
            )}
          </div>
          <div className={styles.perfLabel}>Memnuniyet puanı</div>
          {satDelta !== null && satDelta !== 0 ? (
            <PerfDelta positive={satDelta > 0} down={satDelta < 0}>
              {formatOneDecimal(Math.abs(satDelta))} puan {satDelta > 0 ? 'artış' : 'düşüş'}
            </PerfDelta>
          ) : stats && stats.satisfaction_count > 0 ? (
            <div className={`${styles.perfDelta} ${styles.perfDeltaMuted}`}>
              {stats.satisfaction_count} değerlendirme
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

  const tracking = useTracking(submittedRef)
  const { data: stats } = usePublicStats(period)

  const timeline = useMemo(
    () => (tracking.data ? buildTimeline(tracking.data) : []),
    [tracking.data],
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
    ? [result.category_slug ? categoryBySlug[result.category_slug].label : null]
        .filter(Boolean)
        .join(' · ')
    : ''

  return (
    <AppShell title="Şikayet Takibi">
      <div data-screen-label="Şikayet Takibi">
        <section className={styles.intro}>
          <h1 className={styles.pageTitle}>Şikayet Takibi</h1>
          <p className={styles.pageSub}>
            Takip numaranızla şikayetinizin hangi aşamada olduğunu anında görün.
          </p>
        </section>

        <section className={`rg2 ${styles.queryGrid}`}>
          <div className={styles.queryCard}>
            <form onSubmit={submit}>
              <label className={styles.queryLabel} htmlFor="trk-input">
                Takip numaranız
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
                  Sorgula
                </button>
              </div>
            </form>
            <div className={styles.queryHint}>
              Numaranızı ŞKT-2026-0001 biçiminde girin; şikayet gönderiminizin ardından
              ekranda ve bildirimlerinizde yer alır.
            </div>
            {tracking.isLoading && <div className={styles.queryLoading}>Sorgulanıyor…</div>}
            {tracking.isError && (
              <div className={styles.queryError} role="alert">
                {apiErrorMessage(
                  tracking.error,
                  'Sorgu sırasında bir hata oluştu, lütfen tekrar deneyin.',
                )}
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
                      ? `${result.masked_text} — ${statusBySlug[result.status].label}`
                      : 'Şikayetiniz değerlendiriliyor'}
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
                <div className={styles.helpEyebrow}>Takip numaranız yok mu?</div>
                <div className={styles.helpTitle}>
                  Şikayet numaranız gönderim sonrası ekranda ve bildirimlerinizde yer alır.
                </div>
                <div className={styles.helpText}>
                  Ulaşamıyorsanız 7/24 Çözüm Merkezi size yardımcı olur.
                </div>
              </div>
              <div className={styles.helpPhone}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.92)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.5 2.1L8 11.5a16 16 0 0 0 6 6l1-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2Z" />
                </svg>
                <div className={styles.helpPhoneMeta}>
                  <div className={styles.helpPhoneLabel}>ÇÖZÜM MERKEZİ</div>
                  <div className={styles.helpPhoneNumber}>153</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {result && (
          <section className={`pop ${styles.historyCard}`}>
            <div className={styles.cardEyebrow}>Durum geçmişi</div>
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
              {result.masked_text ??
                'Şikayetiniz değerlendiriliyor; özet, yapay zekâ analizi tamamlandığında burada görünecek.'}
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
