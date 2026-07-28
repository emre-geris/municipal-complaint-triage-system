import { Suspense, useEffect, useRef, useState } from 'react'
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'

import { useLogout, useMe } from '../../api/auth'
import { useStaffStats } from '../../api/staff'
import { NotificationsBell } from '../../components/layout/NotificationsBell'
import {
  Clock,
  initials,
  ROLE_LABELS,
  WeatherChip,
} from '../../components/layout/TopbarWidgets'
import {
  IconBarChart,
  IconDashboard,
  IconFlag,
  IconLogout,
  IconMapPin,
  IconMenu,
  IconSearch,
} from '../../components/ui/icons'
import { RouteFallback } from '../../components/ui/RouteFallback'
import { SidebarSkyline } from '../../components/ui/SidebarSkyline'
import shell from '../../components/layout/AppShell.module.css'
import styles from './StaffShell.module.css'

const NAV_ITEMS = [
  { key: 'ozet', to: '/personel', end: true, label: 'Genel Bakış', icon: IconDashboard },
  { key: 'triyaj', to: '/personel/triyaj', end: false, label: 'Triyaj', icon: IconFlag },
  { key: 'harita', to: '/personel/harita', end: false, label: 'Harita', icon: IconMapPin },
  {
    key: 'raporlar',
    to: '/personel/raporlar',
    end: false,
    label: 'Raporlar',
    icon: IconBarChart,
  },
] as const

type TabKey = (typeof NAV_ITEMS)[number]['key']

/* The Raporlar sub is computed live: "<current month> · son 30 gün". */
const TITLES: Record<TabKey, [title: string, sub: string]> = {
  ozet: ['Genel Bakış', 'Bugün · tüm birimler'],
  triyaj: ['Triyaj', 'Şikayetleri değerlendirin ve yönlendirin'],
  harita: ['Harita', 'İstanbul geneli şikayet dağılımı'],
  raporlar: ['Raporlar', ''],
}

/**
 * Staff console chrome (Personel Konsolu): staff sidebar with sliding nav
 * indicator, Triyaj open-count badge and session user card; topbar with
 * per-tab title, real complaint search (⌘K), bell, live clock and weather.
 */
export function StaffShell() {
  const [collapsed, setCollapsed] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { data: user } = useMe()
  const logout = useLogout()
  const { data: stats } = useStaffStats()
  const searchRef = useRef<HTMLInputElement>(null)

  const tab: TabKey = location.pathname.startsWith('/personel/triyaj')
    ? 'triyaj'
    : location.pathname.startsWith('/personel/harita')
      ? 'harita'
      : location.pathname.startsWith('/personel/raporlar')
        ? 'raporlar'
        : 'ozet'
  const pageTitle = TITLES[tab][0]
  const pageSub =
    tab === 'raporlar'
      ? `${new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })} · dönemsel rapor`
      : TITLES[tab][1]
  const navIndex = NAV_ITEMS.findIndex((item) => item.key === tab)
  const openCount = stats?.open_count ?? 0

  // Search reflects the triage ?q= filter; Enter re-runs it, ⌘K/Ctrl+K focuses.
  const urlQuery = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)
  useEffect(() => setQuery(urlQuery), [urlQuery])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submitSearch = () => {
    const q = query.trim()
    navigate(q ? `/personel/triyaj?q=${encodeURIComponent(q)}` : '/personel/triyaj')
  }

  const handleLogout = () => {
    logout.mutate(undefined, { onSuccess: () => navigate('/') })
  }

  return (
    <div className={shell.shell}>
      <div
        className={navOpen ? 'sidebar-backdrop is-open' : 'sidebar-backdrop'}
        onClick={() => setNavOpen(false)}
      />
      <aside
        className={[
          'app-sidebar',
          navOpen ? 'is-open' : '',
          shell.sidebar,
          collapsed ? `${shell.collapsed} ${styles.collapsed}` : '',
        ].join(' ')}
      >
        <div aria-hidden="true" className={shell.sidebarGlow} />
        <div className={shell.brandRow}>
          <div className={shell.brandTile}>
            <span className={styles.brandGlyph}>Ş</span>
          </div>
          <div className={`${shell.label} ${shell.brandText}`}>
            <div className={shell.brandName}>Şehir Masası</div>
            <div className={shell.brandSub}>İBB · İSTANBUL</div>
          </div>
          <button
            className={`app-collapse ${shell.collapseBtn}`}
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
          >
            {collapsed ? '»' : '«'}
          </button>
        </div>

        <div className={shell.menuLabel}>MENÜ</div>

        <nav className={styles.nav}>
          <div
            aria-hidden="true"
            className={styles.navIndicator}
            style={{ transform: `translateY(${navIndex * 50}px)` }}
          />
          {NAV_ITEMS.map(({ key, to, end, label, icon: Icon }) => (
            <NavLink
              key={key}
              to={to}
              end={end}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
              }
            >
              <Icon size={18} />
              <span className={shell.label}>{label}</span>
              {key === 'triyaj' && openCount > 0 && (
                <span className={`${shell.label} ${styles.navBadge}`}>{openCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <SidebarSkyline opacity={collapsed ? 0 : 1} />

        <div className={shell.sidebarFooter}>
          <div className={shell.footerRule} />
          <div className={shell.userCard}>
            <div className={shell.avatar}>{user ? initials(user.full_name) : '•'}</div>
            <div className={`${shell.label} ${shell.userMeta}`}>
              <div className={shell.userName}>{user?.full_name ?? 'Personel'}</div>
              <div className={shell.userRole}>
                {user ? (ROLE_LABELS[user.role] ?? user.role) : 'Oturum yok'}
              </div>
            </div>
            {user && (
              <button
                onClick={handleLogout}
                aria-label="Çıkış"
                className={shell.logoutBtn}
              >
                <IconLogout size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className={shell.main}>
        <header className={`sconsole-topbar ${shell.topbar}`}>
          <button
            className={`app-hamburger ${shell.hamburger}`}
            onClick={() => setNavOpen((value) => !value)}
            aria-label="Menüyü aç"
          >
            <IconMenu size={20} />
          </button>
          <div className={styles.titleBlock}>
            <div className={styles.pageTitle}>{pageTitle}</div>
            <div className={styles.pageSub}>{pageSub}</div>
          </div>
          <div className={shell.topbarRight}>
            <label className={`topbar-search ${styles.search}`}>
              <IconSearch size={17} style={{ flex: 'none' }} />
              <input
                ref={searchRef}
                className={styles.searchInput}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') submitSearch()
                }}
                placeholder="Ara: Şikayet, adres, birim…"
                aria-label="Şikayet ara"
              />
              <span className={styles.searchKbd}>⌘K</span>
            </label>
            <NotificationsBell
              complaintHref={(id) => `/personel/triyaj?ac=${id}`}
            />
            <div className={`topbar-meta ${shell.divider}`} />
            <Clock />
            <WeatherChip />
          </div>
        </header>
        <main className={styles.content}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
