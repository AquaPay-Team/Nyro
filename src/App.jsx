import { Suspense, lazy, useState, useEffect } from 'react'
import AppLayout from './components/layout/AppLayout'
import Toast from './components/common/Toast'
import ErrorBoundary from './components/common/ErrorBoundary'
import BalanceCards from './features/dashboard/BalanceCards'
import ServicesSection from './features/dashboard/ServicesSection'
import MetricsSection from './features/dashboard/MetricsSection'
import TransactionsTable from './features/transactions/TransactionsTable'
import AppRoutes from './core/router/AppRoutes'
import RoleGuard from './core/auth/RoleGuard'
import { ROLES } from './config/roles'
import { useAuth } from './core/auth/AuthProvider'
import { useTheme } from './hooks/useTheme'
import { useToast } from './hooks/useToast'
import { useTenant } from './tenants/TenantProvider'
import { defaultTransactions } from './data/dashboardData'
import { transactionService } from './services/transactions/transactionService'
import { sanitizeErrorMessage } from './utils/errorHandler'
import { FullAppSkeleton } from './components/common/SkeletonLoaders'

// Code-split modals
const ServiceModal = lazy(() => import('./features/transactions/ServiceModal'))
const ProfileModal = lazy(() => import('./features/profile/ProfileModal'))
const RupayUpiModal = lazy(() => import('./features/wallet/RupayUpiModal'))

export default function App() {
  const { user: authUser, isAuthenticated, role, logout } = useAuth()
  const activeUser = authUser || { id: '', name: 'Merchant', role: role || 'user' }
  const { isDark, toggleTheme } = useTheme()
  const { toast, showToast } = useToast()
  const { tenant } = useTenant()

  const [currentView, setCurrentView] = useState('dashboard') // 'dashboard' | 'rupay-upi' | 'transfer-return' | 'transaction-report' | 'profile' | 'login'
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
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [txnList, setTxnList] = useState(defaultTransactions)
  const [modalService, setModalService] = useState(null)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isRupayModalOpen, setIsRupayModalOpen] = useState(false)
  const [isAppLoading, setIsAppLoading] = useState(true)
  const [isTxLoading, setIsTxLoading] = useState(false)

  // Initial application skeleton loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsAppLoading(false)
    }, 450)
    return () => clearTimeout(timer)
  }, [])

  // Fetch transactions from backend
  const loadTransactions = () => {
    setIsTxLoading(true)
    transactionService
      .list({ status: statusFilter, search: searchQuery })
      .then((res) => {
        if (res && res.items && res.items.length > 0) {
          setTxnList(res.items)
        }
      })
      .catch(() => {})
      .finally(() => setIsTxLoading(false))
  }

  useEffect(() => {
    loadTransactions()
  }, [statusFilter, searchQuery])

  const handleToggleTheme = () => {
    toggleTheme((next) => {
      showToast(next ? `Switched to ${tenant.shortName} Midnight Navy Dark Mode` : `Switched to ${tenant.shortName} Warm Alabaster Light Mode`)
    })
  }

  const handleCreateTransaction = async ({ amount, product }) => {
    try {
      const newTx = await transactionService.create({ amount, product })
      if (newTx) {
        setTxnList((prev) => [newTx, ...prev])
      } else {
        loadTransactions()
      }
      showToast(`+₹${amount} transaction posted successfully`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to add transaction. Please try again.'))
    }
  }

  const handleLogout = async () => {
    await logout()
    setCurrentView('login')
    showToast('Logged out safely. Please sign in with OTP.')
  }

  // App-wide Skeleton Loader during application load
  if (isAppLoading) {
    return <FullAppSkeleton />
  }

  // Standalone Full-screen Login Page View
  if (currentView === 'login' || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-canvas text-inkPrimary font-sans antialiased selection:bg-brandTint selection:text-brand">
        <AppRoutes
          currentView="login"
          onViewChange={setCurrentView}
          onLoginSuccess={(loggedUser) => {
            setCurrentView('dashboard')
            showToast(`Welcome back, ${loggedUser?.name || 'User'}!`)
          }}
        />
        <Toast toast={toast} />
      </div>
    )
  }

  // Dashboard content with preserved UI design and FeatureGuard wrappers
  const dashboardContent = (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.USER]}>
      {/* Dashboard Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] font-bold tracking-tight leading-[1.25] text-inkPrimary">
            Good morning, {activeUser.name ? activeUser.name.split(' ')[0] : 'Karan'}
          </h1>
        </div>

        <div className="flex items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-borderDefault bg-surface px-4 py-1.5 text-[13px] font-semibold text-inkPrimary shadow-xs">
            <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Fri, 27 Nov, 2026</span>
          </div>
        </div>
      </div>

      {/* Row 1: Top 3 Balance Cards */}
      <ErrorBoundary name="BalanceCardsBoundary">
        <BalanceCards
        onAction={(card) => {
         if (card.serviceModal === 'Add Money') {
          setModalService(null)
          setCurrentView('add-money')
         } else if (card.serviceModal === 'Rupay UPI Load') {
          setIsRupayModalOpen(true)
         } else {
        setModalService(card.serviceModal)
        }
     }}
          onTransfer={() => setModalService('Payout')}
          onShowToast={showToast}
        />
      </ErrorBoundary>

      {/* Row 2: Services Section */}
      <ErrorBoundary name="ServicesBoundary">
        <ServicesSection
  onOpenModal={(serviceName) => {
    if (serviceName === 'Rupay UPI Load') {
      setIsRupayModalOpen(true)
    } else {
      setModalService(serviceName)
    }
  }}
  onOpenPage={(view) => {
    setModalService(null)
    setCurrentView(view)
  }}
  onShowToast={showToast}
