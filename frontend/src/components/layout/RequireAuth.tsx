import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'

import { useMe } from '../../api/auth'
import { useT } from '../../i18n/LocaleContext'

/** Gates citizen pages: unauthenticated users land on the login page. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { data: user, isLoading } = useMe()
  const location = useLocation()
  const t = useT()

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label={t('common.loading')}
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--canvas)',
          color: 'var(--ink-soft)',
          font: "500 14px 'Hanken Grotesk', sans-serif",
        }}
      >
        {t('common.loading')}
      </div>
    )
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/giris?next=${next}`} replace />
  }

  return children
}
