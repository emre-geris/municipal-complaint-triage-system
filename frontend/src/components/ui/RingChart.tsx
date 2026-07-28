import { useEffect, useState, type ReactNode } from 'react'

/**
 * Single-value donut/ring (inline SVG, dependency-free) — the annual-report
 * percentage ring used in the editorial report cover's stat callouts. Draws
 * in on mount via a stroke-dasharray transition.
 */
export function RingChart({
  value,
  size = 116,
  thickness = 11,
  color = 'var(--link)',
  trackColor = 'rgba(255,255,255,0.18)',
  center,
  ariaLabel,
}: {
  /** Filled fraction, 0–1. */
  value: number
  size?: number
  thickness?: number
  color?: string
  trackColor?: string
  /** Centre content (big number, label…). */
  center?: ReactNode
  ariaLabel?: string
}) {
  const clamped = Math.max(0, Math.min(1, value))
  const [drawn, setDrawn] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(clamped))
    return () => cancelAnimationFrame(id)
  }, [clamped])

  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  const dash = drawn * c

  return (
    <div
      style={{ position: 'relative', width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? `%${Math.round(clamped * 100)}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray .9s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      {center != null && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
          }}
        >
          {center}
        </div>
      )}
    </div>
  )
}
