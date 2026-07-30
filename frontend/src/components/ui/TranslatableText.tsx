import { useState } from 'react'

import { useTranslate } from '../../api/translate'
import { useLocale, useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import styles from './TranslatableText.module.css'

/**
 * Free-text content (a complaint body, AI reasoning) with an on-demand
 * "Çevir/Translate" toggle. Static UI comes from the dictionaries; this covers
 * user- and LLM-generated text that can't be pre-translated. The result is
 * cached server-side, so re-translating the same text is instant. Translates
 * into the active UI locale.
 *
 * `sourceLang` is the language the text is already in; when it equals the
 * reader's locale the translate affordance is hidden (no pointless
 * same-language translation).
 */
export function TranslatableText({
  text,
  className,
  sourceLang = 'tr',
}: {
  text: string
  className?: string
  sourceLang?: Locale
}) {
  const t = useT()
  const { locale } = useLocale()
  const translate = useTranslate()
  const [translated, setTranslated] = useState<string | null>(null)
  const [showing, setShowing] = useState(false)

  // Same language as the reader → nothing to translate; render the plain text.
  if (sourceLang === locale) {
    return <p className={className}>{text}</p>
  }

  const handleClick = () => {
    if (translated !== null) {
      setShowing((value) => !value)
      return
    }
    translate.mutate(
      { text, targetLang: locale },
      {
        onSuccess: (data) => {
          setTranslated(data.text)
          setShowing(true)
        },
      },
    )
  }

  const displayed = showing && translated !== null ? translated : text

  return (
    <div className={styles.wrap}>
      <p className={className}>
        {displayed}
        {showing && <span className={styles.badge}>{t('xlate.badge')}</span>}
      </p>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.btn}
          onClick={handleClick}
          disabled={translate.isPending}
        >
          {translate.isPending
            ? t('xlate.loading')
            : showing
              ? t('xlate.showOriginal')
              : t('xlate.action')}
        </button>
        {translate.isError && (
          <span className={styles.error} role="alert">
            {t('xlate.error')}
          </span>
        )}
      </div>
    </div>
  )
}
