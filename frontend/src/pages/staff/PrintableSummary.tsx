import { createPortal } from 'react-dom'

import { useStaffStats } from '../../api/staff'
import { usePublicStats } from '../../api/stats'
import type { StaffStats } from '../../api/types'
import { formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import {
  categoryByDepartment,
  categoryBySlug,
  priorityBySlug,
  statusBySlug,
} from '../../domain/taxonomy'
import { CATEGORY_VISUALS, STATUS_VISUALS, URGENCY_VISUALS } from '../../domain/visuals'

export const PERIOD_LABELS: Record<StaffStats['period'], string> = {
  '30d': 'Son 30 gün',
  '90d': 'Son 90 gün',
  all: 'Tüm zamanlar',
}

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
 */
export function PrintableSummary({ period }: { period: StaffStats['period'] }) {
  const { data: stats } = useStaffStats(period)
  const { data: pub } = usePublicStats(period)

  const generatedAt = new Date().toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const categories = stats?.category_counts ?? []
  const maxCount = Math.max(1, ...categories.map((row) => row.count))
  const split = stats?.priority_split ?? []

  const kpis: { label: string; value: string; unit?: string }[] = [
    { label: 'Açık şikayet', value: stats ? formatInt(stats.open_count) : '—' },
    {
      label: 'Ort. çözüm süresi',
      value:
        stats?.avg_resolution_days != null
          ? formatOneDecimal(stats.avg_resolution_days)
          : '—',
      unit: 'gün',
    },
    { label: 'Bu dönem çözülen', value: stats ? formatInt(stats.resolved_count) : '—' },
    { label: 'Kritik bekleyen', value: stats ? formatInt(stats.critical_pending) : '—' },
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
      <header style={{ borderBottom: '2px solid #4d7298', paddingBottom: 12, marginBottom: 18 }}>
        <div style={{ font: "700 11px 'IBM Plex Mono', monospace", letterSpacing: 1, color: '#4d7298' }}>
          ŞEHİR MASASI · İBB
        </div>
        <h1 style={{ margin: '6px 0 4px', font: "700 24px 'Bricolage Grotesque', sans-serif", color: '#26313b' }}>
          Şikayet Dönemsel Özeti
        </h1>
        <div style={{ fontSize: 12.5, color: '#5b6870' }}>
          {PERIOD_LABELS[period]} · Oluşturma: {generatedAt}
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
          Kategori Dağılımı <span style={{ fontWeight: 400, color: '#5b6870' }}>— açık şikayetler</span>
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
                    {categoryBySlug[row.category_slug].label}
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
          <div style={{ fontSize: 12.5, color: '#5b6870' }}>Sınıflandırılmış açık şikayet bulunmuyor.</div>
        )}
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          Aciliyet Dağılımı <span style={{ fontWeight: 400, color: '#5b6870' }}>— açık şikayetler</span>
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
                  {priorityBySlug[row.priority_slug].label}
                </td>
                <td style={{ ...cell }}>%{row.pct}</td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          Durum Dağılımı <span style={{ fontWeight: 400, color: '#5b6870' }}>— tüm şikayetler</span>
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
                  {statusBySlug[row.status_slug].label}
                </td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          Kategori Performansı
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Kategori', 'Toplam', 'Çözülen', 'Oran'].map((h, i) => (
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
                    {category.label}
                  </td>
                  <td style={{ ...cell, textAlign: 'right' }}>{row.total}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{row.resolved}</td>
                  <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>%{row.rate_pct}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section style={{ marginBottom: 22 }}>
        <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
          Vatandaş Memnuniyeti
        </h2>
        {pub?.satisfaction_avg != null ? (
          <div style={{ fontSize: 13 }}>
            <strong style={{ fontSize: 20 }}>{formatOneDecimal(pub.satisfaction_avg)}</strong>
            <span style={{ color: '#5b6870' }}> / 5</span> · {pub.satisfaction_count} geri bildirim ·
            çözülenlerin %{pub.rated_share_pct ?? 0}'i puanlandı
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
          <div style={{ fontSize: 12.5, color: '#5b6870' }}>Bu dönemde puanlanan çözüm yok.</div>
        )}
      </section>

      {(pub?.recently_resolved.length ?? 0) > 0 && (
        <section style={{ marginBottom: 8 }}>
          <h2 style={{ font: "700 14px 'Hanken Grotesk', sans-serif", margin: '0 0 8px' }}>
            Son Çözülen Şikayetler
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {(pub?.recently_resolved ?? []).map((row, index) => (
                <tr key={index}>
                  <td style={{ ...cell, fontSize: 11.5 }}>{row.masked_text}</td>
                  <td style={{ ...cell, whiteSpace: 'nowrap', fontSize: 11.5 }}>
                    {row.department_slug
                      ? categoryByDepartment[row.department_slug].label
                      : '—'}
                  </td>
                  <td style={{ ...cell, whiteSpace: 'nowrap', textAlign: 'right', fontSize: 11.5 }}>
                    {formatOneDecimal(row.duration_days)} gün
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <footer style={{ marginTop: 20, paddingTop: 10, borderTop: '1px solid #e2e7e2', fontSize: 11, color: '#8a949b' }}>
        Bu özet Şehir Masası tarafından otomatik oluşturulmuştur · {generatedAt}
      </footer>
    </div>,
    document.body,
  )
}
