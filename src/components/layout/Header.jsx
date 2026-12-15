import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useNotifications } from '../../hooks/useNotifications'
import { PATHS } from '../../routes/paths'
import { getInitials } from '../../utils/formatters'

export default function Header({
  portalMode = 'user',
  onToggleSidebar,
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  onOpenProfile,
  onFilterChange,
  onShowToast,
  onLogout,
}) {
  const navigate = useNavigate()
  const { user: authUser } = useAuth()
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const activeUser = authUser || { name: 'User', role: 'user', id: '' }
  const initials = getInitials(activeUser?.name, portalMode === 'admin' ? 'AD' : 'NY')
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false)
  const profileRef = useRef(null)
  const notifRef = useRef(null)
  const notificationsPath =
    portalMode === 'admin' ? PATHS.ADMIN_NOTIFICATIONS : PATHS.USER_NOTIFICATIONS

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifDropdownOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (profileDropdownOpen) setProfileDropdownOpen(false)
        if (notifDropdownOpen) setNotifDropdownOpen(false)
        if (profileDropdownOpen || notifDropdownOpen) return
      }
      if (
        portalMode !== 'admin' &&
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        document.getElementById('header-search-input')?.focus()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [profileDropdownOpen, notifDropdownOpen, portalMode])

  return (
    <header className="h-16 bg-surface border-b border-borderDefault/70 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Left: Hamburger Menu Toggle + Admin Network Volume Pill */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle Sidebar"
          className={`p-1.5 text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer flex items-center justify-center ${
            portalMode === 'admin'
              ? 'w-9 h-9 rounded-xl border border-borderDefault bg-subtle/40 hover:bg-subtle'
              : ''
          }`}
        >
          <svg className="w-5 h-5 text-inkPrimary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {portalMode === 'admin' && (
          <div className="hidden lg:inline-flex items-center gap-1.5 text-xs">
            <span className="text-inkMuted font-medium">Total Network Volume:</span>
            <span className="font-bold text-[#081B4B] dark:text-white tabular-nums">
              ₹4,86,93,977.34
            </span>
          </div>
        )}
      </div>

      {/* Center: Search Bar with '/' keyboard shortcut (User portal only) */}
      {portalMode !== 'admin' ? (
        <div className="flex-1 max-w-xl mx-auto px-4 flex justify-center">
          <div className="relative w-full max-w-lg">
            <svg
              className="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              id="header-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search bills, billers, transactions..."
              className="w-full h-10 pl-10 pr-10 rounded-xl bg-[#F0F4FA] dark:bg-[#14264B]/60 border border-[#DCE4F0] dark:border-[#1E335E] text-[13.5px] text-inkPrimary placeholder:text-inkMuted/80 focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all shadow-2xs"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center size-5 text-xs text-inkMuted font-mono bg-surface dark:bg-panel rounded border border-borderDefault shadow-2xs">
              /
            </kbd>
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: Controls */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Notification Bell Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setProfileDropdownOpen(false)
              setNotifDropdownOpen((prev) => !prev)
            }}
            title="Notifications"
            aria-label="Notifications"
            aria-expanded={notifDropdownOpen}
            aria-haspopup="menu"
            className="relative p-1.5 text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer flex items-center justify-center rounded-lg hover:bg-subtle"
          >
            <svg className="w-5 h-5 text-inkPrimary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#E6552B] absolute top-1 right-1 ring-2 ring-surface" />
            )}
          </button>

          {notifDropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-surface border border-borderDefault rounded-2xl shadow-2xl p-3 z-30 animate-fade-in">
              <div className="flex items-center justify-between px-1 pb-2.5 border-b border-borderSubtle">
                <div className="flex items-center gap-2">
                  <h4 className="text-[13.5px] font-bold text-inkPrimary">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="text-[10.5px] font-bold text-[#E6552B] bg-[#E6552B]/10 px-2 py-0.5 rounded-full">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await markAllAsRead()
                        onShowToast?.('All notifications marked as read')
                      } catch {
                        onShowToast?.('Failed to mark notifications as read')
                      }
                    }}
                    className="text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="py-2 space-y-1 max-h-64 overflow-y-auto">
                {notifications.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={async () => {
                      if (item.unread) {
                        try {
                          await markAsRead(item.id)
                        } catch {
                          // ignore transient error when navigating
                        }
                      }
                      setNotifDropdownOpen(false)
                      navigate(notificationsPath, { state: { selectedNotificationId: item.id } })
                    }}
                    className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer flex items-start gap-2.5 ${
                      item.unread
                        ? 'bg-[#EEF2FB]/55 dark:bg-[#1A2D5A]/40 hover:bg-[#EEF2FB]'
                        : 'hover:bg-subtle'
                    }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                        item.unread ? 'bg-[#E6552B]' : 'bg-borderDefault'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-inkPrimary truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-inkMuted truncate mt-0.5">
                        {item.reference || item.message}
                      </p>
                      <p className="text-[10px] text-inkMuted mt-0.5">{item.timestamp}</p>
                    </div>
                  </button>
                ))}
                {notifications.length === 0 && (
                  <p className="text-xs text-inkMuted text-center py-4">
                    No notifications yet
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setNotifDropdownOpen(false)
                  navigate(notificationsPath)
                }}
                className="w-full mt-1 py-2 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                View All Notifications
              </button>
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={onToggleTheme}
          title="Switch Theme"
          aria-label="Switch Theme"
          className="p-1.5 text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer flex items-center justify-center"
        >
          {isDark ? (
            <svg className="w-5 h-5 text-inkPrimary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-inkPrimary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        {/* Avatar + Down Chevron */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setNotifDropdownOpen(false)
              setProfileDropdownOpen((prev) => !prev)
            }}
            aria-label="User Profile Menu"
            aria-expanded={profileDropdownOpen}
            aria-haspopup="menu"
            className={`flex items-center gap-1.5 cursor-pointer group ${
              portalMode === 'admin'
                ? 'px-1.5 py-1 rounded-xl border border-borderDefault bg-surface hover:border-brand/40 shadow-2xs'
                : 'p-0.5'
            }`}
          >
            {portalMode === 'admin' ? (
              <>
                <span className="relative size-7 rounded-lg bg-[#081B4B] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {activeUser?.role || 'AD'}
                  <span
                    className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-surface absolute -bottom-0.5 -right-0.5"
                    aria-hidden="true"
                  />
                </span>
                <span className="hidden sm:inline text-xs font-bold text-inkPrimary px-0.5">
                  {activeUser?.role || 'AD'}
                </span>
              </>
            ) : (
              <span
                className="size-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs ring-1 ring-borderDefault"
                style={{ background: 'linear-gradient(135deg, #0F1E3D 0%, #2E489E 100%)' }}
              >
                {initials}
              </span>
            )}
            <svg className={`w-3.5 h-3.5 text-inkMuted group-hover:text-inkPrimary transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {/* Profile Dropdown Popover (Designed NYRO Executive Style) */}
          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-surface border border-borderDefault rounded-2xl shadow-2xl p-3 z-30 animate-fade-in">
              {/* Header Profile Identity Card */}
              <div className="p-3 rounded-xl bg-subtle border border-borderDefault mb-2 relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0F1E3D] via-[#2E489E] to-[#E6552B]" />
                <div className="flex items-center gap-2.5 mt-0.5">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0F1E3D] to-[#2E489E] flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13.5px] font-bold text-inkPrimary truncate">
                        {activeUser?.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="text-inkMuted hover:text-inkPrimary p-0.5 rounded cursor-pointer"
                        aria-label="Close"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[11px] font-semibold text-brand">{activeUser?.role}</span>
                      <span className="text-inkMuted text-[10px]">·</span>
                      <span className="text-[10.5px] font-mono text-inkMuted">ID #{activeUser?.id}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu List */}
              <div className="space-y-1">
                {/* 1. My Profile */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false)
                    onOpenProfile()
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-semibold text-inkPrimary hover:bg-subtle hover:text-brand transition-colors cursor-pointer text-left group"
                >
                  <div className="flex items-center gap-2.5">
                    <svg className="w-4 h-4 text-inkMuted group-hover:text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>My Profile</span>
                  </div>
                  <span className="text-[10px] font-bold text-brand bg-brandTint px-1.5 py-0.5 rounded border border-brand/20">
                    KYC
                  </span>
                </button>

                {/* 2. My Commission */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false)
                    onFilterChange?.('Commission')
                    onShowToast('Viewing My Commission ledger')
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-inkSecondary hover:bg-subtle hover:text-inkPrimary transition-colors cursor-pointer text-left group"
                >
                  <svg className="w-4 h-4 text-inkMuted group-hover:text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                  <span>My Commission</span>
                </button>

                {/* 3. Log Out */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false)
                    onLogout?.()
                    onShowToast?.('Logged out safely. Please sign in with OTP.')
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left border-t border-borderSubtle mt-1 pt-2 group"
                >
                  <svg className="w-4 h-4 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                    <line x1="12" y1="2" x2="12" y2="12" />
                  </svg>
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
