import { useAuth } from './AuthProvider'

/**
 * RoleGuard: Declarative Role-Based Access Guard
 * Protects nested views/actions against unauthorized user roles.
 */
export default function RoleGuard({ allowedRoles, fallback = null, children }) {
  const { isAuthenticated, hasRole } = useAuth()

  if (!isAuthenticated) {
    return fallback
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return (
      fallback || (
        <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2 shadow-xs">
          <h2 className="text-base font-bold text-inkPrimary">Access Restricted (403)</h2>
          <p className="text-xs text-inkMuted">
            Your role does not have authorization to view this section or perform this action.
          </p>
        </div>
      )
    )
  }

  return children
}
