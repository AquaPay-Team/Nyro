import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { PATHS } from '../../routes/paths'

/**
 * Protects /admin/* routes so only Admin / Super Admin (AD) can access them.
 */
export default function AdminProtectedRoute() {
  const { isAuthenticated, isAdmin } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN} state={{ from: location }} replace />
  }

  if (!isAdmin) {
    return <Navigate to={PATHS.USER_DASHBOARD} replace />
  }

  return <Outlet />
}
