import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'

import { useLogout, useMe } from '../../api/auth'
import { useWeather, type WeatherKind } from '../../api/weather'
import {
  IconBell,
  IconChat,
  IconChevronLeft,
  IconCloud,
  IconFog,
  IconLeaf,
  IconList,
  IconLogout,
  IconMenu,
  IconPartlyCloudy,
  IconRain,
  IconSearch,
  IconSnow,
  IconStorm,
  IconSun,
} from '../ui/icons'
import { SidebarSkyline } from '../ui/SidebarSkyline'
import styles from './AppShell.module.css'

const NAV_ITEMS = [
  { to: '/sikayet-bildir', label: 'Şikayet Bildir', icon: IconChat },
  { to: '/sikayetlerim', label: 'Şikayetlerim', icon: IconList },
  { to: '/sorgula', label: 'Şikayet Sorgula', icon: IconSearch },
] as const

const ROLE_LABELS: Record<string, string> = {
  citizen: 'Vatandaş',
  staff: 'Personel',
  admin: 'Yönetici',
}

function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('tr')
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

const WEATHER_ICONS: Record<WeatherKind, typeof IconSun> = {
  sun: IconSun,
  partly: IconPartlyCloudy,
  cloud: IconCloud,
  fog: IconFog,
  rain: IconRain,
  snow: IconSnow,
  storm: IconStorm,
}

function WeatherChip() {
  const { data: weather } = useWeather()
  if (!weather) return null
  const Icon = WEATHER_ICONS[weather.kind]
  const tone =
    weather.kind === 'sun' || weather.kind === 'partly'
      ? styles.weatherSun
      : styles.weatherCool
  return (
    <div className={`topbar-meta ${styles.weatherChip}`}>
      <Icon size={22} className={tone} style={{ flex: 'none' }} />
      <div style={{ lineHeight: 1.15 }}>
        <div className={styles.weatherTemp}>{weather.temperature}°C</div>
        <div className={styles.weatherLabel}>{weather.label}</div>
      </div>
    </div>
  )
}

function Clock() {
  const now = useClock()
  const date = now.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const weekday = now.toLocaleDateString('tr-TR', { weekday: 'short' })
  const time = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className={`topbar-meta ${styles.clock}`}>
      <div className={styles.clockDate}>
        {date}, {weekday}
      </div>
      <div className={styles.clockTime}>{time}</div>
    </div>
  )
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
            aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
          >
            {collapsed ? '›' : '‹'}
          </button>
        </div>

        <div className={styles.menuLabel}>MENÜ</div>

        <nav className={styles.nav}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
              }
            >
              <Icon size={18} />
              <span className={styles.label}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <SidebarSkyline opacity={collapsed ? 0 : 1} />

        <div className={styles.sidebarFooter}>
          <div className={styles.footerRule} />
          <div className={styles.userCard}>
            <div className={styles.avatar}>{user ? initials(user.full_name) : '•'}</div>
            <div className={`${styles.label} ${styles.userMeta}`}>
              <div className={styles.userName}>{user?.full_name ?? 'Misafir'}</div>
              <div className={styles.userRole}>
                {user ? (ROLE_LABELS[user.role] ?? user.role) : 'Oturum yok'}
              </div>
            </div>
            {user && (
              <button
                onClick={handleLogout}
                aria-label="Çıkış"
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
            aria-label="Menüyü aç"
          >
            <IconMenu size={20} />
          </button>
          <div className={styles.crumbGroup}>
            <button
              onClick={() => navigate('/')}
              aria-label="Ana sayfaya dön"
              className={`tb-back ${styles.backBtn}`}
            >
              <IconChevronLeft size={15} style={{ flex: 'none' }} />
              Ana Sayfa
            </button>
            <span className={`tb-crumb ${styles.crumb}`}>{title}</span>
          </div>
          <div className={styles.topbarRight}>
            {bell ?? (
              <button
                aria-label="Bildirimler"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  border: '1px solid var(--topbar-border)',
                  background: 'var(--surface)',
                  color: 'var(--topbar-icon)',
                  cursor: 'pointer',
                  position: 'relative',
                  boxShadow: 'var(--shadow-tiny)',
                }}
              >
                <IconBell size={19} style={{ verticalAlign: '-4px' }} />
              </button>
            )}
            <div className={`topbar-meta ${styles.divider}`} />
            <Clock />
            <WeatherChip />
          </div>
        </header>
        <main className={styles.content}>
          {children}
          <div className={styles.kvkkFootnote}>
            Kişisel veriler KVKK kapsamında korunur · İBB Şehir Masası
          </div>
        </main>
      </div>
    </div>
  )
}
