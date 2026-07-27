import { useState, type ReactNode } from 'react'

import { useStaffStats } from '../../api/staff'
import { usePublicStats } from '../../api/stats'
import type { StaffStats } from '../../api/types'
import { formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import { categoryBySlug, priorityBySlug } from '../../domain/taxonomy'
import { CATEGORY_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import { PERIOD_LABELS, PrintableSummary } from './PrintableSummary'
import {
  durationDeltaCopy,
  openDeltaCopy,
  resolvedDeltaCopy,
  type DeltaCopy,
  type DeltaTone,
} from './deltaCopy'
import styles from './ReportsTab.module.css'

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

/**
 * Raporlar: 30-day KPI cards, open-complaint category bars, the urgency
 * split stacked bar and the citizen satisfaction card — all from the
 * staff/public stats endpoints (real ratings per the 2026-07-13 decision).
 */
export function ReportsTab() {
  const { data: stats, isLoading: statsLoading, isError: statsError } = useStaffStats('30d')
  const { data: pub, isLoading: pubLoading, isError: pubError } = usePublicStats('30d')
  const loading = statsLoading || pubLoading

  const categories = stats?.category_counts ?? []
  const maxCount = Math.max(1, ...categories.map((row) => row.count))

  const split = stats?.priority_split ?? []
  const splitTotal = split.reduce((sum, row) => sum + row.count, 0)
  const splitAria = `Aciliyet dağılımı: ${split
    .map((row) => `${priorityBySlug[row.priority_slug].label} %${row.pct}`)
    .join(', ')}`

  const rating = pub?.satisfaction_avg ?? null
  const starCount = rating !== null ? Math.round(rating) : 0

  const [summaryPeriod, setSummaryPeriod] = useState<StaffStats['period']>('30d')

  return (
    <main className={`tabpane ${styles.root}`}>
      <div className={styles.summaryBar}>
        <span className={styles.summaryTitle}>Dönemsel özet</span>
        <select
          className={styles.summarySelect}
          value={summaryPeriod}
          onChange={(event) =>
            setSummaryPeriod(event.target.value as StaffStats['period'])
          }
          aria-label="Özet dönemi"
        >
          {(['30d', '90d', 'all'] as const).map((value) => (
            <option key={value} value={value}>
              {PERIOD_LABELS[value]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={styles.pdfBtn}
          onClick={() => window.print()}
        >
          PDF olarak indir
        </button>
      </div>
      <PrintableSummary period={summaryPeriod} />
      {(statsError || pubError) && (
        <p className={styles.loadError} role="alert">
          Rapor verileri yüklenemedi. Bağlantınızı kontrol edin; sayfa otomatik
          olarak yeniden dener.
        </p>
      )}
      <div className={`rg4 ${styles.kpiGrid}`}>
        <KpiCard
          label="Açık şikayet"
          value={stats ? formatInt(stats.open_count) : '—'}
          delta={openDeltaCopy(stats?.open_delta_pct ?? null)}
        />
        <KpiCard
          label="Ort. çözüm süresi"
          value={
            stats?.avg_resolution_days != null
              ? formatOneDecimal(stats.avg_resolution_days)
              : '—'
          }
          unit="gün"
          delta={durationDeltaCopy(stats?.avg_resolution_delta_days ?? null)}
        />
        <KpiCard
          label="Bu ay çözülen"
          value={stats ? formatInt(stats.resolved_count) : '—'}
          delta={resolvedDeltaCopy(stats?.resolved_delta_pct ?? null)}
        />
        <KpiCard
          label="Kritik bekleyen"
          value={stats ? formatInt(stats.critical_pending) : '—'}
          delta={{ tone: 'bad', text: 'Hedef: 0 — anlık takip' }}
        />
      </div>

      <div className={`rg2 ${styles.grid}`}>
        <div className={styles.card}>
          <div className={styles.cardTitle}>
            Kategori dağılımı <span className={styles.cardTitleNote}>— açık şikayetler</span>
          </div>
          <div className={styles.catRows}>
            {categories.map((row) => (
              <div key={row.category_slug} className={styles.catRow}>
                <span
                  className={styles.catLabel}
                  style={{ color: CATEGORY_VISUALS[row.category_slug].ink }}
                >
                  {categoryBySlug[row.category_slug].label}
                </span>
                <div className={styles.catTrack}>
                  <div
                    className={styles.catFill}
                    style={{
                      width: `${Math.round((row.count / maxCount) * 100)}%`,
                      background: CATEGORY_VISUALS[row.category_slug].accent,
                    }}
                  />
                </div>
                <span className={styles.catCount}>{row.count}</span>
              </div>
            ))}
            {categories.length === 0 && (
              <div className={styles.emptyNote} role={loading ? 'status' : undefined}>
                {loading ? 'Yükleniyor…' : 'Sınıflandırılmış açık şikayet bulunmuyor.'}
              </div>
            )}
          </div>
        </div>

        <div className={styles.sideColumn}>
          <div className={styles.card}>
            <div className={styles.cardTitle}>Aciliyet dağılımı</div>
            {splitTotal > 0 ? (
              <>
                <div className={styles.splitBar} role="img" aria-label={splitAria}>
                  {split.map((row) => (
                    <div
                      key={row.priority_slug}
                      style={{
                        width: `${row.pct}%`,
                        background: URGENCY_VISUALS[row.priority_slug].pin,
                      }}
                      title={priorityBySlug[row.priority_slug].label}
                    />
                  ))}
                </div>
                <div className={styles.splitLegend}>
                  {split.map((row) => (
                    <span key={row.priority_slug} className={styles.splitLegendItem}>
                      <span
                        className={styles.splitSwatch}
                        style={{ background: URGENCY_VISUALS[row.priority_slug].pin }}
                        aria-hidden="true"
                      />
                      {priorityBySlug[row.priority_slug].label} %{row.pct}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div className={styles.emptyNote} role={loading ? 'status' : undefined}>
                {loading ? 'Yükleniyor…' : 'Sınıflandırılmış açık şikayet bulunmuyor.'}
              </div>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardTitle}>Vatandaş memnuniyeti</div>
            {rating !== null ? (
              <>
                <div className={styles.satRow}>
                  <span className={styles.satValue}>
                    {formatOneDecimal(rating)}
                    <span className={styles.satOutOf}>/5</span>
                  </span>
                  <span className={styles.satStars} aria-hidden="true">
                    {'★'.repeat(starCount)}
                    {'☆'.repeat(5 - starCount)}
                  </span>
                </div>
                <div className={styles.satCaption}>
                  {pub!.satisfaction_count} geri bildirim · çözülenlerin %
                  {pub!.rated_share_pct ?? 0}'i puanlandı
                </div>
              </>
            ) : (
              <div className={styles.emptyNote} role={loading ? 'status' : undefined}>
                {loading ? 'Yükleniyor…' : 'Son 30 günde puanlanan çözüm yok.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
