import type { PublicStats, StaffStats } from '../../api/types'
import {
  categoryByDepartment,
  categoryBySlug,
  priorityBySlug,
  statusBySlug,
} from '../../domain/taxonomy'
import { PERIOD_LABELS } from './PrintableSummary'

// Semicolon delimiter + UTF-8 BOM so Turkish Excel opens the file cleanly
// (Excel-TR treats the comma as a decimal separator).
const SEP = ';'
const EOL = '\r\n'

function line(...cells: (string | number | null | undefined)[]): string {
  return cells
    .map((c) => (c == null ? '' : String(c).replace(/[\r\n;]+/g, ' ')))
    .join(SEP)
}

/** Multi-section CSV of the report's tables for the selected period. */
export function buildReportCsv(
  stats: StaffStats | undefined,
  pub: PublicStats | undefined,
  period: StaffStats['period'],
): string {
  const out: string[] = [
    'Şehir Masası - Şikayet Dönemsel Raporu',
    line('Dönem', PERIOD_LABELS[period]),
    line('Oluşturma', new Date().toLocaleString('tr-TR')),
    '',
  ]

  if (stats) {
    out.push('KPI')
    out.push(line('Açık şikayet', stats.open_count))
    out.push(line('Bu dönem çözülen', stats.resolved_count))
    out.push(line('Ort. çözüm süresi (gün)', stats.avg_resolution_days ?? ''))
    out.push(line('Kritik bekleyen', stats.critical_pending))
    out.push('')

    out.push('Kategori dağılımı (açık şikayetler)')
    out.push(line('Kategori', 'Adet'))
    stats.category_counts.forEach((r) =>
      out.push(line(categoryBySlug[r.category_slug].label, r.count)),
    )
    out.push('')

    out.push('Aciliyet dağılımı (açık şikayetler)')
    out.push(line('Aciliyet', 'Adet', 'Yüzde'))
    stats.priority_split.forEach((r) =>
      out.push(line(priorityBySlug[r.priority_slug].label, r.count, `%${r.pct}`)),
    )
    out.push('')

    out.push('Durum dağılımı')
    out.push(line('Durum', 'Adet'))
    stats.status_counts.forEach((r) =>
      out.push(line(statusBySlug[r.status_slug].label, r.count)),
    )
    out.push('')

    out.push('Kategori performansı')
    out.push(line('Kategori', 'Toplam', 'Çözülen', 'Çözüm oranı'))
    stats.department_rates.forEach((r) =>
      out.push(
        line(
          categoryByDepartment[r.department_slug].label,
          r.total,
          r.resolved,
          `%${r.rate_pct}`,
        ),
      ),
    )
    out.push('')

    out.push('Puan dağılımı')
    out.push(line('Yıldız', 'Adet'))
    stats.rating_distribution.forEach((r) => out.push(line(r.rating, r.count)))
    out.push('')
  }

  if (pub) {
    out.push('Son çözülen şikayetler')
    out.push(line('Metin', 'Kategori', 'Süre (gün)', 'Tarih'))
    pub.recently_resolved.forEach((r) =>
      out.push(
        line(
          r.masked_text,
          r.department_slug ? categoryByDepartment[r.department_slug].label : '',
          r.duration_days,
          new Date(r.resolved_at).toLocaleDateString('tr-TR'),
        ),
      ),
    )
  }

  return out.join(EOL)
}

/** Trigger a client-side CSV download (BOM-prefixed for Excel). */
export function downloadCsv(filename: string, content: string): void {
  const bom = String.fromCharCode(0xfeff)
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
