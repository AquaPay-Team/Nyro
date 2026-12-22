import { useNavigate } from 'react-router-dom'
import { usePortalServices } from '../../hooks/usePortalServices'
import { PATHS } from '../../routes/paths'

/**
 * Route guard enforcing Admin Service Manager active/inactive switches on User Panel routes.
 */
export default function PortalServiceGuard({
  portalCode,
  serviceName = 'This service',
  children,
}) {
  const navigate = useNavigate()
  const { isPortalServiceEnabled } = usePortalServices()

  if (portalCode && !isPortalServiceEnabled(portalCode)) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">Service Disabled by Admin</h2>
        <p className="text-xs text-inkMuted">
          {serviceName} is currently turned off in Service Manager.
        </p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="px-4 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  return children
}
