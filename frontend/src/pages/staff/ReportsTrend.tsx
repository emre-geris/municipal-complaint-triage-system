import { formatOneDecimal } from '../../components/ui/CountUp'
import { useLocale, useT } from '../../i18n/LocaleContext'
import styles from './ReportsTab.module.css'

const TREND_DATE_LOCALE: Record<'tr' | 'en', string> = { tr: 'tr-TR', en: 'en-GB' }

// Wide, flat viewBox so the full-width chart renders at a comfortable height
const W = 1000
const H = 210
const PAD = { top: 14, right: 46, bottom: 36, left: 36 }

const INCOMING = '#77A6B6'
const RESOLVED = '#6E9E45'
const AVG_LINE = '#C58A2A'

/**
 * Weekly trend (last 8 weeks): grouped incoming/resolved volume bars on the
 * left axis plus an average-resolution-days line on the right axis. Pure
 * inline SVG, matching the project's dependency-free charting approach.
 */
export function ReportsTrend({
  incoming,
  resolved,
  avgDays,
  loading,
}: {
  incoming: number[]
  resolved: number[]
  avgDays: (number | null)[]
  loading?: boolean
}) {
  const t = useT()
  const { locale } = useLocale()
  const n = Math.max(incoming.length, resolved.length, avgDays.length)
  if (n === 0) {
    return (
      <div className={styles.emptyNote} role={loading ? 'status' : undefined}>
        {loading ? t('common.loading') : t('rep.trend.empty')}
      </div>
    )
  }

  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const maxCount = Math.max(1, ...incoming, ...resolved)
  const maxAvg = Math.max(1, ...avgDays.map((d) => d ?? 0))
  const groupW = plotW / n
  const barW = Math.min(15, groupW * 0.3)
  const xCenter = (i: number) => PAD.left + groupW * i + groupW / 2
  const yCount = (v: number) => PAD.top + plotH - (v / maxCount) * plotH
  const yAvg = (v: number) => PAD.top + plotH - (v / maxAvg) * plotH

  const now = new Date()
  const weekLabel = (i: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (n - i) * 7)
    return d.toLocaleDateString(TREND_DATE_LOCALE[locale], { day: '2-digit', month: '2-digit' })
  }

  const linePoints = avgDays
    .map((d, i) => (d === null ? null : `${xCenter(i)},${yAvg(d)}`))
    .filter((p): p is string => p !== null)
    .join(' ')

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={styles.trendSvg}
        role="img"
        aria-label={t('rep.trend.aria', { inc: incoming.join(', '), res: resolved.join(', ') })}
      >
        {/* horizontal gridlines + left axis ticks */}
        {[0, 0.5, 1].map((tick) => {
          const y = PAD.top + plotH - tick * plotH
          return (
            <g key={tick}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} className={styles.trendGrid} />
              <text x={PAD.left - 8} y={y + 3} className={styles.trendAxisL} textAnchor="end">
                {Math.round(tick * maxCount)}
              </text>
              <text x={W - PAD.right + 8} y={y + 3} className={styles.trendAxisR} textAnchor="start">
                {formatOneDecimal(tick * maxAvg, locale)}
              </text>
            </g>
          )
        })}

        {/* grouped bars */}
        {incoming.map((_, i) => {
          const cx = xCenter(i)
          const inc = incoming[i] ?? 0
          const res = resolved[i] ?? 0
          return (
            <g key={i}>
              <rect
                x={cx - barW - 1}
                y={yCount(inc)}
                width={barW}
                height={PAD.top + plotH - yCount(inc)}
                rx={2}
                fill={INCOMING}
              />
              <rect
                x={cx + 1}
                y={yCount(res)}
                width={barW}
                height={PAD.top + plotH - yCount(res)}
                rx={2}
                fill={RESOLVED}
              />
              <text x={cx} y={H - PAD.bottom + 18} className={styles.trendXLabel} textAnchor="middle">
                {weekLabel(i)}
              </text>
            </g>
          )
        })}

        {/* average-resolution-days line */}
        {linePoints && (
          <polyline points={linePoints} fill="none" stroke={AVG_LINE} strokeWidth={2.2} />
        )}
        {avgDays.map((d, i) =>
          d === null ? null : (
            <circle key={i} cx={xCenter(i)} cy={yAvg(d)} r={3} fill={AVG_LINE} />
          ),
        )}
      </svg>

      <div className={styles.trendLegend}>
        <span className={styles.trendLegendItem}>
          <span className={styles.trendSwatch} style={{ background: INCOMING }} />{' '}
          {t('rep.trend.incoming')}
        </span>
        <span className={styles.trendLegendItem}>
          <span className={styles.trendSwatch} style={{ background: RESOLVED }} />{' '}
          {t('rep.trend.resolved')}
        </span>
        <span className={styles.trendLegendItem}>
          <span className={styles.trendLineSwatch} style={{ background: AVG_LINE }} />{' '}
          {t('rep.trend.avgLine')}
        </span>
      </div>
    </div>
  )
}
