import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCheck,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useNotifications } from '../../hooks/useNotifications'
import { useToast } from '../../hooks/useToast'
import { NOTIFICATION_CATEGORIES } from '../../services/notifications/notificationService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { PATHS } from '../../routes/paths'

function getCategoryLabel(categoryId) {
  const found = NOTIFICATION_CATEGORIES.find((c) => c.id === categoryId)
  if (found) return found.label
  if (!categoryId) return 'General'
  return String(categoryId).charAt(0).toUpperCase() + String(categoryId).slice(1)
}

/**
 * Simple Production Notifications Page (/user/notifications & /admin/notifications)
 */
export default function NotificationsPage({ portalMode: explicitPortalMode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useToast()
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    portalMode: contextPortalMode,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearReadNotifications,
  } = useNotifications()

  const activePortal = explicitPortalMode || contextPortalMode || 'user'
  const dashboardPath =
    activePortal === 'admin' ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD

  const [statusTab, setStatusTab] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedNotification, setSelectedNotification] = useState(null)

  useEffect(() => {
    const targetId = location.state?.selectedNotificationId
    if (!targetId || notifications.length === 0) return
    const match = notifications.find((n) => n.id === targetId)
    if (match) {
      setSelectedNotification({ ...match, unread: false })
    }
  }, [location.state, notifications])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && selectedNotification) {
        setSelectedNotification(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNotification])

  const counts = useMemo(() => {
    const unread = notifications.filter((n) => n.unread).length
    const read = notifications.length - unread
    return {
      all: notifications.length,
      unread,
      read,
    }
  }, [notifications])

  const categoryOptions = useMemo(() => {
    const knownIds = new Set(NOTIFICATION_CATEGORIES.map((c) => c.id))
    const dynamicExtras = []
    notifications.forEach((n) => {
      if (n.category && !knownIds.has(n.category)) {
        knownIds.add(n.category)
        dynamicExtras.push({ id: n.category, label: getCategoryLabel(n.category) })
      }
    })
    return [...NOTIFICATION_CATEGORIES, ...dynamicExtras]
  }, [notifications])

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return notifications.filter((item) => {
      if (statusTab === 'unread' && !item.unread) return false
      if (statusTab === 'read' && item.unread) return false
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      if (!q) return true

      return [item.title, item.message, item.reference, item.category]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    })
  }, [notifications, statusTab, categoryFilter, searchQuery])

  const handleOpenNotification = async (item) => {
    setSelectedNotification({ ...item, unread: false })
    if (item.unread) {
      try {
        await markAsRead(item.id)
      } catch (err) {
        showToast(sanitizeErrorMessage(err, 'Failed to mark notification as read'))
      }
    }
  }

  const handleDelete = async (id, e) => {
    e?.stopPropagation()
    try {
      await deleteNotification(id)
      if (selectedNotification?.id === id) {
        setSelectedNotification(null)
      }
      showToast('Notification deleted')
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to delete notification'))
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead()
      showToast('All notifications marked as read')
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to mark notifications as read'))
    }
  }

  const handleClearRead = async () => {
    try {
      await clearReadNotifications()
      showToast('Cleared read notifications')
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to clear read notifications'))
    }
  }

  const handleRefresh = async () => {
    await refreshNotifications()
  }

  return (
    <section
      aria-label="Notifications"
      className="space-y-5"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Breadcrumb & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={() => navigate(dashboardPath)}
              className="text-inkSecondary hover:text-brand font-medium transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span className="text-inkMuted">·</span>
            <span className="font-semibold text-brand">Notifications</span>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-inkPrimary">
              Notifications
            </h1>

            {unreadCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-[#E6552B]/10 text-[#E6552B] border-[#E6552B]/25">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E6552B]" />
                {unreadCount} Unread
              </span>
            )}
          </div>

          <p className="text-[13px] text-inkMuted">
            {activePortal === 'admin'
              ? 'Monitor platform-wide admin alerts for KYC submissions, payouts, registrations, and fund requests.'
              : 'Read, search, and manage your account notifications.'}
          </p>
        </div>

        {/* Top Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(dashboardPath)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all as read</span>
            </button>
          )}

          {counts.read > 0 && (
            <button
              type="button"
              onClick={handleClearRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-500/10 text-xs font-semibold text-inkSecondary transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Notifications Container */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        {/* Filter & Search Toolbar */}
        <div className="p-4 sm:px-6 border-b border-borderDefault flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 bg-subtle/40">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Tabs: All / Unread / Read */}
            <div
              role="tablist"
              aria-label="Notification read status"
              className="inline-flex items-center p-1 rounded-xl bg-surface border border-borderDefault"
            >
              {[
                { id: 'all', label: 'All', count: counts.all },
                { id: 'unread', label: 'Unread', count: counts.unread },
                { id: 'read', label: 'Read', count: counts.read },
              ].map((tab) => {
                const isActive = statusTab === tab.id
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setStatusTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#243C88] text-white shadow-2xs'
                        : 'text-inkSecondary hover:text-inkPrimary'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 rounded-full text-[10px] tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-subtle text-inkMuted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* All Category Filter */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-surface border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none focus:border-brand cursor-pointer"
            >
              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative w-full xl:w-80">
            <Search className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notifications..."
              aria-label="Search notifications"
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-surface border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-inkMuted hover:text-inkPrimary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="m-4 sm:mx-6 p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-lg bg-surface border border-borderDefault text-xs font-semibold text-inkPrimary hover:bg-subtle cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && notifications.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center gap-2.5 text-inkMuted">
            <Loader2 className="w-6 h-6 animate-spin text-brand" />
            <p className="text-xs font-medium">Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-subtle border border-borderDefault flex items-center justify-center mx-auto text-inkMuted">
              <Bell className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-inkPrimary">
                {notifications.length === 0
                  ? 'No notifications yet'
                  : 'No matching notifications'}
              </h3>
              <p className="text-xs text-inkMuted max-w-md mx-auto">
                {notifications.length === 0
                  ? activePortal === 'admin'
                    ? 'Real-time admin alerts from KYC submissions, Rupay UPI requests, payouts, and registrations will appear here.'
                    : 'Real-time notifications from your account activity will appear here.'
                  : 'Try changing the status tab, category, or search term.'}
              </p>
            </div>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusTab('all')
                  setCategoryFilter('all')
                  setSearchQuery('')
                }}
                className="px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          /* Simple Notification List: Read + Delete only */
          <ul className="divide-y divide-borderSubtle">
            {filteredNotifications.map((item) => (
              <li
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenNotification(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleOpenNotification(item)
                  }
                }}
                className={`p-4 sm:px-6 transition-colors cursor-pointer flex items-start justify-between gap-4 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand ${
                  item.unread
                    ? 'bg-[#EEF2FB]/45 dark:bg-[#1A2D5A]/35 hover:bg-[#EEF2FB]/75 dark:hover:bg-[#1A2D5A]/55'
                    : 'hover:bg-subtle/60'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="relative w-9 h-9 rounded-xl border border-borderDefault bg-subtle/70 text-inkSecondary flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                    {item.unread && (
                      <span
                        aria-label="Unread indicator"
                        className="w-2.5 h-2.5 rounded-full bg-[#E6552B] ring-2 ring-surface absolute -top-1 -right-1"
                      />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm tracking-tight text-inkPrimary ${
                          item.unread ? 'font-bold' : 'font-semibold'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-subtle text-inkSecondary border border-borderDefault">
                        {getCategoryLabel(item.category)}
                      </span>
                    </div>

                    {item.message && (
                      <p className="text-[13px] text-inkSecondary leading-relaxed">
                        {item.message}
                      </p>
                    )}

                    {(item.timestamp || item.reference) && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-inkMuted">
                        {item.timestamp && (
                          <span className="font-medium tabular-nums">{item.timestamp}</span>
                        )}
                        {item.timestamp && item.reference && <span>·</span>}
                        {item.reference && (
                          <span className="font-mono text-[11px] text-inkSecondary">
                            {item.reference}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Only Delete Action */}
                <button
                  type="button"
                  onClick={(e) => handleDelete(item.id, e)}
                  aria-label={`Delete ${item.title}`}
                  title="Delete notification"
                  className="p-2 rounded-lg border border-borderDefault bg-surface hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-500/10 text-inkMuted transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Simple Reader Modal */}
      {selectedNotification && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E3D]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedNotification(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="notification-detail-title"
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-surface border border-borderDefault shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-borderDefault flex items-center justify-between gap-3 bg-subtle/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#EEF2FB] dark:bg-blue-500/15 text-[#243C88] dark:text-blue-300 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="notification-detail-title"
                    className="text-sm font-bold text-inkPrimary truncate"
                  >
                    {selectedNotification.title}
                  </h2>
                  {selectedNotification.timestamp && (
                    <p className="text-[11px] text-inkMuted">{selectedNotification.timestamp}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                aria-label="Close notification"
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-subtle text-inkSecondary border border-borderDefault">
                  {getCategoryLabel(selectedNotification.category)}
                </span>
                {selectedNotification.reference && (
                  <span className="font-mono text-[11px] text-inkMuted">
                    {selectedNotification.reference}
                  </span>
                )}
              </div>

              <p className="text-[13px] text-inkSecondary leading-relaxed">
                {selectedNotification.message || 'No additional details provided.'}
              </p>
            </div>

            <div className="px-5 py-3.5 border-t border-borderDefault bg-subtle/30 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => handleDelete(selectedNotification.id, e)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedNotification(null)}
                className="px-4 py-2 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
