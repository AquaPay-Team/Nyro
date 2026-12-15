import { useContext } from 'react'
import { NotificationContext } from '../context/NotificationContext'

const NOOP_CONTEXT = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  portalMode: 'user',
  refreshNotifications: async () => [],
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {},
  clearReadNotifications: async () => {},
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  return ctx || NOOP_CONTEXT
}
