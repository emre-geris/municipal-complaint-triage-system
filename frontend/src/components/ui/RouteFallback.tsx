import { useT } from '../../i18n/LocaleContext'

/**
 * Suspense fallback shown while a lazily-loaded route chunk downloads.
 * `fullPage` fills the viewport (top-level routes); otherwise it fills the
 * staff console content area so the sidebar stays put during tab switches.
 */
export function RouteFallback({ fullPage = false }: { fullPage?: boolean }) {
  const t = useT()
  return (
    <div
      role="status"
      style={{
        minHeight: fullPage ? '100vh' : '60vh',
        flex: 1,
        display: 'grid',
        placeItems: 'center',
        font: "500 14px var(--font-body)",
        color: 'var(--ink-muted)',
      }}
    >
      {t('common.loading')}
    </div>
  )
}
