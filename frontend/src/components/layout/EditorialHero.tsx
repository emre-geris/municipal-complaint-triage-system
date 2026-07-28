import type { ReactNode } from 'react'

import styles from './EditorialHero.module.css'

/**
 * Editorial "annual-report" cover band: the shared teal hero gradient plus a
 * pluggable `backdrop` art layer, so every surface can carry its *own*
 * geometric composition instead of one repeated motif (Reports uses a
 * diagonal editorial backdrop, Genel Bakış a radial command-ops one). Slots:
 * eyebrow + title + subtitle + actions on the left, `aside` on the right. An
 * optional (generated) `backgroundImage` sits behind the art, blended into
 * the palette. `compact` shrinks it for secondary surfaces.
 */
export function EditorialHero({
  eyebrow,
  title,
  subtitle,
  actions,
  aside,
  backdrop,
  backgroundImage,
  compact = false,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  aside?: ReactNode
  /** Per-surface geometric art layer rendered behind the content. */
  backdrop?: ReactNode
  /** Optional generated backdrop image (Phase 2, gated on the MCP). */
  backgroundImage?: string
  compact?: boolean
}) {
  return (
    <section className={`${styles.hero} ${compact ? styles.compact : ''}`}>
      {backgroundImage && (
        <div
          aria-hidden="true"
          className={styles.photo}
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      )}
      {backdrop && (
        <div aria-hidden="true" className={styles.backdrop}>
          {backdrop}
        </div>
      )}

      <div className={styles.content}>
        <div className={styles.main}>
          {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
        {aside && <div className={styles.aside}>{aside}</div>}
      </div>
    </section>
  )
}
