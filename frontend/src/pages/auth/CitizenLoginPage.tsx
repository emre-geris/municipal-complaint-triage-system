import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

import { useLogin, useRegister } from '../../api/auth'
import { ApiError } from '../../api/client'
import { isValidTckn } from '../../utils/tckn'
import styles from './AuthPages.module.css'
import { AuthScaffold } from './AuthScaffold'

type Mode = 'login' | 'register'

export function CitizenLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [edevletNote, setEdevletNote] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const login = useLogin()
  const register = useRegister()
  const busy = login.isPending || register.isPending

  const next = searchParams.get('next') ?? '/sikayet-bildir'

  // Mode comes from the URL so /kayit deep-links straight into registration
  const mode: Mode = location.pathname === '/kayit' ? 'register' : 'login'

  const switchMode = (value: Mode) => {
    setError(null)
    navigate({
      pathname: value === 'register' ? '/kayit' : '/giris',
      search: searchParams.toString(),
    })
  }

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const data = new FormData(event.currentTarget)
    login.mutate(
      {
        identifier: String(data.get('identifier') ?? '').trim(),
        password: String(data.get('password') ?? ''),
      },
      {
        onSuccess: () => navigate(next, { replace: true }),
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'Bağlantı hatası oluştu.'),
      },
    )
  }

  const handleRegister = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const data = new FormData(event.currentTarget)
    const tckn = String(data.get('tc_kimlik_no') ?? '').trim()
    if (!isValidTckn(tckn)) {
      setError('Geçerli bir TC kimlik numarası giriniz.')
      return
    }
    const phone = String(data.get('phone') ?? '').trim()
    register.mutate(
      {
        full_name: String(data.get('full_name') ?? '').trim(),
        tc_kimlik_no: tckn,
        email: String(data.get('email') ?? '').trim(),
        phone: phone || null,
        password: String(data.get('password') ?? ''),
      },
      {
        onSuccess: () => navigate(next, { replace: true }),
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'Bağlantı hatası oluştu.'),
      },
    )
  }

  return (
    <AuthScaffold variant="citizen">
      <h1 className={styles.heading}>
        {mode === 'login' ? 'Hoş geldiniz' : 'Üye olun'}
      </h1>
      <p className={styles.sub}>
        {mode === 'login'
          ? 'TC kimlik numaranız veya e-postanızla giriş yapın. Girişte şikayet geçmişiniz tek panelde toplanır.'
          : 'Şikayet bildirmek ve süreçleri takip etmek için kısa bir kayıt yeterli. Bilgileriniz KVKK kapsamında korunur.'}
      </p>

      {mode === 'login' && (
        <>
          <button
            className={styles.edevletBtn}
            onClick={() => setEdevletNote((value) => !value)}
            type="button"
          >
            <span className={styles.edevletMark}>e</span>e-Devlet ile Giriş Yap
          </button>
          {edevletNote && (
            <div className={styles.infoNote} role="status">
              Demo sürümünde e-Devlet entegrasyonu bulunmuyor. TC kimlik numaranız ve
              parolanızla giriş yapabilirsiniz.
            </div>
          )}
          <div className={styles.divider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerText}>VEYA</span>
            <span className={styles.dividerLine} />
          </div>

          <form onSubmit={handleLogin}>
            <label className={styles.field} style={{ marginTop: 0 }}>
              <span className={styles.fieldLabel}>TC Kimlik No veya E-posta</span>
              <input
                name="identifier"
                className={styles.input}
                autoComplete="username"
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Parola</span>
              <input
                name="password"
                type="password"
                placeholder="••••••••"
                className={styles.input}
                autoComplete="current-password"
                required
              />
            </label>
            {error && <div className={styles.error}>{error}</div>}
            <button className={`spring ${styles.submitBtn}`} disabled={busy}>
              {busy ? 'Giriş yapılıyor…' : 'Giriş Yap'}
            </button>
          </form>
        </>
      )}

      {mode === 'register' && (
        <form onSubmit={handleRegister}>
          {/* Wrapper collapses to a 2-column grid on short viewports */}
          <div className={styles.regFields}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Ad Soyad</span>
              <input name="full_name" className={styles.input} autoComplete="name" required />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>TC Kimlik No</span>
              <input
                name="tc_kimlik_no"
                className={styles.input}
                inputMode="numeric"
                maxLength={11}
                pattern="[0-9]{11}"
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>E-posta</span>
              <input
                name="email"
                type="email"
                className={styles.input}
                autoComplete="email"
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                Telefon <span className={styles.fieldHint}>(isteğe bağlı)</span>
              </span>
              <input
                name="phone"
                type="tel"
                placeholder="05__ ___ __ __"
                className={styles.input}
                autoComplete="tel"
              />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Parola</span>
            <input
              name="password"
              type="password"
              placeholder="En az 8 karakter"
              className={styles.input}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          {error && <div className={styles.error}>{error}</div>}
          <button className={`spring ${styles.submitBtn}`} disabled={busy}>
            {busy ? 'Kaydediliyor…' : 'Üye Ol'}
          </button>
        </form>
      )}

      <div className={styles.linksBlock}>
        {mode === 'login' ? (
          <button className={styles.rowLink} onClick={() => switchMode('register')}>
            <span>Üye değil misiniz? Hemen üye olun</span>
            <span aria-hidden="true" className={styles.rowLinkArrow}>
              →
            </span>
          </button>
        ) : (
          <button className={styles.rowLink} onClick={() => switchMode('login')}>
            <span>Zaten üye misiniz? Giriş yapın</span>
            <span aria-hidden="true" className={styles.rowLinkArrow}>
              →
            </span>
          </button>
        )}
        <button className={styles.rowLink} onClick={() => navigate('/sorgula')}>
          <span>Takip numarasıyla şikayet sorgula</span>
          <span aria-hidden="true" className={styles.rowLinkArrow}>
            →
          </span>
        </button>
      </div>

      <div className={styles.footer}>
        KVKK kapsamında korunur · İBB Şehir Masası
        <br />
        Personel misiniz?{' '}
        <a className={styles.footerLink} onClick={() => navigate('/personel/giris')}>
          Personel girişi
        </a>
      </div>
    </AuthScaffold>
  )
}
