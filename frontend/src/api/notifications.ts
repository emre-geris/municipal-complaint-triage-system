import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useLocale } from '../i18n/LocaleContext'
import { appConfig } from '../config/appConfig'
import { api } from './client'
import type { Notification, NotificationList } from './types'

/** 30 s polling per the architecture decision (no SSE at MVP scale). The
 *  locale is part of the key so switching language refetches the bodies,
 *  which the backend renders in the reader's language. */
export function useNotifications(enabled: boolean) {
  const { locale } = useLocale()
  return useQuery<NotificationList>({
    queryKey: ['notifications', locale],
    queryFn: () => api.get<NotificationList>('/notifications'),
    enabled,
    refetchInterval: appConfig.notificationsPollMs,
  })
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: number) =>
      api.patch<Notification>(`/notifications/${notificationId}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<void>('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}
