/**
 * Status badge — the prototype's triage-row status pill (rounded pill,
 * 6px dot, STATUS() colors). Colors come from domain/visuals.ts, which is
 * the sanctioned inline-color mirror for dynamic contexts.
 */
import type { StatusSlug } from '../../domain/taxonomy'
import { statusBySlug } from '../../domain/taxonomy'
import { STATUS_VISUALS } from '../../domain/visuals'

export function StatusBadge({ status }: { status: StatusSlug }) {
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
      {statusBySlug[status].label}
    </span>
  )
}
