import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { useMe } from '../../api/auth'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../../api/notifications'
import type { Notification } from '../../api/types'
import { useLocale, useT } from '../../i18n/LocaleContext'
import { fmtDayTime } from '../../utils/dates'
import { IconBell } from '../ui/icons'
import styles from './NotificationsBell.module.css'

/**
 * Topbar notifications bell: prototype-exact button + badge, 30 s polling.
 * Guests get the bare bell that routes to login. Clicking an item marks it
 * read and jumps to the related complaint — Şikayetlerim by default, or
 * wherever `complaintHref` points (the staff shell targets the triage tab).
 */
export function NotificationsBell({
  complaintHref = (id: number) => `/sikayetlerim?ac=${id}`,
}: {
  complaintHref?: (complaintId: number) => string
} = {}) {
  const t = useT()
  const { locale } = useLocale()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { data: user } = useMe()
  const { data } = useNotifications(!!user)
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const unread = data?.unread_count ?? 0

  const handleBellClick = () => {
    if (!user) {
      navigate(`/giris?next=${encodeURIComponent(location.pathname)}`)
      return
    }
    setOpen((value) => !value)
  }

  const handleItemClick = (notification: Notification) => {
    if (!notification.is_read) markRead.mutate(notification.id)
    if (notification.complaint_id !== null) {
      setOpen(false)
      navigate(complaintHref(notification.complaint_id))
    }
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        aria-label={t('notif.title')}
        aria-expanded={open}
        className={styles.bellBtn}
        onClick={handleBellClick}
      >
        <IconBell size={19} style={{ verticalAlign: '-4px' }} />
        {unread > 0 && (
          <span className={styles.badge}>{unread > 9 ? '9+' : unread}</span>
        )}
      </button>
      {open && user && (
        <div className={`pop ${styles.panel}`} role="dialog" aria-label={t('notif.title')}>
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>{t('notif.title')}</span>
            {unread > 0 && (
              <button
                className={styles.markAllBtn}
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
              >
                {t('notif.markAll')}
              </button>
            )}
          </div>
          {data === undefined ? (
            <div className={styles.empty} role="status">
              {t('common.loading')}
            </div>
          ) : data.items.length > 0 ? (
            <div className={styles.list}>
              {data.items.map((notification) => (
                <button
                  key={notification.id}
                  className={`${styles.row} ${notification.is_read ? '' : styles.rowUnread}`}
                  onClick={() => handleItemClick(notification)}
                >
                  <span
                    className={notification.is_read ? styles.readDot : styles.unreadDot}
                    aria-hidden="true"
                  />
                  <span className={styles.rowMain}>
                    <span className={styles.rowBody}>{notification.body}</span>
                    <span className={styles.rowDate} style={{ display: 'block' }}>
                      {fmtDayTime(notification.created_at, locale)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>{t('notif.empty')}</div>
          )}
        </div>
      )}
    </div>
  )
}
