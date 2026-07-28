import { useLocale } from '../../i18n/LocaleContext'
import { LOCALES, type Locale } from '../../i18n/locale'
import styles from './LocaleSwitcher.module.css'

const LABELS: Record<Locale, string> = { tr: 'TR', en: 'EN' }

/** Compact TR/EN segmented toggle for the top bars. */
export function LocaleSwitcher({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { locale, setLocale, t } = useLocale()
  return (
    <div
      className={`${styles.root} ${tone === 'dark' ? styles.dark : ''}`}
      role="group"
      aria-label={t('locale.group')}
    >
      {LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          className={value === locale ? `${styles.btn} ${styles.active}` : styles.btn}
          aria-pressed={value === locale}
          onClick={() => setLocale(value)}
        >
          {LABELS[value]}
        </button>
      ))}
    </div>
  )
}