/>
      </ErrorBoundary>

      {/* Row 3: Metric Strip (Summary) */}
      <ErrorBoundary name="MetricsBoundary">
        <MetricsSection onShowToast={showToast} />
      </ErrorBoundary>

      {/* Row 4: Recent Transactions Table */}
      <ErrorBoundary name="TransactionsBoundary">
        <TransactionsTable
          transactions={txnList}
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onShowToast={showToast}
          isLoading={isTxLoading}
        />
      </ErrorBoundary>
    </RoleGuard>
  )

  return (
    <AppLayout
      sidebarOpen={sidebarOpen}
      onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      onCloseSidebar={() => setSidebarOpen(false)}
      currentView={currentView}
      currentReport={currentReport}
      onSelectReport={(reportItem) => {
        setCurrentReport(reportItem)
        setCurrentView('transaction-report')
      }}
      currentStatement={currentStatement}
      onSelectStatement={(statementItem) => {
        setCurrentStatement(statementItem)
        setCurrentView('account-statement')
      }}
      onViewChange={setCurrentView}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      isDark={isDark}
      onToggleTheme={handleToggleTheme}
      onOpenProfile={() => {
        setCurrentView('profile')
      }}
      onFilterChange={(filter) => {
        setCurrentView('dashboard')
        setStatusFilter(filter)
      }}
      onOpenModal={(svc) => setModalService(svc)}
      onOpenRupayModal={() => setIsRupayModalOpen(true)}
      onShowToast={showToast}
      onLogout={handleLogout}
    >
      <AppRoutes
        currentView={currentView}
        currentReport={currentReport}
        onSelectReport={(reportItem) => {
          setCurrentReport(reportItem)
          setCurrentView('transaction-report')
        }}
        currentStatement={currentStatement}
        transactions={txnList}
        onViewChange={setCurrentView}
        dashboardContent={dashboardContent}
        onSimulateTransaction={handleCreateTransaction}
        onShowToast={showToast}
        onLoginSuccess={(loggedUser) => {
          setCurrentView('dashboard')
          showToast(`Welcome back, ${loggedUser?.name || 'User'}!`)
        }}
      />

      {/* Modals */}
      <Suspense fallback={null}>
        {Boolean(modalService) && (
          <ServiceModal
            isOpen={Boolean(modalService)}
            serviceName={modalService || ''}
            onClose={() => setModalService(null)}
            onSubmitEntry={handleCreateTransaction}
          />
        )}

        {isProfileOpen && (
          <ProfileModal
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            onShowToast={showToast}
          />
        )}

        {isRupayModalOpen && (
          <RupayUpiModal
            isOpen={isRupayModalOpen}
            onClose={() => setIsRupayModalOpen(false)}
            onSubmitEntry={handleCreateTransaction}
            onShowToast={showToast}
          />
        )}
      </Suspense>

      {/* Toast Notification Banner */}
      <Toast toast={toast} />
    </AppLayout>
  )
}
