import { useAuth } from '../../hooks/useAuth'

/**
 * Route/view-level RBAC and authentication guard.
 * Note: UI hiding is for UX only; backend endpoints must enforce authorization.
 */
export default function ProtectedView({ permission, roles, fallback = null, children }) {
  const { isAuthenticated, hasPermission, hasRole } = useAuth()

  if (!isAuthenticated) {
    return fallback
  }
  if (permission && !hasPermission(permission)) {
    return (
      fallback || (
        <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2 shadow-xs">
          <h2 className="text-base font-bold text-inkPrimary">Access Restricted</h2>
          <p className="text-xs text-inkMuted">
            Your current role does not have permission to view this section.
          </p>
        </div>
      )
    )
  }
  if (roles && !hasRole(roles)) {
    return fallback
  }

  return children
}
