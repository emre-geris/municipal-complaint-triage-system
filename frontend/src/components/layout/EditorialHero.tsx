import type { ReactNode } from 'react'

import { useParallax } from '../hooks/useParallax'
import { IstanbulPanorama } from '../ui/IstanbulPanorama'
import { IstanbulSilhouette } from '../ui/IstanbulSilhouette'
import styles from './EditorialHero.module.css'

/**
 * Editorial "annual-report" cover band: teal hero gradient, a parallax
 * Istanbul skyline base layer and an optional (generated) photo layer that is
 * blended/masked into the palette. Slots: eyebrow + title + subtitle +
 * actions on the left, `aside` (stat callouts / ring) on the right. Reused by
 * Raporlar (the flagship) and, in `compact` form, Genel Bakış. Motion is
 * disabled under prefers-reduced-motion.
 */
export function EditorialHero({
  eyebrow,
  title,
  subtitle,
  actions,
  aside,
  backgroundImage,
  compact = false,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  aside?: ReactNode
  /** Optional generated Istanbul backdrop (Phase 2, gated on the MCP). */
  backgroundImage?: string
  compact?: boolean
}) {
  const skylineRef = useParallax(14)
  const sceneRef = useParallax(7)
  return (
    <section className={`${styles.hero} ${compact ? styles.compact : ''}`}>
      {backgroundImage && (
        <div
          aria-hidden="true"
          className={styles.photo}
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      )}
      <div aria-hidden="true" className={styles.glow} />
      <div aria-hidden="true" className={styles.diagonal} />
      <div ref={sceneRef} aria-hidden="true" className={styles.scene}>
        <IstanbulPanorama style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>
      <div ref={skylineRef} aria-hidden="true" className={styles.skyline}>
        <IstanbulSilhouette style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>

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
