import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { usePublicStats } from '../../api/stats'
import { useParallax } from '../../components/hooks/useParallax'
import { LocaleSwitcher } from '../../components/layout/LocaleSwitcher'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import { IstanbulSilhouette } from '../../components/ui/IstanbulSilhouette'
import { useLocale, useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/locale'
import styles from './LandingPage.module.css'

const ROTATING_PROBLEMS: Record<Locale, string[]> = {
  tr: [
    'taşan çöp',
    'bozuk yol',
    'yanmayan lamba',
    'su kaçağı',
    'kırık kaldırım',
    'yol çukuru',
    'tıkalı rögar',
    'kırık bank',
    'devrilen ağaç',
    'gürültü kirliliği',
  ],
  en: [
    'overflowing bins',
    'broken roads',
    'dark streetlights',
    'water leaks',
    'cracked pavements',
    'potholes',
    'clogged drains',
    'broken benches',
    'fallen trees',
    'noise pollution',
  ],
}

function RotatingWord() {
  const { locale } = useLocale()
  const words = ROTATING_PROBLEMS[locale]
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % words.length),
      2500,
    )
    return () => window.clearInterval(timer)
  }, [words.length])
  return (
    <span key={index} className={styles.heroRotWord}>
      {words[index % words.length]}
    </span>
  )
}

/** Landing footer stats — live values from /stats/public (all time). */
function LandingStats() {
  const t = useT()
  const { locale } = useLocale()
  const { data: stats } = usePublicStats('all')
  if (!stats) return null
  return (
    <div className={styles.stats}>
      <div>
        <div className={styles.statValue}>
          <CountUp value={stats.resolved_count} format={(v) => formatInt(v, locale)} />
        </div>
        <div className={styles.statLabel}>{t('landing.stat.resolved')}</div>
      </div>
      <div>
        <div className={styles.statValue}>
          {stats.avg_resolution_days === null ? (
            '—'
          ) : (
            <CountUp
              value={stats.avg_resolution_days}
              format={(v) => `${formatOneDecimal(v, locale)} ${t('common.days')}`}
            />
          )}
        </div>
        <div className={styles.statLabel}>{t('landing.stat.avg')}</div>
      </div>
      <div>
        <div className={styles.statValue}>
          {stats.satisfaction_avg === null ? (
            '—'
          ) : (
            <CountUp
              value={stats.satisfaction_avg}
              format={(v) => `${formatOneDecimal(v, locale)}/5`}
            />
          )}
        </div>
        <div className={styles.statLabel}>{t('landing.stat.satisfaction')}</div>
      </div>
    </div>
  )
}

export function LandingPage() {
  const navigate = useNavigate()
  const parallaxRef = useParallax(16)
  const t = useT()

  return (
    <div className={styles.page} data-screen-label="Ana Sayfa">
      <div aria-hidden="true" className={styles.glowTop} />
      <div aria-hidden="true" className={styles.glowBottom} />

      <div ref={parallaxRef} className={styles.silhouetteWrap}>
        <IstanbulSilhouette
          style={{
            display: 'block',
            width: '100%',
            height: 'auto',
            animation: 'silRise 1.1s cubic-bezier(.2,.8,.2,1) .1s both',
          }}
        />
        <div aria-hidden="true" className={styles.silhouetteExtend} />
      </div>

      <header className={`lp-nav ${styles.nav}`}>
        <div className={styles.brandTile}>Ş</div>
        <div className={styles.brandText}>
          <div className={styles.brandName}>Şehir Masası</div>
          <div className={styles.brandSub}>İBB · İSTANBUL</div>
        </div>
        <div className={`lp-navbtns ${styles.navButtons}`}>
          <LocaleSwitcher tone="dark" />
          <button className={styles.navBtn} onClick={() => navigate('/giris')}>
            {t('landing.citizenLogin')}
          </button>
          <button className={styles.navBtn} onClick={() => navigate('/personel/giris')}>
            {t('landing.staffLogin')}
          </button>
        </div>
      </header>

      <main className={`lp-hero ${styles.hero}`}>
        <h1 className={styles.heroTitle}>
          <span className={styles.heroLine1}>{t('landing.hero.line1')}</span>
          <span className={styles.heroLineRot}>
            <RotatingWord />
          </span>
          <span className={styles.heroLine3}>{t('landing.hero.line3')}</span>
        </h1>
        <p className={styles.heroText}>{t('landing.hero.text')}</p>
        <div className={styles.ctaRow}>
          <button
            className={`spring ${styles.ctaPrimary}`}
            onClick={() => navigate('/sikayet-bildir')}
          >
            {t('landing.cta.report')} <span aria-hidden="true">→</span>
          </button>
          <button
            className={`spring ${styles.ctaGhost}`}
            onClick={() => navigate('/sorgula')}
          >
            {t('landing.cta.track')}
          </button>
        </div>
      </main>

      <footer className={`lp-foot ${styles.foot}`}>
        <div className={styles.steps}>
          <div className={styles.step}>
            <div className={styles.stepNo}>01</div>
            <div className={styles.stepTitle}>{t('landing.step1.title')}</div>
            <div className={styles.stepDesc}>{t('landing.step1.desc')}</div>
          </div>
          <div className={styles.step}>
            <div className={styles.stepNo}>02</div>
            <div className={styles.stepTitle}>{t('landing.step2.title')}</div>
            <div className={styles.stepDesc}>{t('landing.step2.desc')}</div>
          </div>
          <div className={styles.step}>
            <div className={styles.stepNo}>03</div>
            <div className={styles.stepTitle}>{t('landing.step3.title')}</div>
            <div className={styles.stepDesc}>{t('landing.step3.desc')}</div>
          </div>
        </div>
        <LandingStats />
      </footer>
    </div>
  )
}
