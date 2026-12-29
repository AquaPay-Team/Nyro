import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import FeatureGuard from '../auth/FeatureGuard'
import PortalServiceGuard from '../auth/PortalServiceGuard'
import AdminProtectedRoute from '../auth/AdminProtectedRoute'
import UserProtectedRoute from '../auth/UserProtectedRoute'
import AdminLayout from '../../layouts/AdminLayout'
import UserLayout from '../../layouts/UserLayout'
import { useAuth } from '../auth/AuthProvider'
import { getPortalBasePath } from '../../constants/roles'
import { PATHS } from '../../routes/paths'
import {
  ReportPageSkeleton,
  FormPageSkeleton,
  ProfilePageSkeleton,
  LoginPageSkeleton,
} from '../../components/common/SkeletonLoaders'

const LoginPage = lazy(() => import('../../features/auth/LoginPage'))
const ProfilePage = lazy(() => import('../../features/profile/ProfilePage'))
const UserProfile = lazy(() => import('../../features/users/pages/UserProfile'))
const RupayUpiView = lazy(() => import('../../features/wallet/RupayUpiView'))
const TransferReturnView = lazy(() => import('../../features/wallet/TransferReturnView'))
const AddMoneyView = lazy(() => import('../../features/services/AddMoneyView'))
const InvoicePage = lazy(() => import('../../features/services/InvoicePage'))
const PayoutManagementView = lazy(() => import('../../features/payout/PayoutManagementView'))
const UpiPayoutView = lazy(() => import('../../features/services/UpiPayoutView'))
const ServiceWorkspaceView = lazy(() => import('../../features/services/ServiceWorkspaceView'))
const BbpsBillPaymentPage = lazy(() => import('../../features/services/BbpsBillPaymentPage'))
const TransactionReportView = lazy(() => import('../../features/transactions/TransactionReportView'))
const AccountStatementView = lazy(() => import('../../features/statement/AccountStatementView'))
const KycVerificationPage = lazy(() => import('../../pages/kyc/KycVerificationPage'))
const UsersDirectoryPage = lazy(() => import('../../features/users/UsersDirectoryPage'))
const AdminDashboardPage = lazy(() => import('../../features/admin/AdminDashboardPage'))
const AdminKycReviewPage = lazy(() => import('../../features/admin/AdminKycReviewPage'))
const AdminServiceManagerPage = lazy(() =>
  import('../../features/admin/master/AdminServiceManagerPage'),
)
const AdminSchemeManagerPage = lazy(() =>
  import('../../features/admin/master/AdminSchemeManagerPage'),
)
const AdminSliderMasterPage = lazy(() =>
  import('../../features/admin/master/AdminSliderMasterPage'),
)
const AdminSettlementT1Page = lazy(() =>
  import('../../features/admin/master/AdminSettlementT1Page'),
)
const AdminMasterRegistryPage = lazy(() =>
  import('../../features/admin/master/AdminMasterRegistryPage'),
)
const AdminFundConsolePage = lazy(() =>
  import('../../features/admin/fund/AdminFundConsolePage'),
)
const NotificationsPage = lazy(() =>
  import('../../features/notifications/NotificationsPage'),
)

function RootRedirect() {
  const { isAuthenticated, role } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to={PATHS.LOGIN} replace />
  }
  return <Navigate to={`${getPortalBasePath(role)}/dashboard`} replace />
}

function PublicAuthRoute({ initialMode = 'credentials', onLoginSuccess }) {
  const { isAuthenticated, role } = useAuth()
  if (isAuthenticated) {
    return <Navigate to={`${getPortalBasePath(role)}/dashboard`} replace />
  }
  return (
    <ErrorBoundary name="LoginBoundary">
      <Suspense fallback={<LoginPageSkeleton />}>
        <LoginPage initialMode={initialMode} onLoginSuccess={onLoginSuccess} />
      </Suspense>
    </ErrorBoundary>
  )
}

function ReportRouteAdapter({
  currentReport,
  onSelectReport,
  transactions,
  onShowToast,
  dashboardPath = PATHS.USER_DASHBOARD,
}) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const urlType = searchParams.get('type')

  const resolvedConfig = urlType
    ? {
        id: `rep-${urlType}`,
        reportType: urlType,
        label: currentReport?.reportType === urlType ? currentReport.label : undefined,
        title: currentReport?.reportType === urlType ? currentReport.title : undefined,
      }
    : currentReport

  return (
    <TransactionReportView
      reportConfig={resolvedConfig}
      onSelectReport={onSelectReport}
      transactions={transactions}
      onBackToDashboard={() => navigate(dashboardPath)}
      onShowToast={onShowToast}
    />
  )
}

