import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { LocaleSwitcher } from '../../components/layout/LocaleSwitcher'
import { IstanbulSilhouette } from '../../components/ui/IstanbulSilhouette'
import { useT } from '../../i18n/LocaleContext'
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
  const t = useT()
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
          aria-label={t('auth.back')}
          className={styles.backBtn}
        >
          ←
        </button>
        <div className={styles.brandText}>
          <div className={styles.brandName}>Şehir Masası</div>
          <div className={styles.brandSub}>İBB · İSTANBUL</div>
        </div>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 12 }}>
          <LocaleSwitcher tone="dark" />
          <span className={styles.roleChip}>
            {variant === 'citizen' ? t('auth.role.citizen') : t('auth.role.staff')}
          </span>
        </span>
      </div>
      <div className={styles.center}>
        <main className={styles.card}>{children}</main>
      </div>
      <IstanbulSilhouette style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 0, width: '100%', height: 'auto', opacity: 0.92, pointerEvents: 'none' }} />
    </div>
  )
}
