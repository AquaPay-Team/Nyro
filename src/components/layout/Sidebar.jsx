import { useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Logo from '../common/Logo'
import RoleNavigationSection from './RoleNavigationSection'
import { adminNavigationConfig, userNavigationConfig } from '../../config/roleNavigation'
import { useTenant } from '../../tenants/TenantProvider'
import { PATHS } from '../../routes/paths'

export default function Sidebar({
  portalMode = 'user',
  sidebarOpen,
  onCloseSidebar,
  currentReport,
  onSelectReport,
  currentStatement,
  onSelectStatement,
  onOpenModal,
  onOpenRupayModal,
  onShowToast,
  onLogout,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isFeatureEnabled } = useTenant()

  const navTree = useMemo(() => {
    const rawTree = portalMode === 'admin' ? adminNavigationConfig : userNavigationConfig
    return rawTree
      .filter((item) => !item.featureKey || isFeatureEnabled(item.featureKey))
      .map((item) => {
        if (item.type !== 'submenu') return item
        const enabledItems = (item.items || []).filter(
          (sub) => !sub.featureKey || isFeatureEnabled(sub.featureKey)
        )
        return { ...item, items: enabledItems }
      })
      .filter((item) => item.type !== 'submenu' || item.items.length > 0)
  }, [portalMode, isFeatureEnabled])

  const [openSubmenu, setOpenSubmenu] = useState('sub-fund')
  const [notifExpanded, setNotifExpanded] = useState(false)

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

  const toggleSubmenu = (id) => {
    setOpenSubmenu((prev) => (prev === id ? null : id))
  }

  const renderIcon = (iconName) => {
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
      case 'shield':
        return (
          <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <polyline points="9 12 11 14 15 10" />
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
          <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 8h6M9 11.5h6M13.5 11.5c0 2.5-4.5 2.5-4.5 2.5l5 4" />
          </svg>
        )
      case 'services':
        return (
          <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        )
      case 'report':
        return (
          <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="8" y1="13" x2="16" y2="13" />
            <line x1="8" y1="17" x2="13" y2="17" />
          </svg>
        )
      case 'statement':
        return (
          <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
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
    } else if (item.action === 'modal') {
      onOpenModal?.(item.service)
      onCloseSidebar?.()
    } else if (item.action === 'rupay-modal') {
      if (onOpenRupayModal) {
        onOpenRupayModal()
      } else {
        navigate(PATHS.USER_FUND_RUPAY)
      }
      onCloseSidebar?.()
    } else if (item.action === 'report') {
      onSelectReport?.(item)
      navigate(item.path || PATHS.USER_REPORTS)
      onCloseSidebar?.()
    } else if (item.action === 'statement') {
      onSelectStatement?.(item)
      navigate(item.path || PATHS.USER_STATEMENT)
      onCloseSidebar?.()
    } else if (item.action === 'toast') {
      onShowToast?.(item.message)
    }
  }

  const searchParams = new URLSearchParams(location.search)
  const activeReportType = searchParams.get('type')
  const activeLedgerType = searchParams.get('ledger')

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
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-40 w-[240px] h-screen shrink-0 bg-surface border-r border-borderDefault flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <Logo />

        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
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
                  style={
                    isActive
                      ? {
                          background: portalMode === 'admin' ? '#081B4B' : 'var(--nav-active-bg)',
                          color: 'var(--nav-active-text)',
                        }
                      : undefined
                  }
                  className={`nav-item w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'active shadow-sm'
                      : 'text-inkSecondary hover:bg-subtle hover:text-inkPrimary'
                  }`}
                >
                  {renderIcon(item.icon)}
                  <span>{item.label}</span>
                </button>
              )
            }

            if (item.type === 'roles-section') {
              return (
                <RoleNavigationSection
                  key={item.id}
                  item={item}
                  onNavigate={onCloseSidebar}
                />
              )
            }

            if (item.type === 'section') {
              return (
                <div key={`section-${index}`} className="pt-4 pb-1.5 px-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-inkMuted">
                    {item.label}
                  </span>
                </div>
              )
            }

            if (item.type === 'submenu') {
              const isOpen = openSubmenu === item.id
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleSubmenu(item.id)}
                    className="nav-item w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium text-inkSecondary hover:bg-subtle hover:text-inkPrimary transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      {renderIcon(item.icon)}
                      <span>{item.label}</span>
                    </span>
                    <svg
                      className={`chevron w-4 h-4 text-inkMuted transition-transform duration-200 ${
                        isOpen ? 'rotate-90' : 'rotate-0'
                      }`}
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
                      isOpen ? 'max-h-96 py-1' : 'max-h-0'
                    }`}
                  >
                    {item.items.map((subItem) => {
                      const isSubActive =
                        (subItem.action === 'route' && location.pathname === subItem.path) ||
                        (subItem.action === 'report' &&
                          location.pathname === PATHS.USER_REPORTS &&
                          (activeReportType || currentReport?.reportType) === subItem.reportType) ||
                        (subItem.action === 'statement' &&
                          location.pathname === PATHS.USER_STATEMENT &&
                          (activeLedgerType || currentStatement?.ledgerType) === subItem.ledgerType)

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
              onClick={() => setNotifExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13px] font-medium text-inkSecondary hover:bg-subtle hover:text-inkPrimary transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <span className="relative">
                  <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <span className="w-2 h-2 rounded-full bg-[#E6552B] absolute -top-0.5 -right-0.5 ring-2 ring-surface" />
                </span>
                <span>Notifications</span>
              </span>
              <span className="text-[10.5px] font-semibold text-[#E6552B] bg-[#E6552B]/10 px-2 py-0.5 rounded-full">
                2 New
              </span>
            </button>

            {notifExpanded && (
              <div className="p-2 rounded-lg bg-subtle border border-borderSubtle space-y-2 text-left">
                <div
                  className="p-1.5 rounded-md hover:bg-surface cursor-pointer transition-colors"
                  onClick={() => onShowToast?.('Alert: UPI Load Credited (+101.35)')}
                >
                  <p className="text-[11.5px] font-semibold text-inkPrimary leading-tight">
                    UPI Load Credited (+101.35)
                  </p>
                  <p className="text-[10px] text-inkMuted mt-0.5">
                    TXN T1321795673866128 · 11:47 AM
                  </p>
                </div>
                <div
                  className="p-1.5 rounded-md hover:bg-surface cursor-pointer transition-colors"
                  onClick={() => onShowToast?.('Alert: 4 Pending Load Requests awaiting confirmation')}
                >
                  <p className="text-[11.5px] font-semibold text-inkPrimary leading-tight">
                    4 Pending Load Requests
                  </p>
                  <p className="text-[10px] text-inkMuted mt-0.5">
                    Awaiting bank gateway confirmation
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onLogout?.()
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-[13.5px] font-medium text-inkSecondary hover:bg-[#E6552B]/10 hover:text-[#E6552B] transition-colors cursor-pointer"
            >
              <svg className="w-[18px] h-[18px] text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </aside>
    </>
  )
}
