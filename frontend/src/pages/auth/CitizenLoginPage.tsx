import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

import { useLogin, useRegister } from '../../api/auth'
import { ApiError } from '../../api/client'
import { useT } from '../../i18n/LocaleContext'
import { isValidTckn } from '../../utils/tckn'
import styles from './AuthPages.module.css'
import { AuthScaffold } from './AuthScaffold'

type Mode = 'login' | 'register'

export function CitizenLoginPage() {
  const navigate = useNavigate()
  const t = useT()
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
          setError(err instanceof ApiError ? err.message : t('auth.connError')),
      },
    )
  }

  const handleRegister = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const data = new FormData(event.currentTarget)
    const tckn = String(data.get('tc_kimlik_no') ?? '').trim()
    if (!isValidTckn(tckn)) {
      setError(t('auth.citizen.invalidTckn'))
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
          setError(err instanceof ApiError ? err.message : t('auth.connError')),
      },
    )
  }

  return (
    <AuthScaffold variant="citizen">
      <h1 className={styles.heading}>
        {mode === 'login' ? t('auth.citizen.loginHeading') : t('auth.citizen.registerHeading')}
      </h1>
      <p className={styles.sub}>
        {mode === 'login' ? t('auth.citizen.loginSub') : t('auth.citizen.registerSub')}
      </p>

      {mode === 'login' && (
        <>
          <button
            className={styles.edevletBtn}
            onClick={() => setEdevletNote((value) => !value)}
            type="button"
          >
            <span className={styles.edevletMark}>e</span>
            {t('auth.citizen.edevlet')}
          </button>
          {edevletNote && (
            <div className={styles.infoNote} role="status">
              {t('auth.citizen.edevletNote')}
            </div>
          )}
          <div className={styles.divider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerText}>{t('auth.or')}</span>
            <span className={styles.dividerLine} />
          </div>

          <form onSubmit={handleLogin}>
            <label className={styles.field} style={{ marginTop: 0 }}>
              <span className={styles.fieldLabel}>{t('auth.citizen.identifierLabel')}</span>
              <input
                name="identifier"
                className={styles.input}
                autoComplete="username"
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t('auth.password')}</span>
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
              {busy ? t('auth.signingIn') : t('auth.signIn')}
            </button>
          </form>
        </>
      )}

      {mode === 'register' && (
        <form onSubmit={handleRegister}>
          {/* Wrapper collapses to a 2-column grid on short viewports */}
          <div className={styles.regFields}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t('auth.citizen.fullName')}</span>
              <input name="full_name" className={styles.input} autoComplete="name" required />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>{t('auth.citizen.tckn')}</span>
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
              <span className={styles.fieldLabel}>{t('auth.citizen.email')}</span>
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
                {t('auth.citizen.phone')}{' '}
                <span className={styles.fieldHint}>{t('auth.optional')}</span>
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
            <span className={styles.fieldLabel}>{t('auth.password')}</span>
            <input
              name="password"
              type="password"
              placeholder={t('auth.citizen.passwordPlaceholder')}
              className={styles.input}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          {error && <div className={styles.error}>{error}</div>}
          <button className={`spring ${styles.submitBtn}`} disabled={busy}>
            {busy ? t('auth.saving') : t('auth.citizen.register')}
          </button>
        </form>
      )}

      <div className={styles.linksBlock}>
        {mode === 'login' ? (
          <button className={styles.rowLink} onClick={() => switchMode('register')}>
            <span>{t('auth.citizen.toRegister')}</span>
            <span aria-hidden="true" className={styles.rowLinkArrow}>
              →
            </span>
          </button>
        ) : (
          <button className={styles.rowLink} onClick={() => switchMode('login')}>
            <span>{t('auth.citizen.toLogin')}</span>
            <span aria-hidden="true" className={styles.rowLinkArrow}>
              →
            </span>
          </button>
        )}
        <button className={styles.rowLink} onClick={() => navigate('/sorgula')}>
          <span>{t('auth.citizen.track')}</span>
          <span aria-hidden="true" className={styles.rowLinkArrow}>
            →
          </span>
        </button>
      </div>

      <div className={styles.footer}>
        {t('auth.citizen.footer')}
        <br />
        {t('auth.citizen.staffPrompt')}{' '}
        <a className={styles.footerLink} onClick={() => navigate('/personel/giris')}>
          {t('auth.staffLogin')}
        </a>
      </div>
    </AuthScaffold>
  )
}
