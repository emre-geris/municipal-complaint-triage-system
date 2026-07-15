import { Navigate } from 'react-router'

import { useMe } from '../../api/auth'

/**
 * Temporary M4 landing spot after staff login — the real command center
 * (Komuta Merkezi) is built in M5 and replaces this page.
 */
export function StaffConsolePage() {
  const { data: user, isLoading } = useMe()

  if (isLoading) return null
  if (!user || (user.role !== 'staff' && user.role !== 'admin')) {
    return <Navigate to="/personel/giris" replace />
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--canvas)',
        color: 'var(--ink-soft)',
        font: "500 15px 'Hanken Grotesk', sans-serif",
        textAlign: 'center',
        padding: 24,
      }}
    >
      <div>
        <div
          style={{
            font: "700 22px 'Bricolage Grotesque', sans-serif",
            color: 'var(--ink)',
            marginBottom: 8,
          }}
        >
          Komuta Merkezi hazırlanıyor
        </div>
        Personel konsolu bir sonraki sürümde açılacak. Girişiniz doğrulandı,{' '}
        {user.full_name}.
      </div>
    </main>
  )
}
