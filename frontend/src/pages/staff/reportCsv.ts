import type { PublicStats, StaffStats } from '../../api/types'
import {
  categoryLabel,
  categoryLabelByDepartment,
  priorityLabel,
  statusLabel,
} from '../../domain/taxonomy'
import type { TFunction } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import { PERIOD_KEY } from './PrintableSummary'

// Semicolon delimiter + UTF-8 BOM so Turkish Excel opens the file cleanly
// (Excel-TR treats the comma as a decimal separator).
const SEP = ';'
const EOL = '\r\n'

function line(...cells: (string | number | null | undefined)[]): string {
  return cells
    .map((c) => (c == null ? '' : String(c).replace(/[\r\n;]+/g, ' ')))
    .join(SEP)
}

/** Multi-section CSV of the report's tables for the selected period. Follows
 *  the active UI locale so headers and labels match the on-screen language. */
export function buildReportCsv(
  stats: StaffStats | undefined,
  pub: PublicStats | undefined,
  period: StaffStats['period'],
  t: TFunction,
  locale: Locale,
): string {
  const dateLocale = locale === 'en' ? 'en-GB' : 'tr-TR'
  const pct = (n: number) => t('common.pct', { n })
  const out: string[] = [
    t('rep.csv.reportTitle'),
    line(t('rep.csv.period'), t(PERIOD_KEY[period])),
    line(t('rep.csv.generated'), new Date().toLocaleString(dateLocale)),
    '',
  ]

  if (stats) {
    out.push('KPI')
    out.push(line(t('rep.kpi.open'), stats.open_count))
    out.push(line(t('rep.kpi.resolvedPeriod'), stats.resolved_count))
    out.push(line(t('rep.csv.avgTimeUnit'), stats.avg_resolution_days ?? ''))
    out.push(line(t('rep.kpi.critical'), stats.critical_pending))
    out.push('')

    out.push(t('rep.csv.catDist'))
    out.push(line(t('rep.dist.category'), t('rep.csv.count')))
    stats.category_counts.forEach((r) =>
      out.push(line(categoryLabel(r.category_slug, locale), r.count)),
    )
    out.push('')

    out.push(t('rep.csv.urgDist'))
    out.push(line(t('rep.dist.priority'), t('rep.csv.count'), t('rep.csv.percent')))
    stats.priority_split.forEach((r) =>
      out.push(line(priorityLabel(r.priority_slug, locale), r.count, pct(r.pct))),
    )
    out.push('')

    out.push(t('rep.csv.statusDist'))
    out.push(line(t('rep.dist.status'), t('rep.csv.count')))
    stats.status_counts.forEach((r) =>
      out.push(line(statusLabel(r.status_slug, locale), r.count)),
    )
    out.push('')

    out.push(t('rep.csv.perf'))
    out.push(
      line(
        t('rep.perf.thCategory'),
        t('rep.perf.thTotal'),
        t('rep.perf.thResolved'),
        t('rep.perf.thRate'),
      ),
    )
    stats.department_rates.forEach((r) =>
      out.push(
        line(
          categoryLabelByDepartment(r.department_slug, locale),
          r.total,
          r.resolved,
          pct(r.rate_pct),
        ),
      ),
    )
    out.push('')

    out.push(t('rep.csv.ratingDist'))
    out.push(line(t('rep.csv.star'), t('rep.csv.count')))
    stats.rating_distribution.forEach((r) => out.push(line(r.rating, r.count)))
    out.push('')
  }

  if (pub) {
    out.push(t('rep.csv.recent'))
    out.push(
      line(
        t('rep.csv.text'),
        t('rep.dist.category'),
        t('rep.csv.durationCol'),
        t('rep.csv.date'),
      ),
    )
    pub.recently_resolved.forEach((r) =>
      out.push(
        line(
          r.masked_text,
          r.department_slug ? categoryLabelByDepartment(r.department_slug, locale) : '',
          r.duration_days,
          new Date(r.resolved_at).toLocaleDateString(dateLocale),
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
