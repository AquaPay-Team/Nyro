import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useDescendantRolesQuery } from '../../hooks/queries/useUsersQuery'

/**
 * Dynamically expands descendant hierarchy roles for AD..DT via React Query.
 * Terminal role RT (Retailer) omits the downline Roles directory completely.
 */
export default function RoleNavigationSection({
  item,
  collapsed = false,
  onExpandSidebar,
  onNavigate,
}) {
  const { role, canManageDownline } = useAuth()
  const { data: roles = [] } = useDescendantRolesQuery(role, canManageDownline)
  const [isOpen, setIsOpen] = useState(true)
  const location = useLocation()
  const navigate = useNavigate()

  if (!canManageDownline || roles.length === 0) {
    return null
  }

  const searchParams = new URLSearchParams(location.search)
  const activeRoleId = searchParams.get('roleId')
  const isBasePathActive = location.pathname === item.basePath

  const handleParentClick = () => {
    if (collapsed && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      onExpandSidebar?.()
      setIsOpen(true)
      return
    }
    setIsOpen((prev) => !prev)
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleParentClick}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        className={`nav-item w-full flex items-center px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
          collapsed ? 'justify-between lg:justify-center lg:px-0' : 'justify-between'
        } ${
          isBasePathActive
            ? 'text-brand bg-brandTint/60 font-semibold'
            : 'text-inkSecondary hover:bg-subtle hover:text-inkPrimary'
        }`}
      >
        <span className="flex items-center gap-3">
          <svg
            className="w-[18px] h-[18px] text-inkMuted shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
        </span>
        <svg
          className={`chevron w-4 h-4 text-inkMuted transition-transform duration-200 ${
            isOpen ? 'rotate-90' : 'rotate-0'
          } ${collapsed ? 'lg:hidden' : ''}`}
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
          collapsed ? 'lg:hidden' : ''
        } ${isOpen ? 'max-h-96 py-1' : 'max-h-0'}`}
      >
        <button
          type="button"
          onClick={() => {
            navigate(item.basePath)
            onNavigate?.()
          }}
          className={`block w-full text-left py-1.5 px-2.5 text-[12.5px] rounded-md transition-colors cursor-pointer ${
            isBasePathActive && !activeRoleId
              ? 'text-brand font-bold bg-brandTint'
              : 'text-inkSecondary hover:text-brand hover:bg-subtle'
          }`}
        >
          All Descendant Roles
        </button>

        {roles.map((r) => {
          const isRoleActive = isBasePathActive && String(activeRoleId) === String(r.id)
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                navigate(`${item.basePath}?roleId=${r.id}`)
                onNavigate?.()
              }}
              className={`block w-full text-left py-1.5 px-2.5 text-[12.5px] rounded-md transition-colors cursor-pointer ${
                isRoleActive
                  ? 'text-brand font-bold bg-brandTint'
                  : 'text-inkSecondary hover:text-brand hover:bg-subtle'
              }`}
            >
              {r.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
