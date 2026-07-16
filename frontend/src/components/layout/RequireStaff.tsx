import type { ReactNode } from 'react'
import { Navigate } from 'react-router'

import { useMe } from '../../api/auth'

/** Gates the staff console: non-staff sessions land on the staff login. */
export function RequireStaff({ children }: { children: ReactNode }) {
  const { data: user, isLoading } = useMe()

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Yükleniyor"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--canvas)',
          color: 'var(--ink-soft)',
          font: "500 14px 'Hanken Grotesk', sans-serif",
        }}
      >
        Yükleniyor…
      </div>
    )
  }

  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    return <Navigate to="/personel/giris" replace />
  }

  return children
}
