import { apiClient } from '../../core/http/apiClient'

export const NOTIFICATION_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'wallet', label: 'Wallet & UPI' },
  { id: 'settlement', label: 'Settlements' },
  { id: 'payout', label: 'Payouts' },
  { id: 'bbps', label: 'BBPS & Services' },
  { id: 'kyc', label: 'KYC & Compliance' },
  { id: 'user', label: 'Users & Onboarding' },
  { id: 'security', label: 'Security & System' },
]

function normalizeNotification(item, index = 0) {
  const isRead =
    typeof item?.read === 'boolean'
      ? item.read
      : typeof item?.isRead === 'boolean'
        ? item.isRead
        : typeof item?.unread === 'boolean'
          ? !item.unread
          : false

  return {
    id: item?.id ?? item?._id ?? `notif-${index}`,
    title: item?.title || 'Notification',
    message: item?.message || item?.body || item?.description || '',
    category: String(item?.category || 'security').toLowerCase(),
    reference: item?.reference || item?.ref || item?.txnId || '',
    timestamp: item?.timestamp || item?.createdAt || item?.created_at || '',
    unread: !isRead,
  }
}

/**
 * Production Notification Service
 * All notifications, read states, and deletions are backed strictly by backend APIs.
 */
export const notificationService = {
  async list({ portalMode = 'user', page = 1, limit = 50 } = {}) {
    try {
      const res = await apiClient.get('/notifications', {
        params: {
          portal: portalMode,
          page,
          limit,
        },
      })
      const data = res?.data || res
      const rawItems = Array.isArray(data)
        ? data
        : data?.items || data?.notifications || data?.data || []
      return Array.isArray(rawItems) ? rawItems.map(normalizeNotification) : []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async markAsRead(id) {
    const res = await apiClient.patch(`/notifications/${id}`, { read: true, unread: false })
    return res?.data || res
  },

  async markAllRead(portalMode = 'user') {
    const res = await apiClient.patch('/notifications/read-all', { portal: portalMode })
    return res?.data || res
  },

  async remove(id) {
    const res = await apiClient.delete(`/notifications/${id}`)
    return res?.data || res
  },

  async clearRead(portalMode = 'user') {
    const res = await apiClient.delete('/notifications/read', {
      params: { portal: portalMode },
    })
    return res?.data || res
  },
}
