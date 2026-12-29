import { Suspense, lazy, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Toast from './components/common/Toast'
import ErrorBoundary from './components/common/ErrorBoundary'
import BalanceCards from './features/dashboard/BalanceCards'
import ServicesSection from './features/dashboard/ServicesSection'
import MetricsSection from './features/dashboard/MetricsSection'
import TransactionsTable from './features/transactions/TransactionsTable'
import AppRoutes from './core/router/AppRoutes'
import { useAuth } from './core/auth/AuthProvider'
import { useTheme } from './hooks/useTheme'
import { useToast } from './hooks/useToast'
import { usePortalServices } from './hooks/usePortalServices'
import { useTenant } from './tenants/TenantProvider'
import { getPortalBasePath, isAdminRole, normalizeRole } from './constants/roles'
import { isKycUnlocked } from './constants/kycStatus'
import { PATHS } from './routes/paths'
import { defaultTransactions } from './data/dashboardData'
import { SERVICE_NAME_TO_ROUTE_SLUG } from './features/services/serviceCatalog'
import {
  useCreateTransactionMutation,
  useTransactionsQuery,
} from './hooks/queries/useTransactionsQuery'
import { sanitizeErrorMessage } from './utils/errorHandler'
import { FullAppSkeleton } from './components/common/SkeletonLoaders'

const ServiceModal = lazy(() => import('./features/transactions/ServiceModal'))
const RupayUpiModal = lazy(() => import('./features/wallet/RupayUpiModal'))

const SERVICE_MODAL_PORTAL_CODES = {
  'Add Money': 'addmoney',
  Payout: 'upipayout',
  BBPS: 'nixafinbbps',
  'Offline Credit Card': 'creditcard',
  'Credit Card': 'creditcard',
  'Rupay UPI Load': 'rupayqr',
}

export default function App() {
  const navigate = useNavigate()
  const { user: authUser, isAuthenticated, isAdmin, role, logout } = useAuth()
  const activeUser = authUser || { id: '', name: 'Merchant', role: role || 'RT' }
  const { isDark, toggleTheme } = useTheme()
  const { toast, showToast } = useToast()
  const { isPortalServiceEnabled } = usePortalServices()
  const { tenant } = useTenant()

  const handleOpenServiceModal = (svcName) => {
    const code = SERVICE_MODAL_PORTAL_CODES[svcName]
    if (code && !isPortalServiceEnabled(code)) {
      showToast(`${svcName} is currently disabled by Admin.`)
      return
    }
    setModalService(svcName)
  }

  const [currentReport, setCurrentReport] = useState({
    id: 'rep-all',
    label: 'All Transaction Report',
    reportType: 'all',
    title: 'All Transaction Report',
  })
  const [currentStatement, setCurrentStatement] = useState({
    id: 'stmt-main-ledger',
    label: 'Main Ledger',
    ledgerType: 'main',
    title: 'Main Ledger Statement',
  })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modalService, setModalService] = useState(null)
  const [isRupayModalOpen, setIsRupayModalOpen] = useState(false)
  const [isAppLoading, setIsAppLoading] = useState(true)

  const {
    data: txQueryData,
    isFetching: isTxLoading,
    refetch: loadTransactions,
  } = useTransactionsQuery({ status: 'All', search: '' }, isAuthenticated)
  const createTransactionMutation = useCreateTransactionMutation()
  const txnList = txQueryData?.items?.length > 0 ? txQueryData.items : defaultTransactions

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsAppLoading(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [])

  const handleToggleTheme = () => {
    toggleTheme((next) => {
      showToast(
        next
          ? `Switched to ${tenant.shortName} Midnight Navy Dark Mode`
          : `Switched to ${tenant.shortName} Warm Alabaster Light Mode`
      )
    })
  }

  const handleCreateTransaction = async ({ amount, product }) => {
    try {
      await createTransactionMutation.mutateAsync({ amount, product })
      showToast(`+₹${amount} transaction posted successfully`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to add transaction. Please try again.'))
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate(PATHS.LOGIN, { replace: true })
    showToast('Logged out safely. Please sign in with OTP.')
  }

  if (isAppLoading) {
    return <FullAppSkeleton />
  }

  const currentHour = new Date().getHours()
  const greetingLabel =
    currentHour < 12 ? 'Good morning' : currentHour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = activeUser.name?.trim()?.split(/\s+/)[0] || 'Merchant'
  const formattedToday = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const dashboardContent = (
    <>
      {/* Dashboard Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] font-bold tracking-tight leading-[1.25] text-inkPrimary">
            {greetingLabel}, {firstName}
          </h1>
        </div>

        <div className="flex items-center">
          <span className="text-[13px] font-medium text-inkMuted tabular-nums">
            {formattedToday}
          </span>
        </div>
      </div>

      {/* Row 1: Top 3 Balance Cards */}
      <ErrorBoundary name="BalanceCardsBoundary">
        <BalanceCards
          onAction={(card) => {
            if (card.serviceModal === 'Rupay UPI Load') {
              if (!isPortalServiceEnabled('rupayqr')) {
                showToast('Rupay UPI Load is currently disabled by Admin.')
                return
              }
              setIsRupayModalOpen(true)
            } else {
              handleOpenServiceModal(card.serviceModal)
            }
          }}
          onTransfer={() => handleOpenServiceModal('Payout')}
          onShowToast={showToast}
        />
      </ErrorBoundary>

      {/* Row 2: Services Section */}
      <ErrorBoundary name="ServicesBoundary">
        <ServicesSection
          onOpenModal={(svcName) => {
            const code = SERVICE_MODAL_PORTAL_CODES[svcName]
            if (code && !isPortalServiceEnabled(code)) {
              showToast(`${svcName} is currently disabled by Admin.`)
              return
            }
            const slug = SERVICE_NAME_TO_ROUTE_SLUG[svcName]
            if (slug) {
              navigate(`/user/services/${slug}`)
            } else {
              setModalService(svcName)
            }
          }}
          onShowToast={showToast}
        />
      </ErrorBoundary>

      {/* Row 3: Summary Metrics Section */}
      <ErrorBoundary name="MetricsBoundary">
        <MetricsSection onShowToast={showToast} />
      </ErrorBoundary>

      {/* Row 4: Recent Transactions Ledger */}
      <ErrorBoundary name="TransactionsBoundary">
        <TransactionsTable
          transactions={txnList}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onRefresh={loadTransactions}
          isLoading={isTxLoading}
          onShowToast={showToast}
        />
      </ErrorBoundary>
    </>
  )

  const layoutProps = {
    sidebarOpen,
    sidebarCollapsed,
    onToggleSidebar: () => {
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        setSidebarCollapsed((prev) => !prev)
      } else {
        setSidebarOpen((prev) => !prev)
      }
    },
    onExpandSidebar: () => setSidebarCollapsed(false),
    onCloseSidebar: () => setSidebarOpen(false),
    currentReport,
    onSelectReport: (reportItem) => {
      setCurrentReport(reportItem)
    },
    currentStatement,
    onSelectStatement: (stmtItem) => {
      setCurrentStatement(stmtItem)
    },
    searchQuery,
    onSearchChange: setSearchQuery,
    isDark,
    onToggleTheme: handleToggleTheme,
    onOpenProfile: () => navigate(isAdmin ? PATHS.ADMIN_PROFILE : PATHS.USER_PROFILE),
    onFilterChange: (filter) => {
      if (filter === 'Commission') {
        const commReport = {
          id: isAdmin ? 'admin-rep-comm' : 'rep-comm',
          label: 'Commission Report',
          reportType: 'comm',
          title: 'Commission Report',
        }
        setCurrentReport(commReport)
        navigate(`${isAdmin ? PATHS.ADMIN_REPORTS : PATHS.USER_REPORTS}?type=comm`)
      } else {
        setStatusFilter(filter)
        navigate(isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD)
      }
    },
    onShowToast: showToast,
    onLogout: handleLogout,
  }

  return (
    <>
      <AppRoutes
        layoutProps={layoutProps}
        currentReport={currentReport}
        onSelectReport={(reportItem) => setCurrentReport(reportItem)}
        currentStatement={currentStatement}
        transactions={txnList}
        dashboardContent={dashboardContent}
        onSimulateTransaction={handleCreateTransaction}
        onOpenModal={handleOpenServiceModal}
        onShowToast={showToast}
        onLoginSuccess={(loggedUser) => {
          const resolvedRole = normalizeRole(
            loggedUser?.role_slug ??
            loggedUser?.role ??
            loggedUser?.role_id ??
            loggedUser?.roleId ??
            role
          )
          const userKycStatus =
            loggedUser?.kyc?.status || loggedUser?.kyc_status || loggedUser?.kycStatus
          if (isAdminRole(resolvedRole)) {
            navigate(PATHS.ADMIN_DASHBOARD, { replace: true })
          } else if (!isKycUnlocked(userKycStatus)) {
            navigate(PATHS.KYC, { replace: true })
          } else {
            const targetPortal = getPortalBasePath(resolvedRole)
            navigate(`${targetPortal}/dashboard`, { replace: true })
          }
          showToast(`Welcome back, ${loggedUser?.name || 'User'}!`)
        }}
      />

      {/* Shared Modals */}
      <Suspense fallback={null}>
        {Boolean(modalService) && (
          <ServiceModal
            isOpen={Boolean(modalService)}
            serviceName={modalService || ''}
            onClose={() => setModalService(null)}
            onSubmitEntry={handleCreateTransaction}
          />
        )}

        {isRupayModalOpen && (
          <RupayUpiModal
            isOpen={isRupayModalOpen}
            onClose={() => setIsRupayModalOpen(false)}
            onShowToast={showToast}
          />
        )}
      </Suspense>

      <Toast toast={toast} />
    </>
  )
}
