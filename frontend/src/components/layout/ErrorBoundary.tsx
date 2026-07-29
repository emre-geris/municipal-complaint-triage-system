import { Component, type ErrorInfo, type ReactNode } from 'react'

import { translate } from '../../i18n/LocaleContext'
import { readStoredLocale } from '../../i18n/locale'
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
    // Hook-less: the LocaleProvider may itself be unmounted during a crash,
    // so resolve the language straight from the persisted choice.
    const locale = readStoredLocale()
    return (
      <div className={styles.root} role="alert">
        <div className={styles.card}>
          <div className={styles.icon} aria-hidden="true">
            ⚠️
          </div>
          <h1 className={styles.title}>{translate(locale, 'err.title')}</h1>
          <p className={styles.text}>{translate(locale, 'err.text')}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => window.location.reload()}
            >
              {translate(locale, 'err.reload')}
            </button>
            <a className={styles.secondary} href="/">
              {translate(locale, 'shell.backHome')}
            </a>
          </div>
        </div>
      </div>
    )
  }
}
