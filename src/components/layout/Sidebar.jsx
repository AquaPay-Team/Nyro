import { useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Logo from '../common/Logo'
import RoleNavigationSection from './RoleNavigationSection'
import { adminNavigationConfig, userNavigationConfig } from '../../config/roleNavigation'
import { useTenant } from '../../tenants/TenantProvider'
import { useNotifications } from '../../hooks/useNotifications'
import { usePortalServices } from '../../hooks/usePortalServices'
import { PATHS } from '../../routes/paths'

export default function Sidebar({
  portalMode = 'user',
  sidebarOpen,
  sidebarCollapsed = false,
  onExpandSidebar,
  onCloseSidebar,
  currentReport,
  onSelectReport,
  currentStatement,
  onSelectStatement,
  onLogout,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isFeatureEnabled } = useTenant()
  const { isPortalServiceEnabled } = usePortalServices()

  const navTree = useMemo(() => {
    const rawTree = portalMode === 'admin' ? adminNavigationConfig : userNavigationConfig
    return rawTree
      .filter((item) => !item.featureKey || isFeatureEnabled(item.featureKey))
      .map((item) => {
        if (item.type !== 'submenu') return item
        const enabledItems = (item.items || []).filter(
          (sub) =>
            (!sub.featureKey || isFeatureEnabled(sub.featureKey)) &&
            (portalMode === 'admin' || !sub.portalCode || isPortalServiceEnabled(sub.portalCode)),
        )
        return { ...item, items: enabledItems }
      })
      .filter((item) => item.type !== 'submenu' || item.items.length > 0)
  }, [portalMode, isFeatureEnabled, isPortalServiceEnabled])

  const [openSubmenu, setOpenSubmenu] = useState('sub-fund')
  const { unreadCount } = useNotifications()
  const notificationsPath =
    portalMode === 'admin' ? PATHS.ADMIN_NOTIFICATIONS : PATHS.USER_NOTIFICATIONS
  const isNotificationsActive = location.pathname === notificationsPath

  useEffect(() => {
    if (location.pathname.startsWith('/admin/master')) {
      setOpenSubmenu('sub-admin-master')
    } else if (location.pathname.startsWith('/admin/fund')) {
      setOpenSubmenu('sub-admin-fund')
    } else if (location.pathname.startsWith('/admin/reports')) {
      setOpenSubmenu('sub-admin-reports')
    } else if (location.pathname.startsWith('/admin/statement')) {
      setOpenSubmenu('sub-admin-statement')
    } else if (location.pathname.startsWith('/user/fund')) {
      setOpenSubmenu('sub-fund')
    } else if (location.pathname.startsWith('/user/services')) {
      setOpenSubmenu('sub-services')
    } else if (location.pathname.startsWith('/user/reports')) {
      setOpenSubmenu('sub-reports')
    } else if (location.pathname.startsWith('/user/statement')) {
      setOpenSubmenu('sub-statement')
    }
  }, [location.pathname])

  const handleSubmenuToggle = (id) => {
    if (sidebarCollapsed && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      onExpandSidebar?.()
      setOpenSubmenu(id)
      return
    }
    setOpenSubmenu((prev) => (prev === id ? null : id))
  }

  const renderIcon = (iconName, isActive = false) => {
    const mutedClass = isActive ? 'text-current' : 'text-inkMuted'
    switch (iconName) {
      case 'dashboard':
        return (
          <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 10h18" />
            <path d="M9 15h2" />
          </svg>
        )
      case 'user':
        return (
          <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )
      case 'settings':
        return (
          <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        )
      case 'fund':
        return (
          <svg className={`w-[18px] h-[18px] shrink-0 ${mutedClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 8h6M9 11.5h6M13.5 11.5c0 2.5-4.5 2.5-4.5 2.5l5 4" />
          </svg>
        )
      case 'services':
        return (
          <svg className={`w-[18px] h-[18px] shrink-0 ${mutedClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        )
      case 'report':
        return (
          <svg className={`w-[18px] h-[18px] shrink-0 ${mutedClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="8" y1="13" x2="16" y2="13" />
            <line x1="8" y1="17" x2="13" y2="17" />
          </svg>
        )
      case 'statement':
        return (
          <svg className={`w-[18px] h-[18px] shrink-0 ${mutedClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        )
      default:
        return null
    }
  }

  const handleSubItemClick = (item) => {
    if (item.action === 'route' && item.path) {
      navigate(item.path)
      onCloseSidebar?.()
    } else if (item.action === 'report') {
      onSelectReport?.(item)
      navigate(item.path || PATHS.USER_REPORTS)
      onCloseSidebar?.()
    } else if (item.action === 'statement') {
      onSelectStatement?.(item)
      navigate(item.path || PATHS.USER_STATEMENT)
      onCloseSidebar?.()
    }
  }

  const searchParams = new URLSearchParams(location.search)
  const activeReportType = searchParams.get('type')
  const activeLedgerType = searchParams.get('ledger')

  const isSubItemActive = (subItem) =>
    (subItem.action === 'route' && location.pathname === subItem.path) ||
    (subItem.action === 'report' &&
      (location.pathname === PATHS.USER_REPORTS || location.pathname === PATHS.ADMIN_REPORTS) &&
      (activeReportType || currentReport?.reportType) === subItem.reportType) ||
    (subItem.action === 'statement' &&
      (location.pathname === PATHS.USER_STATEMENT || location.pathname === PATHS.ADMIN_STATEMENT) &&
      (activeLedgerType || currentStatement?.ledgerType) === subItem.ledgerType)

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#0F1E3D]/50 backdrop-blur-[1px] z-30 lg:hidden"
          onClick={onCloseSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        id="sidebar"
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-40 w-[240px] h-screen shrink-0 bg-surface border-r border-borderDefault flex flex-col transition-all duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'}`}
      >
        <Logo collapsed={sidebarCollapsed} />

        <nav
          className={`flex-1 py-4 flex flex-col gap-1 overflow-y-auto overflow-x-hidden ${
            sidebarCollapsed ? 'px-3 lg:px-2.5' : 'px-3'
          }`}
        >
          {navTree.map((item, index) => {
            if (item.type === 'link') {
              const isActive = location.pathname === item.path
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.path)
                    onCloseSidebar?.()
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  style={
                    isActive
                      ? {
                          background: portalMode === 'admin' ? '#081B4B' : 'var(--nav-active-bg)',
                          color: 'var(--nav-active-text)',
                        }
                      : undefined
                  }
                  className={`nav-item w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    isActive
                      ? 'active shadow-sm'
                      : 'text-inkSecondary hover:bg-subtle hover:text-inkPrimary'
                  }`}
                >
                  {renderIcon(item.icon, isActive)}
                  <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                </button>
              )
            }

            if (item.type === 'roles-section') {
              return (
                <RoleNavigationSection
                  key={item.id}
                  item={item}
                  collapsed={sidebarCollapsed}
                  onExpandSidebar={onExpandSidebar}
                  onNavigate={onCloseSidebar}
                />
              )
            }

            if (item.type === 'section') {
              return (
                <div
                  key={`section-${index}`}
                  className={`pt-4 pb-1.5 px-3 ${
                    sidebarCollapsed ? 'lg:pt-2 lg:pb-2 lg:px-1' : ''
                  }`}
                >
                  <span
                    className={`text-xs font-semibold uppercase tracking-wider text-inkMuted ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                  {sidebarCollapsed && (
                    <div className="hidden lg:block border-t border-borderSubtle" aria-hidden="true" />
                  )}
                </div>
              )
            }

            if (item.type === 'submenu') {
              const isOpen = openSubmenu === item.id
              const hasActiveChild = (item.items || []).some(isSubItemActive)

              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSubmenuToggle(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    className={`nav-item w-full flex items-center px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      sidebarCollapsed ? 'justify-between lg:justify-center lg:px-0' : 'justify-between'
                    } ${
                      hasActiveChild && sidebarCollapsed
                        ? 'lg:text-brand lg:bg-brandTint/60'
                        : 'text-inkSecondary hover:bg-subtle hover:text-inkPrimary'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {renderIcon(item.icon, hasActiveChild && sidebarCollapsed)}
                      <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                    </span>
                    <svg
                      className={`chevron w-4 h-4 text-inkMuted transition-transform duration-200 ${
                        isOpen ? 'rotate-90' : 'rotate-0'
                      } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>

                  <div
                    className={`pl-10 pr-2 space-y-1 overflow-hidden transition-all duration-200 ${
                      sidebarCollapsed ? 'lg:hidden' : ''
                    } ${isOpen ? 'max-h-96 py-1' : 'max-h-0'}`}
                  >
                    {item.items.map((subItem) => {
                      const isSubActive = isSubItemActive(subItem)

                      return (
                        <button
                          key={subItem.id}
                          type="button"
                          onClick={() => handleSubItemClick(subItem)}
                          className={`block w-full text-left py-1.5 px-2.5 text-[12.5px] rounded-md transition-colors cursor-pointer ${
                            isSubActive
                              ? 'text-brand font-bold bg-brandTint'
                              : 'text-inkSecondary hover:text-brand hover:bg-subtle'
                          }`}
                        >
                          {subItem.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            }

            return null
          })}

          {/* Bottom Section: Notifications + Logout */}
          <div className="pt-2 mt-auto border-t border-borderSubtle space-y-1">
            <button
              type="button"
              onClick={() => {
                navigate(notificationsPath)
                onCloseSidebar?.()
              }}
              title={sidebarCollapsed ? 'Notifications' : undefined}
              aria-label="Notifications"
              style={
                isNotificationsActive
                  ? {
                      background: portalMode === 'admin' ? '#081B4B' : 'var(--nav-active-bg)',
                      color: 'var(--nav-active-text)',
                    }
                  : undefined
              }
              className={`nav-item w-full flex items-center px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                sidebarCollapsed ? 'justify-between lg:justify-center lg:px-0' : 'justify-between'
              } ${
                isNotificationsActive
                  ? 'active shadow-sm'
                  : 'text-inkSecondary hover:bg-subtle hover:text-inkPrimary'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className="relative">
                  <svg
                    className={`w-[18px] h-[18px] ${
                      isNotificationsActive ? 'text-current' : 'text-inkMuted'
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-[#E6552B] absolute -top-0.5 -right-0.5 ring-2 ring-surface" />
                  )}
                </span>
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span
                  className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                    sidebarCollapsed ? 'lg:hidden' : ''
                  } ${
                    isNotificationsActive
                      ? 'bg-white/20 text-white'
                      : 'text-[#E6552B] bg-[#E6552B]/10'
                  }`}
                >
                  {unreadCount} New
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onLogout?.()
              }}
              title={sidebarCollapsed ? 'Logout' : undefined}
              aria-label="Logout"
              className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-[13.5px] font-medium text-inkSecondary hover:bg-[#E6552B]/10 hover:text-[#E6552B] transition-colors cursor-pointer ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <svg className="w-[18px] h-[18px] text-inkMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Logout</span>
            </button>
          </div>
        </nav>
      </aside>
    </>
  )
}
