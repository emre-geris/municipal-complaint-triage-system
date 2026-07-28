import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { useLogin, useLogout } from '../../api/auth'
import { ApiError } from '../../api/client'
import type { User } from '../../api/types'
import { IconEye, IconLock } from '../../components/ui/icons'
import { useT } from '../../i18n/LocaleContext'
import styles from './AuthPages.module.css'
import { AuthScaffold } from './AuthScaffold'

/** Seeded demo staff account (scripts/seed.py) for portfolio walkthroughs. */
const DEMO_STAFF = { identifier: 'personel@demo.tr', password: 'SehirMasasi1!' }

export function StaffLoginPage() {
  const navigate = useNavigate()
  const t = useT()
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
      setError(t('auth.staff.notAuthorized'))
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
          setError(err instanceof ApiError ? err.message : t('auth.connError')),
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
      <h1 className={styles.heading}>{t('auth.staff.heading')}</h1>
      <p className={styles.sub}>{t('auth.staff.sub')}</p>

      <form onSubmit={handleSubmit}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>{t('auth.staff.emailLabel')}</span>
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
          <span className={styles.fieldLabel}>{t('auth.password')}</span>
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
              aria-label={showPassword ? t('auth.pw.hide') : t('auth.pw.show')}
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
            {t('auth.remember')}
          </label>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={() => setResetNote((value) => !value)}
          >
            {t('auth.forgot')}
          </button>
        </div>
        {resetNote && (
          <div className={styles.infoNote} role="status">
            {t('auth.staff.resetNote')}
          </div>
        )}
        {error && <div className={styles.error}>{error}</div>}

        <button className={`spring ${styles.submitBtn}`} disabled={login.isPending}>
          {login.isPending ? t('auth.signingIn') : t('auth.signIn')}{' '}
          <span aria-hidden="true">→</span>
        </button>
      </form>
      <button
        type="button"
        className={styles.demoBtn}
        onClick={() => submit(DEMO_STAFF.identifier, DEMO_STAFF.password)}
        disabled={login.isPending}
      >
        {t('auth.demoBtn')}
      </button>

      <div className={styles.kvkkBlock}>
        <span className={styles.kvkkLock}>
          <IconLock size={15} />
        </span>
        {t('auth.kvkk')}
      </div>
      <div className={styles.footer}>
        {t('auth.staff.citizenPrompt')}{' '}
        <a className={styles.footerLink} onClick={() => navigate('/giris')}>
          {t('auth.citizenLogin')}
        </a>
      </div>
    </AuthScaffold>
  )
}
