import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { usePublicStats } from '../../api/stats'
import { useParallax } from '../../components/hooks/useParallax'
import { CountUp, formatInt, formatOneDecimal } from '../../components/ui/CountUp'
import { IstanbulSilhouette } from '../../components/ui/IstanbulSilhouette'
import styles from './LandingPage.module.css'

const ROTATING_PROBLEMS = [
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
]

function RotatingWord() {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % ROTATING_PROBLEMS.length),
      2500,
    )
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span key={index} className={styles.heroRotWord}>
      {ROTATING_PROBLEMS[index]}
    </span>
  )
}

/** Landing footer stats — live values from /stats/public (all time). */
function LandingStats() {
  const { data: stats } = usePublicStats('all')
  if (!stats) return null
  return (
    <div className={styles.stats}>
      <div>
        <div className={styles.statValue}>
          <CountUp value={stats.resolved_count} format={formatInt} />
        </div>
        <div className={styles.statLabel}>çözülen şikayet</div>
      </div>
      <div>
        <div className={styles.statValue}>
          {stats.avg_resolution_days === null ? (
            '—'
          ) : (
            <CountUp
              value={stats.avg_resolution_days}
              format={(v) => `${formatOneDecimal(v)} gün`}
            />
          )}
        </div>
        <div className={styles.statLabel}>ort. çözüm</div>
      </div>
      <div>
        <div className={styles.statValue}>
          {stats.satisfaction_avg === null ? (
            '—'
          ) : (
            <CountUp
              value={stats.satisfaction_avg}
              format={(v) => `${formatOneDecimal(v)}/5`}
            />
          )}
        </div>
        <div className={styles.statLabel}>memnuniyet</div>
      </div>
    </div>
  )
}

export function LandingPage() {
  const navigate = useNavigate()
  const parallaxRef = useParallax(16)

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
          <button className={styles.navBtn} onClick={() => navigate('/giris')}>
            Vatandaş Girişi
          </button>
          <button className={styles.navBtn} onClick={() => navigate('/personel/giris')}>
            Personel Girişi
          </button>
        </div>
      </header>

      <main className={`lp-hero ${styles.hero}`}>
        <h1 className={styles.heroTitle}>
          <span className={styles.heroLine1}>Bir bildirimle,</span>
          <span className={styles.heroLineRot}>
            <RotatingWord />
          </span>
          <span className={styles.heroLine3}>sorunlarını çözelim.</span>
        </h1>
        <p className={styles.heroText}>
          Sorununuzu anlatın; yapay zekâ kategoriyi ve aciliyeti saniyeler içinde
          belirleyip doğru müdürlüğe iletsin. Girişinizle çözüm bildirimlerini anında
          alın.
        </p>
        <div className={styles.ctaRow}>
          <button
            className={`spring ${styles.ctaPrimary}`}
            onClick={() => navigate('/sikayet-bildir')}
          >
            Şikayet Bildir <span aria-hidden="true">→</span>
          </button>
          <button
            className={`spring ${styles.ctaGhost}`}
            onClick={() => navigate('/sorgula')}
          >
            Şikayet Sorgula
          </button>
        </div>
      </main>

      <footer className={`lp-foot ${styles.foot}`}>
        <div className={styles.steps}>
          <div className={styles.step}>
            <div className={styles.stepNo}>01</div>
            <div className={styles.stepTitle}>Bildirin</div>
            <div className={styles.stepDesc}>Sorunu yazın, konumu işaretleyin.</div>
          </div>
          <div className={styles.step}>
            <div className={styles.stepNo}>02</div>
            <div className={styles.stepTitle}>Yönlendirilir</div>
            <div className={styles.stepDesc}>
              Yapay zekâ değerlendirir, personel doğrular.
            </div>
          </div>
          <div className={styles.step}>
            <div className={styles.stepNo}>03</div>
            <div className={styles.stepTitle}>Çözülür</div>
            <div className={styles.stepDesc}>
              İlgili birim çözer, bildirimle haberdar olursunuz.
            </div>
          </div>
        </div>
        <LandingStats />
      </footer>
    </div>
  )
}
