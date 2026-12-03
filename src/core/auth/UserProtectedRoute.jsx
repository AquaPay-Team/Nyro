import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { PATHS } from '../../routes/paths'

/**
 * Protects /user/* and /kyc routes for non-admin roles (SA .. RT).
 * When requireKyc=true, redirects unsubmitted/pending/rejected users to /kyc.
 */
export default function UserProtectedRoute({ requireKyc = true }) {
  const { isAuthenticated, isAdmin, isKycUnlocked } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN} state={{ from: location }} replace />
  }

  if (isAdmin) {
    return <Navigate to={PATHS.ADMIN_DASHBOARD} replace />
  }

  if (requireKyc && !isKycUnlocked) {
    return <Navigate to={PATHS.KYC} state={{ from: location }} replace />
  }

  return <Outlet />
}
