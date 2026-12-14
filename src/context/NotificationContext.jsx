import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { notificationService } from '../services/notifications/notificationService'
import { sanitizeErrorMessage } from '../utils/errorHandler'

export const NotificationContext = createContext(null)

/**
 * Shared Production Notification Provider synced across Sidebar, Header, and NotificationsPage.
 */
export function NotificationProvider({ children }) {
  const { isAdmin, isAuthenticated } = useAuth()
  const portalMode = isAdmin ? 'admin' : 'user'

  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const notificationsRef = useRef([])
  notificationsRef.current = notifications

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([])
      setError(null)
      return []
    }

    setIsLoading(true)
    setError(null)
    try {
      const items = await notificationService.list({ portalMode })
      setNotifications(items)
      return items
    } catch (err) {
      const message = sanitizeErrorMessage(err, 'Failed to load notifications.')
      setError(message)
      setNotifications([])
      return []
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, portalMode])

  useEffect(() => {
    refreshNotifications()
  }, [refreshNotifications])

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications]
  )

  const markAsRead = useCallback(async (id) => {
    const prev = notificationsRef.current
    const target = prev.find((item) => item.id === id)
    if (!target || !target.unread) return

    setNotifications((list) =>
      list.map((item) => (item.id === id ? { ...item, unread: false } : item))
    )
    try {
      await notificationService.markAsRead(id)
    } catch (err) {
      setNotifications(prev)
      throw err
    }
  }, [])

  const markAllAsRead = useCallback(async () => {
    const prev = notificationsRef.current
    if (!prev.some((item) => item.unread)) return

    setNotifications((list) => list.map((item) => ({ ...item, unread: false })))
    try {
      await notificationService.markAllRead(portalMode)
    } catch (err) {
      setNotifications(prev)
      throw err
    }
  }, [portalMode])

  const deleteNotification = useCallback(async (id) => {
    const prev = notificationsRef.current
    setNotifications((list) => list.filter((item) => item.id !== id))
    try {
      await notificationService.remove(id)
    } catch (err) {
      setNotifications(prev)
      throw err
    }
  }, [])

  const clearReadNotifications = useCallback(async () => {
    const prev = notificationsRef.current
    if (prev.every((item) => item.unread)) return

    setNotifications((list) => list.filter((item) => item.unread))
    try {
      await notificationService.clearRead(portalMode)
    } catch (err) {
      setNotifications(prev)
      throw err
    }
  }, [portalMode])

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      error,
      portalMode,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearReadNotifications,
    }),
    [
      notifications,
      unreadCount,
      isLoading,
      error,
      portalMode,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearReadNotifications,
    ]
  )

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
