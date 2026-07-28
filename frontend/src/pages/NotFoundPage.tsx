import { Link } from 'react-router'

import styles from './NotFoundPage.module.css'

/** Dedicated not-found screen for unknown URLs (replaces a silent redirect). */
export function NotFoundPage() {
  return (
    <main className={styles.root}>
      <div className={styles.inner}>
        <div className={styles.code} aria-hidden="true">
          404
        </div>
        <h1 className={styles.title}>Sayfa bulunamadı</h1>
        <p className={styles.text}>
          Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.
        </p>
        <div className={styles.actions}>
          <Link className={styles.primary} to="/">
            Ana sayfaya dön
          </Link>
          <Link className={styles.secondary} to="/sorgula">
            Şikayet sorgula
          </Link>
        </div>
      </div>
    </main>
  )
}
