/**
 * Status badge — the prototype's triage-row status pill (rounded pill,
 * 6px dot, STATUS() colors). Colors come from domain/visuals.ts, which is
 * the sanctioned inline-color mirror for dynamic contexts.
 */
import type { CategorySlug, StatusSlug } from '../../domain/taxonomy'
import { categoryLabel, statusLabel } from '../../domain/taxonomy'
import { CATEGORY_VISUALS, STATUS_VISUALS } from '../../domain/visuals'
import { useLocale } from '../../i18n/LocaleContext'

export function StatusBadge({ status }: { status: StatusSlug }) {
  const { locale } = useLocale()
  const visual = STATUS_VISUALS[status]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '5px 10px',
        borderRadius: 999,
        background: visual.bg,
        color: visual.fg,
        font: "600 11.5px 'Hanken Grotesk', sans-serif",
        whiteSpace: 'nowrap',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: visual.dot,
          flex: 'none',
        }}
      />
      {statusLabel(status, locale)}
    </span>
  )
}

/**
 * Category tag — the category's evocative color (CATEGORY_VISUALS) applied
 * consistently everywhere a category is named. `chip` is a soft-tinted pill
 * (like StatusBadge); `plain` is a bare dot + colored label for dense rows.
 */
export function CategoryTag({
  category,
  variant = 'chip',
}: {
  category: CategorySlug
  variant?: 'chip' | 'plain'
}) {
  const { locale } = useLocale()
  const visual = CATEGORY_VISUALS[category]
  const label = categoryLabel(category, locale)
  const dot = (
    <span
      aria-hidden="true"
      style={{
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: visual.accent,
        flex: 'none',
      }}
    />
  )
  if (variant === 'plain') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: visual.ink,
          font: "600 12px 'Hanken Grotesk', sans-serif",
          whiteSpace: 'nowrap',
        }}
      >
        {dot}
        {label}
      </span>
    )
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '5px 10px',
        borderRadius: 999,
        background: visual.bg,
        color: visual.ink,
        font: "600 11.5px 'Hanken Grotesk', sans-serif",
        whiteSpace: 'nowrap',
      }}
    >
      {dot}
      {label}
    </span>
  )
}
