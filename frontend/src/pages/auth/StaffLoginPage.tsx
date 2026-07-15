import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { useLogin, useLogout } from '../../api/auth'
import { ApiError } from '../../api/client'
import type { User } from '../../api/types'
import { IconEye, IconLock } from '../../components/ui/icons'
import styles from './AuthPages.module.css'
import { AuthScaffold } from './AuthScaffold'

/** Seeded demo staff account (scripts/seed.py) for portfolio walkthroughs. */
const DEMO_STAFF = { identifier: 'personel@demo.tr', password: 'SehirMasasi1!' }

export function StaffLoginPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [resetNote, setResetNote] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const login = useLogin()
  const logout = useLogout()

  const finishLogin = (user: User) => {
    if (user.role !== 'staff' && user.role !== 'admin') {
      // Citizens do not belong in the command center; drop the session
      logout.mutate()
      setError('Bu alan yalnızca yetkili İBB personeline açıktır.')
      return
    }
    navigate('/personel', { replace: true })
  }

  const submit = (identifier: string, password: string) => {
    setError(null)
    login.mutate(
      { identifier, password, remember },
      {
        onSuccess: finishLogin,
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'Bağlantı hatası oluştu.'),
      },
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    submit(String(data.get('email') ?? '').trim(), String(data.get('password') ?? ''))
  }

  return (
    <AuthScaffold variant="staff">
      <h1 className={styles.heading}>Komuta merkezine giriş</h1>
      <p className={styles.sub}>
        Şikayetleri değerlendirin ve birimlere yönlendirin. Bu alan yalnızca yetkili İBB
        personeline açıktır.
      </p>

      <form onSubmit={handleSubmit}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Kurumsal e-posta</span>
          <input
            name="email"
            type="email"
            placeholder="ad.soyad@ibb.gov.tr"
            className={styles.input}
            autoComplete="username"
            required
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Parola</span>
          <div className={styles.pwWrap}>
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className={styles.input}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
              className={styles.pwToggle}
            >
              <IconEye size={18} />
            </button>
          </div>
        </label>

        <div className={styles.optionsRow}>
          <label className={styles.remember}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            Beni hatırla
          </label>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => setResetNote((value) => !value)}
          >
            Şifremi unuttum
          </button>
        </div>
        {resetNote && (
          <div className={styles.infoNote} role="status">
            Demo sürümünde parola sıfırlama bulunmuyor. Demo hesabıyla giriş
            yapabilirsiniz.
          </div>
        )}
        {error && <div className={styles.error}>{error}</div>}

        <button className={`spring ${styles.submitBtn}`} disabled={login.isPending}>
          {login.isPending ? 'Giriş yapılıyor…' : 'Giriş Yap'}{' '}
          <span aria-hidden="true">→</span>
        </button>
      </form>
      <button
        type="button"
        className={styles.demoBtn}
        onClick={() => submit(DEMO_STAFF.identifier, DEMO_STAFF.password)}
        disabled={login.isPending}
      >
        Demo hesabıyla incele
      </button>

      <div className={styles.kvkkBlock}>
        <span className={styles.kvkkLock}>
          <IconLock size={15} />
        </span>
        Tüm oturumlar KVKK kapsamında kayıt altına alınır.
      </div>
      <div className={styles.footer}>
        Vatandaş mısınız?{' '}
        <a className={styles.footerLink} onClick={() => navigate('/giris')}>
          Vatandaş girişi
        </a>
      </div>
    </AuthScaffold>
  )
}
