import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'

import { useLogout, useMe } from '../../api/auth'
import {
  IconChat,
  IconChevronLeft,
  IconLeaf,
  IconList,
  IconLogout,
  IconMenu,
  IconSearch,
} from '../ui/icons'
import type { TranslationKey } from '../../i18n/dictionaries/tr'
import { useT } from '../../i18n/LocaleContext'
import { SidebarSkyline } from '../ui/SidebarSkyline'
import { LocaleSwitcher } from './LocaleSwitcher'
import { NotificationsBell } from './NotificationsBell'
import { Clock, initials, WeatherChip } from './TopbarWidgets'
import styles from './AppShell.module.css'

const NAV_ITEMS = [
  { to: '/sikayet-bildir', labelKey: 'nav.report', icon: IconChat },
  { to: '/sikayetlerim', labelKey: 'nav.myComplaints', icon: IconList },
  { to: '/sorgula', labelKey: 'nav.track', icon: IconSearch },
] as const satisfies readonly { labelKey: TranslationKey; [k: string]: unknown }[]

const ROLE_KEY: Record<string, TranslationKey> = {
  staff: 'staff.role.staff',
  admin: 'staff.role.admin',
  citizen: 'staff.role.citizen',
}

export interface AppShellProps {
  title: string
  /** Topbar slot for the notifications bell (own feature component) */
  bell?: ReactNode
  children: ReactNode
}

/**
 * Citizen app chrome: light sidebar (citizen menu, skyline, session user
 * card) + sticky topbar (back button, crumb, bell, live clock and weather).
 * Per the 2026-07-13 decisions this replaces the prototype's staff nav
 * leakage and fake search/weather/user data.
 */
export function AppShell({ title, bell, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const navigate = useNavigate()
  const t = useT()
  const { data: user } = useMe()
  const logout = useLogout()

  const handleLogout = () => {
    logout.mutate(undefined, { onSuccess: () => navigate('/') })
  }

  return (
    <div className={styles.shell}>
      <div
        className={navOpen ? 'sidebar-backdrop is-open' : 'sidebar-backdrop'}
        onClick={() => setNavOpen(false)}
      />
      <aside
        className={[
          'app-sidebar',
          navOpen ? 'is-open' : '',
          styles.sidebar,
          collapsed ? styles.collapsed : '',
        ].join(' ')}
      >
        <div aria-hidden="true" className={styles.sidebarGlow} />
        <div className={styles.brandRow}>
          <div className={styles.brandTile}>
            <IconLeaf size={19} />
          </div>
          <div className={`${styles.label} ${styles.brandText}`}>
            <div className={styles.brandName}>Şehir Masası</div>
            <div className={styles.brandSub}>İBB · İSTANBUL</div>
          </div>
          <button
            className={`app-collapse ${styles.collapseBtn}`}
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t('staff.nav.expand') : t('staff.nav.collapse')}
          >
            {collapsed ? '›' : '‹'}
          </button>
        </div>

        <div className={styles.menuLabel}>{t('staff.nav.menu')}</div>

        <nav className={styles.nav}>
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
              }
            >
              <Icon size={18} />
              <span className={styles.label}>{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        <SidebarSkyline opacity={collapsed ? 0 : 1} />

        <div className={styles.sidebarFooter}>
          <div className={styles.footerRule} />
          <div className={styles.userCard}>
            <div className={styles.avatar}>{user ? initials(user.full_name) : '•'}</div>
            <div className={`${styles.label} ${styles.userMeta}`}>
              <div className={styles.userName}>{user?.full_name ?? t('shell.guest')}</div>
              <div className={styles.userRole}>
                {user ? t(ROLE_KEY[user.role] ?? 'staff.role.citizen') : t('staff.user.nosession')}
              </div>
            </div>
            {user && (
              <button
                onClick={handleLogout}
                aria-label={t('staff.logout')}
                className={styles.logoutBtn}
              >
                <IconLogout size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={`sconsole-topbar ${styles.topbar}`}>
          <button
            className={`app-hamburger ${styles.hamburger}`}
            onClick={() => setNavOpen((value) => !value)}
            aria-label={t('staff.nav.open')}
          >
            <IconMenu size={20} />
          </button>
          <div className={styles.crumbGroup}>
            <button
              onClick={() => navigate('/')}
              aria-label={t('shell.backHome')}
              className={`tb-back ${styles.backBtn}`}
            >
              <IconChevronLeft size={15} style={{ flex: 'none' }} />
              {t('shell.home')}
            </button>
            <span className={`tb-crumb ${styles.crumb}`}>{title}</span>
          </div>
          <div className={styles.topbarRight}>
            {bell ?? <NotificationsBell />}
            <LocaleSwitcher />
            <div className={`topbar-meta ${styles.divider}`} />
            <Clock />
            <WeatherChip />
          </div>
        </header>
        <main className={styles.content}>
          {children}
          <div className={styles.kvkkFootnote}>{t('shell.kvkkFootnote')}</div>
        </main>
      </div>
    </div>
  )
}
