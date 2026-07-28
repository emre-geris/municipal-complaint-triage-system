import { Component, type ErrorInfo, type ReactNode } from 'react'

import styles from './ErrorBoundary.module.css'

interface State {
  hasError: boolean
}

/**
 * Top-level safety net: if any descendant throws during render, show a
 * Turkish recovery screen instead of a blank white page. React error
 * boundaries must be class components.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // The only intentional console use in the app: surface the crash so it is
    // debuggable. No external error-reporting service in the MVP.
    console.error('Beklenmeyen arayüz hatası:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className={styles.root} role="alert">
        <div className={styles.card}>
          <div className={styles.icon} aria-hidden="true">
            ⚠️
          </div>
          <h1 className={styles.title}>Bir şeyler ters gitti</h1>
          <p className={styles.text}>
            Beklenmeyen bir hata oluştu. Sayfayı yenilemek genellikle sorunu çözer.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => window.location.reload()}
            >
              Sayfayı yenile
            </button>
            <a className={styles.secondary} href="/">
              Ana sayfaya dön
            </a>
          </div>
        </div>
      </div>
    )
  }
}
