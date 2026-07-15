import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { IstanbulSilhouette } from '../../components/ui/IstanbulSilhouette'
import styles from './AuthPages.module.css'

/** Immersive gradient page + brand row + centered card, per the prototype. */
export function AuthScaffold({
  variant,
  children,
}: {
  variant: 'citizen' | 'staff'
  children: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <div
      className={`${styles.page} ${variant === 'citizen' ? styles.citizen : styles.staff}`}
      data-screen-label={variant === 'citizen' ? 'Vatandaş Girişi' : 'Personel Girişi'}
    >
      <div aria-hidden="true" className={styles.glowA} />
      <div aria-hidden="true" className={styles.glowB} />
      <div className={styles.topRow}>
        <button
          onClick={() => navigate('/')}
          aria-label="Geri"
          className={styles.backBtn}
        >
          ←
        </button>
        <div className={styles.brandText}>
          <div className={styles.brandName}>Şehir Masası</div>
          <div className={styles.brandSub}>İBB · İSTANBUL</div>
        </div>
        <span className={styles.roleChip}>
          {variant === 'citizen' ? 'VATANDAŞ' : 'PERSONEL'}
        </span>
      </div>
      <div className={styles.center}>
        <main className={styles.card}>{children}</main>
      </div>
      <IstanbulSilhouette style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 0, width: '100%', height: 'auto', opacity: 0.92, pointerEvents: 'none' }} />
    </div>
  )
}
