import { createPortal } from 'react-dom'

import { useStaffStats } from '../../api/staff'
import { usePublicStats } from '../../api/stats'
import type { StaffStats } from '../../api/types'
import { formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  categoryByDepartment,
  categoryLabel,
  categoryLabelByDepartment,
  priorityLabel,
  statusLabel,
} from '../../domain/taxonomy'
import { CATEGORY_VISUALS, STATUS_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'
import type { TranslationKey } from '../../i18n/dictionaries/tr'
import { useLocale, useT } from '../../i18n/LocaleContext'

/** Period → translation key; resolve with the active `t` for a localized label. */
export const PERIOD_KEY: Record<StaffStats['period'], TranslationKey> = {
  '30d': 'rep.period.30d',
  '90d': 'rep.period.90d',
  all: 'rep.period.all',
}

const DATE_LOCALE: Record<'tr' | 'en', string> = { tr: 'tr-TR', en: 'en-GB' }

const cell: React.CSSProperties = {
  padding: '7px 10px',
  borderBottom: '1px solid #e2e7e2',
  fontSize: 12.5,
  color: '#26313b',
}

/**
 * Print-only period summary rendered into a body-level portal (class
 * `report-print`). On screen it is display:none; the global @media print
 * rules in base.css hide the live app and show only this document, so
 * "PDF olarak indir" (window.print → Save as PDF) yields a clean one-pager.
 * Follows the active UI locale so the PDF matches the on-screen language.
 */
export function PrintableSummary({ period }: { period: StaffStats['period'] }) {
  const t = useT()
  const { locale } = useLocale()
  const { data: stats } = useStaffStats(period)
  const { data: pub } = usePublicStats(period)

  const generatedAt = new Date().toLocaleString(DATE_LOCALE[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const periodLabel = t(PERIOD_KEY[period])
  const pct = (n: number) => t('common.pct', { n })

  const categories = stats?.category_counts ?? []
  const maxCount = Math.max(1, ...categories.map((row) => row.count))
  const split = stats?.priority_split ?? []

  const rates = stats?.department_rates ?? []
  const totalAll = rates.reduce((sum, r) => sum + r.total, 0)
  const resolvedAll = rates.reduce((sum, r) => sum + r.resolved, 0)
  const overallRate = totalAll > 0 ? Math.round((resolvedAll / totalAll) * 100) : null
  const rating = pub?.satisfaction_avg ?? null

  const coverStats: { value: string; label: string }[] = [
    { value: stats ? formatInt(stats.open_count, locale) : '—', label: t('rep.pdf.statOpen') },
    {
      value: overallRate != null ? pct(overallRate) : '—',
      label: t('rep.pdf.statRate'),
    },
    {
      value: rating != null ? `${formatOneDecimal(rating, locale)}/5` : '—',
      label: t('rep.pdf.statSatisfaction'),
    },
  ]

  // Geometric cover art (its own composition, distinct from the two screen
  // backdrops): a corner dot grid over diagonal blocks + concentric rings.
  const coverDots = []
  for (let c = 0; c < 6; c++) {
    for (let r = 0; r < 4; r++) {
      coverDots.push(<circle key={`${c}-${r}`} cx={40 + c * 26} cy={40 + r * 26} r="3" />)
    }
  }

  const kpis: { label: string; value: string; unit?: string }[] = [
    { label: t('rep.kpi.open'), value: stats ? formatInt(stats.open_count, locale) : '—' },
    {
      label: t('rep.kpi.avgTime'),
      value:
        stats?.avg_resolution_days != null
          ? formatOneDecimal(stats.avg_resolution_days, locale)
          : '—',
      unit: t('common.days'),
    },
    {
      label: t('rep.kpi.resolvedPeriod'),
      value: stats ? formatInt(stats.resolved_count, locale) : '—',
    },
    { label: t('rep.kpi.critical'), value: stats ? formatInt(stats.critical_pending, locale) : '—' },
  ]

  return createPortal(
    <div
      className="report-print"
      style={{
        font: "400 13px/1.5 'Hanken Grotesk', sans-serif",
        color: '#26313b',
        background: '#fff',
        padding: '4px 2px',
      }}
    >
      {/* Full-bleed cover page — teal gradient + Istanbul skyline */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          margin: '-4px -2px 0',
          padding: '58px 48px 0',
          minHeight: '9.3in',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #40707e 0%, #376472 55%, #2e5462 100%)',
          color: '#f4f7f5',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
          breakAfter: 'page',
          pageBreakAfter: 'always',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ font: "700 12px 'IBM Plex Mono', monospace", letterSpacing: 3, color: '#cdebb6' }}>
            ŞEHİR MASASI · İBB · İSTANBUL
          </div>
          <h1
            style={{
              margin: '20px 0 0',
              font: "800 58px/1.02 'Bricolage Grotesque', sans-serif",
              letterSpacing: -1.5,
            }}
          >
            {t('rep.pdf.coverTitleTop')}
            <br />
            {t('rep.pdf.coverTitleBottom')}
          </h1>
          <div style={{ marginTop: 18, fontSize: 15, color: 'rgba(244,247,245,0.85)' }}>
            {t('rep.pdf.generated', { period: periodLabel, at: generatedAt })}
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: 'auto',
            marginBottom: 150,
            display: 'flex',
            gap: 56,
          }}
        >
          {coverStats.map((stat) => (
            <div key={stat.label}>
              <div style={{ font: "800 40px 'Bricolage Grotesque', sans-serif", letterSpacing: -1 }}>
                {stat.value}
              </div>
              <div
                style={{
                  marginTop: 4,
                  font: "600 11px 'IBM Plex Mono', monospace",
                  letterSpacing: 0.8,
                  textTransform: 'uppercase',
                  color: '#cdebb6',
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 900 1200"
          preserveAspectRatio="xMidYMid slice"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* diagonal blocks from the top-right */}
          <polygon points="560,-20 940,-20 940,900 720,900" fill="#cdebb6" opacity="0.1" />
          <polygon points="690,-20 760,-20 940,760 870,760" fill="#cdebb6" opacity="0.07" />
          {/* concentric rings anchored bottom-right */}
          <g fill="none" stroke="#cdebb6">
            <circle cx="840" cy="1150" r="360" strokeOpacity="0.18" strokeWidth="2" />
            <circle cx="840" cy="1150" r="270" strokeOpacity="0.12" strokeWidth="2" />
            <circle cx="840" cy="1150" r="180" strokeOpacity="0.08" strokeWidth="2" />
          </g>
          {/* corner dot grid */}
          <g fill="#cdebb6" opacity="0.34">
            {coverDots}
          </g>
        </svg>
      </section>

      <header style={{ borderBottom: '2px solid #4d7298', paddingBottom: 12, marginBottom: 18 }}>
        <div style={{ font: "700 11px 'IBM Plex Mono', monospace", letterSpacing: 1, color: '#4d7298' }}>
          ŞEHİR MASASI · İBB
        </div>
        <h1 style={{ margin: '6px 0 4px', font: "700 24px 'Bricolage Grotesque', sans-serif", color: '#26313b' }}>
          {t('rep.pdf.summaryTitle')}
        </h1>
        <div style={{ fontSize: 12.5, color: '#5b6870' }}>
          {t('rep.pdf.generated', { period: periodLabel, at: generatedAt })}
        </div>
      </header>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12,
          marginBottom: 22,
        }}
      >
        {kpis.map((kpi) => (
          <div key={kpi.label} style={{ border: '1px solid #e2e7e2', borderRadius: 10, padding: '12px 14px' }}>
            <div style={{ fontSize: 11.5, color: '#5b6870', marginBottom: 4 }}>{kpi.label}</div>
            <div style={{ font: "700 24px 'Bricolage Grotesque', sans-serif" }}>
              {kpi.value}
              {kpi.unit && <span style={{ fontSize: 13, fontWeight: 500 }}> {kpi.unit}</span>}
            </div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          {t('rep.pdf.catDist')}{' '}
          <span style={{ fontWeight: 400, color: '#5b6870' }}>— {t('rep.note.open')}</span>
        </h2>
        {categories.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {categories.map((row) => (
                <tr key={row.category_slug}>
                  <td style={{ ...cell, width: 190 }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: CATEGORY_VISUALS[row.category_slug].accent,
                        marginRight: 8,
                      }}
                    />
                    {categoryLabel(row.category_slug, locale)}
                  </td>
                  <td style={{ ...cell, width: '60%' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        height: 9,
                        borderRadius: 5,
                        background: CATEGORY_VISUALS[row.category_slug].accent,
                        width: `${Math.round((row.count / maxCount) * 100)}%`,
                        minWidth: 6,
                        verticalAlign: 'middle',
                      }}
                    />
                  </td>
                  <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ fontSize: 12.5, color: '#5b6870' }}>{t('rep.empty.classifiedOpen')}</div>
        )}
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          {t('rep.pdf.urgDist')}{' '}
          <span style={{ fontWeight: 400, color: '#5b6870' }}>— {t('rep.note.open')}</span>
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {split.map((row) => (
              <tr key={row.priority_slug}>
                <td style={{ ...cell, width: 190 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: URGENCY_VISUALS[row.priority_slug].pin,
                      marginRight: 8,
                    }}
                  />
                  {priorityLabel(row.priority_slug, locale)}
                </td>
                <td style={{ ...cell }}>{pct(row.pct)}</td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          {t('rep.pdf.statusDist')}{' '}
          <span style={{ fontWeight: 400, color: '#5b6870' }}>— {t('rep.note.all')}</span>
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {(stats?.status_counts ?? []).map((row) => (
              <tr key={row.status_slug}>
                <td style={{ ...cell, width: 190 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: STATUS_VISUALS[row.status_slug].dot,
                      marginRight: 8,
                    }}
                  />
                  {statusLabel(row.status_slug, locale)}
                </td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          {t('rep.sec.perf.title')}{' '}
          <span style={{ fontWeight: 400, color: '#5b6870' }}>— {t('rep.sec.perf.note')}</span>
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {[
                t('rep.perf.thCategory'),
                t('rep.perf.thTotal'),
                t('rep.perf.thResolved'),
                t('rep.perf.thRateShort'),
              ].map((h, i) => (
                <th
                  key={h}
                  style={{ ...cell, textAlign: i === 0 ? 'left' : 'right', fontSize: 11, color: '#5b6870' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(stats?.department_rates ?? []).map((row) => {
              const category = categoryByDepartment[row.department_slug]
              return (
                <tr key={row.department_slug}>
                  <td style={{ ...cell }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: CATEGORY_VISUALS[category.slug].accent,
                        marginRight: 8,
                      }}
                    />
                    {categoryLabelByDepartment(row.department_slug, locale)}
                  </td>
                  <td style={{ ...cell, textAlign: 'right' }}>{row.total}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{row.resolved}</td>
                  <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{pct(row.rate_pct)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          {t('rep.sat.title')}
        </h2>
        {pub?.satisfaction_avg != null ? (
          <div style={{ fontSize: 13 }}>
            <strong style={{ fontSize: 20 }}>{formatOneDecimal(pub.satisfaction_avg, locale)}</strong>
            <span style={{ color: '#5b6870' }}> / 5</span> ·{' '}
            {t('rep.sat.caption', { count: pub.satisfaction_count, pct: pub.rated_share_pct ?? 0 })}
            <span style={{ color: '#5b6870' }}>
              {' '}
              ({(stats?.rating_distribution ?? [])
                .slice()
                .reverse()
                .map((r) => `${r.rating}★: ${r.count}`)
                .join(' · ')})
            </span>
          </div>
        ) : (
          <div style={{ fontSize: 12.5, color: '#5b6870' }}>{t('rep.sat.empty')}</div>
        )}
      </section>

      {(pub?.recently_resolved.length ?? 0) > 0 && (
        <section style={{ marginBottom: 8 }}>
          <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
            {t('rep.recent.title')}
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {(pub?.recently_resolved ?? []).map((row, index) => (
                <tr key={index}>
                  <td style={{ ...cell, fontSize: 11.5 }}>{row.masked_text}</td>
                  <td style={{ ...cell, whiteSpace: 'nowrap', fontSize: 11.5 }}>
                    {row.department_slug
                      ? categoryLabelByDepartment(row.department_slug, locale)
                      : '—'}
                  </td>
                  <td style={{ ...cell, whiteSpace: 'nowrap', textAlign: 'right', fontSize: 11.5 }}>
                    {formatOneDecimal(row.duration_days, locale)} {t('common.days')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <footer style={{ marginTop: 20, paddingTop: 10, borderTop: '1px solid #e2e7e2', fontSize: 11, color: '#8a949b' }}>
        {t('rep.pdf.footer', { at: generatedAt })}
      </footer>
    </div>,
    document.body,
  )
}
