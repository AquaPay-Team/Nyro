import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import NotificationsPage from '../features/notifications/NotificationsPage'
import { NotificationProvider } from '../context/NotificationContext'
import { AuthContext } from '../core/auth/AuthProvider'
import { ToastProvider } from '../context/ToastContext'
import { notificationService } from '../services/notifications/notificationService'
import { ROLES } from '../constants/roles'
import { PATHS } from '../routes/paths'

vi.mock('../services/notifications/notificationService', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    notificationService: {
      list: vi.fn(),
      markAsRead: vi.fn(),
      markAllRead: vi.fn(),
      remove: vi.fn(),
      clearRead: vi.fn(),
    },
  }
})

const API_NOTIFICATIONS = [
  {
    id: 'n-101',
    title: 'Wallet Credited',
    message: 'Rs. 1,500.00 credited to main wallet.',
    category: 'wallet',
    reference: 'TXN-998877',
    timestamp: '2026-12-14 11:45 AM',
    unread: true,
  },
  {
    id: 'n-102',
    title: 'Settlement Completed',
    message: 'Batch settlement processed successfully.',
    category: 'settlement',
    reference: 'STL-4422',
    timestamp: '2026-12-13 06:10 PM',
    unread: false,
  },
]

function renderNotificationsPage({ isAdmin = false, initialEntry = PATHS.USER_NOTIFICATIONS } = {}) {
  const authValue = {
    isAuthenticated: true,
    isAdmin,
    isKycUnlocked: true,
    role: isAdmin ? ROLES.AD : ROLES.RT,
    user: { id: '207', name: 'Test User', role: isAdmin ? ROLES.AD : ROLES.RT },
  }

  return render(
    <AuthContext.Provider value={authValue}>
      <ToastProvider>
        <NotificationProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route
                path={PATHS.USER_NOTIFICATIONS}
                element={<NotificationsPage portalMode="user" />}
              />
              <Route
                path={PATHS.ADMIN_NOTIFICATIONS}
                element={<NotificationsPage portalMode="admin" />}
              />
              <Route path={PATHS.USER_DASHBOARD} element={<div>User Dashboard</div>} />
              <Route path={PATHS.ADMIN_DASHBOARD} element={<div>Admin Dashboard</div>} />
            </Routes>
          </MemoryRouter>
        </NotificationProvider>
      </ToastProvider>
    </AuthContext.Provider>
  )
}

describe('NotificationsPage (Production API-backed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    notificationService.list.mockResolvedValue(API_NOTIFICATIONS)
    notificationService.markAsRead.mockResolvedValue({ ok: true })
    notificationService.markAllRead.mockResolvedValue({ ok: true })
    notificationService.remove.mockResolvedValue({ ok: true })
    notificationService.clearRead.mockResolvedValue({ ok: true })
  })

  afterEach(() => {
    cleanup()
  })

  it('fetches real notifications from notificationService and supports All/Unread/Read tabs, category filter, and search', async () => {
    renderNotificationsPage({ isAdmin: false })

    await waitFor(() => {
      expect(screen.getByText('Wallet Credited')).toBeTruthy()
    })

    expect(notificationService.list).toHaveBeenCalledWith({ portalMode: 'user' })
    expect(screen.getByText('1 Unread')).toBeTruthy()
    expect(screen.getByText('Settlement Completed')).toBeTruthy()

    // No side navigation buttons like "View UPI Report" or "Go to Payouts" or per-row "Mark read"
    expect(screen.queryByText(/View UPI Report/i)).toBeNull()
    expect(screen.queryByText(/Go to Payouts/i)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mark read' })).toBeNull()

    // Unread tab
    fireEvent.click(screen.getByRole('tab', { name: /Unread/i }))
    expect(screen.getByText('Wallet Credited')).toBeTruthy()
    expect(screen.queryByText('Settlement Completed')).toBeNull()

    // Read tab
    fireEvent.click(screen.getByRole('tab', { name: /^Read/i }))
    expect(screen.getByText('Settlement Completed')).toBeTruthy()
    expect(screen.queryByText('Wallet Credited')).toBeNull()

    // Back to All + Category filter + Search
    fireEvent.click(screen.getByRole('tab', { name: /^All/i }))
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'wallet' },
    })
    expect(screen.getByText('Wallet Credited')).toBeTruthy()
    expect(screen.queryByText('Settlement Completed')).toBeNull()

    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'all' },
    })
    fireEvent.change(screen.getByLabelText('Search notifications'), {
      target: { value: 'STL-4422' },
    })
    expect(screen.getByText('Settlement Completed')).toBeTruthy()
    expect(screen.queryByText('Wallet Credited')).toBeNull()
  })

  it('opens notification to read and marks it read via API, and supports deleting via the delete button', async () => {
    renderNotificationsPage({ isAdmin: false })

    await waitFor(() => {
      expect(screen.getByText('Wallet Credited')).toBeTruthy()
    })

    fireEvent.click(screen.getByText('Wallet Credited'))

    await waitFor(() => {
      expect(notificationService.markAsRead).toHaveBeenCalledWith('n-101')
      expect(screen.getByRole('dialog')).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Close notification' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Delete Wallet Credited' }))

    await waitFor(() => {
      expect(notificationService.remove).toHaveBeenCalledWith('n-101')
      expect(screen.queryByText('Wallet Credited')).toBeNull()
    })
  })

  it('shows clean empty state without mock data when API returns empty array', async () => {
    notificationService.list.mockResolvedValue([])
    renderNotificationsPage({ isAdmin: false })

    await waitFor(() => {
      expect(screen.getByText('No notifications yet')).toBeTruthy()
    })
    expect(screen.queryByText(/Restore Sample Alerts/i)).toBeNull()
  })

  it('loads admin portal notifications and navigates back to Admin Dashboard', async () => {
    notificationService.list.mockResolvedValue([
      {
        id: 'adm-1',
        title: 'New KYC Application Submitted',
        message: 'Retailer submitted KYC #42 for review.',
        category: 'kyc',
        reference: 'KYC-42',
        timestamp: '2026-12-15 10:30 AM',
        unread: true,
      },
    ])

    renderNotificationsPage({ isAdmin: true, initialEntry: PATHS.ADMIN_NOTIFICATIONS })

    await waitFor(() => {
      expect(screen.getByText('New KYC Application Submitted')).toBeTruthy()
    })

    expect(notificationService.list).toHaveBeenCalledWith({ portalMode: 'admin' })
    expect(
      screen.getByText(
        'Monitor platform-wide admin alerts for KYC submissions, payouts, registrations, and fund requests.',
      ),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Back to Dashboard/i }))
    await waitFor(() => {
      expect(screen.getByText('Admin Dashboard')).toBeTruthy()
    })
  })
})
