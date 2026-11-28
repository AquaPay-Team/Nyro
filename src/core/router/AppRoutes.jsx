import { Suspense, lazy } from 'react'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import RoleGuard from '../auth/RoleGuard'
import FeatureGuard from '../auth/FeatureGuard'
import { ROLES } from '../../config/roles'

const LoginPage = lazy(() => import('../../features/auth/LoginPage'))
const ProfilePage = lazy(() => import('../../features/profile/ProfilePage'))
const RupayUpiView = lazy(() => import('../../features/wallet/RupayUpiView'))
const TransferReturnView = lazy(() => import('../../features/wallet/TransferReturnView'))

const LoadingFallback = () => (
  <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center text-xs text-inkMuted">
    Loading...
  </div>
)

/**
 * Declarative Router & View Switcher
 * Role-based and Feature-flag protected views
 */
export default function AppRoutes({
  currentView,
  onViewChange,
  dashboardContent,
  onSimulateTransaction,
  onShowToast,
  onLoginSuccess,
}) {
  if (currentView === 'login') {
    return (
      <ErrorBoundary name="LoginBoundary">
        <Suspense fallback={<LoadingFallback />}>
          <LoginPage onLoginSuccess={onLoginSuccess} />
        </Suspense>
      </ErrorBoundary>
    )
  }

  if (currentView === 'rupay-upi') {
    return (
      <ErrorBoundary name="RupayUpiBoundary">
        <FeatureGuard
          featureKey="enableRupayUpi"
          fallback={
            <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
              <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
              <p className="text-xs text-inkMuted">
                Rupay UPI load request is disabled for this tenant.
              </p>
            </div>
          }
        >
          <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.USER]}>
            <Suspense fallback={<LoadingFallback />}>
              <RupayUpiView
                onBackToDashboard={() => onViewChange('dashboard')}
                onSubmitEntry={onSimulateTransaction}
                onShowToast={onShowToast}
              />
            </Suspense>
          </RoleGuard>
        </FeatureGuard>
      </ErrorBoundary>
    )
  }

  if (currentView === 'transfer-return') {
    return (
      <ErrorBoundary name="TransferReturnBoundary">
        <FeatureGuard
          featureKey="enableReports"
          fallback={
            <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
              <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
              <p className="text-xs text-inkMuted">Reports are disabled for this tenant.</p>
            </div>
          }
        >
          <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.USER]}>
            <Suspense fallback={<LoadingFallback />}>
              <TransferReturnView
                onBackToDashboard={() => onViewChange('dashboard')}
                onShowToast={onShowToast}
              />
            </Suspense>
          </RoleGuard>
        </FeatureGuard>
      </ErrorBoundary>
    )
  }

  if (currentView === 'profile') {
    return (
      <ErrorBoundary name="ProfileBoundary">
        <Suspense fallback={<LoadingFallback />}>
          <ProfilePage
            onBack={() => {
              onViewChange('dashboard')
              onShowToast('Returned to Dashboard')
            }}
          />
        </Suspense>
      </ErrorBoundary>
    )
  }

  // Default: Dashboard View
  return dashboardContent
}