function StatementRouteAdapter({
  currentStatement,
  transactions,
  onShowToast,
  dashboardPath = PATHS.USER_DASHBOARD,
}) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const urlLedger = searchParams.get('ledger')

  const resolvedStatement = urlLedger
    ? {
        id: urlLedger === 'settlement' ? 'stmt-settle-ledger' : 'stmt-main-ledger',
        ledgerType: urlLedger,
        title:
          urlLedger === 'settlement'
            ? 'Settlement Ledger Statement'
            : 'Main Ledger Statement',
      }
    : currentStatement

  return (
    <AccountStatementView
      statementConfig={resolvedStatement}
      transactions={transactions}
      onBackToDashboard={() => navigate(dashboardPath)}
      onShowToast={onShowToast}
    />
  )
}

/**
 * URL-Driven React Router Configuration:
 * - Public: /login, /forgot-password
 * - Admin Portal (/admin/*): AdminProtectedRoute (AD only) -> AdminLayout
 * - User Portal (/kyc, /user/*): UserProtectedRoute (SA..RT, KYC gate) -> UserLayout
 */
export default function AppRoutes({
  layoutProps,
  currentReport,
  onSelectReport,
  currentStatement,
  transactions,
  dashboardContent,
  onSimulateTransaction,
  onOpenModal,
  onShowToast,
  onLoginSuccess,
}) {
  const navigate = useNavigate()

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path={PATHS.LOGIN}
        element={
          <div className="min-h-screen bg-canvas text-inkPrimary font-sans antialiased">
            <PublicAuthRoute initialMode="credentials" onLoginSuccess={onLoginSuccess} />
          </div>
        }
      />
      <Route
        path={PATHS.FORGOT_PASSWORD}
        element={
          <div className="min-h-screen bg-canvas text-inkPrimary font-sans antialiased">
            <PublicAuthRoute initialMode="forgot" onLoginSuccess={onLoginSuccess} />
          </div>
        }
      />
      <Route
        path={PATHS.RESET_PASSWORD}
        element={
          <div className="min-h-screen bg-canvas text-inkPrimary font-sans antialiased">
            <PublicAuthRoute initialMode="forgot-otp" onLoginSuccess={onLoginSuccess} />
          </div>
        }
      />

      {/* Admin Portal (/admin/*) */}
      <Route element={<AdminProtectedRoute />}>
        <Route path={PATHS.ADMIN_ROOT} element={<AdminLayout {...layoutProps} />}>
          <Route index element={<Navigate to={PATHS.ADMIN_DASHBOARD} replace />} />
          <Route
            path="dashboard"
            element={
              <ErrorBoundary name="AdminDashboardBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminDashboardPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="profile"
            element={
              <ErrorBoundary name="AdminProfileBoundary">
                <Suspense fallback={<ProfilePageSkeleton />}>
                  <ProfilePage onBack={() => navigate(PATHS.ADMIN_DASHBOARD)} />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="users"
            element={
              <ErrorBoundary name="AdminUsersBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <UsersDirectoryPage isAdminPortal />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="users/:id"
            element={
              <ErrorBoundary name="AdminUserDetailBoundary">
                <Suspense fallback={<ProfilePageSkeleton />}>
                  <UserProfile />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="kyc"
            element={
              <ErrorBoundary name="AdminKycBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminKycReviewPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/scheme-manager"
            element={
              <ErrorBoundary name="AdminMasterSchemeBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminSchemeManagerPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/api-manager"
            element={
              <ErrorBoundary name="AdminMasterApiBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminMasterRegistryPage kind="api-manager" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/sms-master"
            element={
              <ErrorBoundary name="AdminMasterSmsBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminMasterRegistryPage kind="sms-master" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/bank-account"
            element={
              <ErrorBoundary name="AdminMasterBankBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminMasterRegistryPage kind="bank-account" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/provider-master"
            element={
              <ErrorBoundary name="AdminMasterProviderBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminMasterRegistryPage kind="provider-master" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/portal-master"
            element={
              <ErrorBoundary name="AdminMasterPortalBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminMasterRegistryPage kind="portal-master" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/service-manager"
            element={
              <ErrorBoundary name="AdminMasterServiceBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminServiceManagerPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/slider-master"
            element={
              <ErrorBoundary name="AdminMasterSliderBoundary">
                <Suspense fallback={<FormPageSkeleton />}>
                  <AdminSliderMasterPage />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="master/settlement-t1"
            element={
              <ErrorBoundary name="AdminMasterSettlementBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminSettlementT1Page />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/transfer-return"
            element={
              <ErrorBoundary name="AdminFundTransferReturnBoundary">
                <Suspense fallback={<FormPageSkeleton />}>
                  <AdminFundConsolePage mode="transfer-return" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/transfer-report"
            element={
              <ErrorBoundary name="AdminFundTransferReportBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminFundConsolePage mode="transfer-report" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/return-report"
            element={
              <ErrorBoundary name="AdminFundReturnReportBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminFundConsolePage mode="return-report" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/transfer-return-report"
            element={
              <ErrorBoundary name="AdminFundCombinedReportBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminFundConsolePage mode="transfer-return-report" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/rupay-upi-pending"
            element={
              <ErrorBoundary name="AdminFundRupayPendingBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <AdminFundConsolePage mode="rupay-upi-pending" />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="reports"
            element={
              <ErrorBoundary name="AdminTransactionReportBoundary">
                <FeatureGuard
                  featureKey="enableReports"
                  fallback={
                    <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
                      <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
                      <p className="text-xs text-inkMuted">Reports are disabled for this tenant.</p>
                    </div>
                  }
                >
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <ReportRouteAdapter
                      currentReport={currentReport}
                      onSelectReport={onSelectReport}
                      transactions={transactions}
                      onShowToast={onShowToast}
                      dashboardPath={PATHS.ADMIN_DASHBOARD}
                    />
                  </Suspense>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="statement"
            element={
              <ErrorBoundary name="AdminAccountStatementBoundary">
                <FeatureGuard
                  featureKey="enableSettlementLedger"
                  fallback={
                    <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
                      <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
                      <p className="text-xs text-inkMuted">
                        Account statement ledger is disabled for this tenant.
                      </p>
                    </div>
                  }
                >
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <StatementRouteAdapter
                      currentStatement={currentStatement}
                      transactions={transactions}
                      onShowToast={onShowToast}
                      dashboardPath={PATHS.ADMIN_DASHBOARD}
                    />
                  </Suspense>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="notifications"
            element={
              <ErrorBoundary name="AdminNotificationsBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <NotificationsPage portalMode="admin" />
                </Suspense>
              </ErrorBoundary>
            }
          />
        </Route>
      </Route>

      {/* User Portal: Always-Accessible Routes (requireKyc = false) */}
      <Route element={<UserProtectedRoute requireKyc={false} />}>
        <Route
          path={PATHS.KYC}
          element={
            <ErrorBoundary name="KycBoundary">
              <Suspense fallback={<FormPageSkeleton />}>
                <KycVerificationPage />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route
          path={PATHS.USER_KYC}
          element={
            <ErrorBoundary name="UserKycBoundary">
              <Suspense fallback={<FormPageSkeleton />}>
                <KycVerificationPage />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route
          path="/user/kyc/*"
          element={
            <ErrorBoundary name="UserKycWildcardBoundary">
              <Suspense fallback={<FormPageSkeleton />}>
                <KycVerificationPage />
              </Suspense>
            </ErrorBoundary>
          }
        />

        <Route element={<UserLayout {...layoutProps} />}>
          <Route
            path={PATHS.USER_PROFILE}
            element={
              <ErrorBoundary name="ProfileBoundary">
                <Suspense fallback={<ProfilePageSkeleton />}>
                  <ProfilePage onBack={() => navigate(PATHS.USER_DASHBOARD)} />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path={PATHS.USER_TEAM_DETAIL}
            element={
              <ErrorBoundary name="UserTeamDetailBoundary">
                <Suspense fallback={<ProfilePageSkeleton />}>
                  <ProfilePage onBack={() => navigate(PATHS.USER_TEAM)} />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path={PATHS.USER_NOTIFICATIONS}
            element={
              <ErrorBoundary name="UserNotificationsBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <NotificationsPage portalMode="user" />
                </Suspense>
              </ErrorBoundary>
            }
          />
        </Route>
      </Route>

      {/* User Portal: KYC-Gated Routes (requireKyc = true) */}
      <Route element={<UserProtectedRoute requireKyc />}>
        <Route
          path={PATHS.USER_INVOICE}
          element={
            <ErrorBoundary name="InvoiceBoundary">
              <Suspense fallback={<ReportPageSkeleton />}>
                <InvoicePage />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route path={PATHS.USER_ROOT} element={<UserLayout {...layoutProps} />}>
          <Route index element={<Navigate to={PATHS.USER_DASHBOARD} replace />} />
          <Route path="dashboard" element={dashboardContent} />
          <Route
            path="team"
            element={
              <ErrorBoundary name="TeamBoundary">
                <Suspense fallback={<ReportPageSkeleton />}>
                  <UsersDirectoryPage isAdminPortal={false} />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/rupay-load"
            element={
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
                  <PortalServiceGuard portalCode="rupayqr" serviceName="Rupay UPI Load Request">
                    <Suspense fallback={<FormPageSkeleton />}>
                      <RupayUpiView
                        onBackToDashboard={() => navigate(PATHS.USER_DASHBOARD)}
                        onSubmitEntry={onSimulateTransaction}
                        onShowToast={onShowToast}
                      />
                    </Suspense>
                  </PortalServiceGuard>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="fund/transfer-return"
            element={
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
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <TransferReturnView
                      onBackToDashboard={() => navigate(PATHS.USER_DASHBOARD)}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="services/add-money"
            element={
              <ErrorBoundary name="AddMoneyBoundary">
                <PortalServiceGuard portalCode="addmoney" serviceName="Add Money">
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <AddMoneyView
                      onBackToDashboard={() => navigate(PATHS.USER_DASHBOARD)}
                      onSelectPlanModal={(serviceLabel) => onOpenModal?.(serviceLabel)}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </PortalServiceGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="services/payout"
            element={
              <ErrorBoundary name="PayoutBoundary">
                <PortalServiceGuard portalCode="upipayout" serviceName="Payout">
                  <Suspense fallback={<FormPageSkeleton />}>
                    <PayoutManagementView
                      onBackToDashboard={() => navigate(PATHS.USER_DASHBOARD)}
                      onSubmitEntry={onSimulateTransaction}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </PortalServiceGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="services/upi-payout"
            element={
              <ErrorBoundary name="UpiPayoutBoundary">
                <PortalServiceGuard portalCode="upipayout" serviceName="UPI Payout">
                  <Suspense fallback={<FormPageSkeleton />}>
                    <UpiPayoutView
                      onSubmitEntry={onSimulateTransaction}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </PortalServiceGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="services/bbps/:billerId"
            element={
              <ErrorBoundary name="BbpsBillPaymentBoundary">
                <FeatureGuard
                  featureKey="enableBilling"
                  fallback={
                    <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
                      <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
                      <p className="text-xs text-inkMuted">BBPS billing is disabled for this tenant.</p>
                    </div>
                  }
                >
                  <PortalServiceGuard portalCode="nixafinbbps" serviceName="BBPS">
                    <Suspense fallback={<FormPageSkeleton />}>
                      <BbpsBillPaymentPage
                        onSubmitEntry={onSimulateTransaction}
                        onShowToast={onShowToast}
                      />
                    </Suspense>
                  </PortalServiceGuard>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="services/:serviceSlug"
            element={
              <ErrorBoundary name="ServiceWorkspaceBoundary">
                <Suspense fallback={<FormPageSkeleton />}>
                  <ServiceWorkspaceView
                    onSubmitEntry={onSimulateTransaction}
                    onShowToast={onShowToast}
                  />
                </Suspense>
              </ErrorBoundary>
            }
          />
          <Route
            path="reports"
            element={
              <ErrorBoundary name="TransactionReportBoundary">
                <FeatureGuard
                  featureKey="enableReports"
                  fallback={
                    <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
                      <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
                      <p className="text-xs text-inkMuted">Reports are disabled for this tenant.</p>
                    </div>
                  }
                >
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <ReportRouteAdapter
                      currentReport={currentReport}
                      onSelectReport={onSelectReport}
                      transactions={transactions}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
          <Route
            path="statement"
            element={
              <ErrorBoundary name="AccountStatementBoundary">
                <FeatureGuard
                  featureKey="enableSettlementLedger"
                  fallback={
                    <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-2">
                      <h3 className="text-base font-bold text-inkPrimary">Feature Unavailable</h3>
                      <p className="text-xs text-inkMuted">
                        Account statement ledger is disabled for this tenant.
                      </p>
                    </div>
                  }
                >
                  <Suspense fallback={<ReportPageSkeleton />}>
                    <StatementRouteAdapter
                      currentStatement={currentStatement}
                      transactions={transactions}
                      onShowToast={onShowToast}
                    />
                  </Suspense>
                </FeatureGuard>
              </ErrorBoundary>
            }
          />
        </Route>
      </Route>

      {/* Root & Unknown Fallback */}
      <Route path={PATHS.ROOT} element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}
