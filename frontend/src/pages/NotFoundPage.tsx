import { Link } from 'react-router'

import { useT } from '../i18n/LocaleContext'
import styles from './NotFoundPage.module.css'

/** Dedicated not-found screen for unknown URLs (replaces a silent redirect). */
export function NotFoundPage() {
  const t = useT()
  return (
    <main className={styles.root}>
      <div className={styles.inner}>
        <div className={styles.code} aria-hidden="true">
          404
        </div>
        <h1 className={styles.title}>{t('nf.title')}</h1>
        <p className={styles.text}>{t('nf.text')}</p>
        <div className={styles.actions}>
          <Link className={styles.primary} to="/">
            {t('shell.backHome')}
          </Link>
          <Link className={styles.secondary} to="/sorgula">
            {t('nav.track')}
          </Link>
        </div>
      </div>
    </main>
  )
}
