import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthContext } from '../core/auth/AuthProvider'
import AdminProtectedRoute from '../core/auth/AdminProtectedRoute'
import UserProtectedRoute from '../core/auth/UserProtectedRoute'
import AppRoutes from '../core/router/AppRoutes'
import { TenantProvider } from '../tenants/TenantProvider'
import { ToastProvider } from '../context/ToastContext'
import { NotificationProvider } from '../context/NotificationContext'
import { ROLES } from '../constants/roles'
import { KYC_STATUSES } from '../constants/kycStatus'
import { PATHS } from '../routes/paths'

vi.mock('../services/notifications/notificationService', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    notificationService: {
      list: vi.fn().mockResolvedValue([]),
      markAsRead: vi.fn().mockResolvedValue({ ok: true }),
      markAllRead: vi.fn().mockResolvedValue({ ok: true }),
      remove: vi.fn().mockResolvedValue({ ok: true }),
      clearRead: vi.fn().mockResolvedValue({ ok: true }),
    },
  }
})

afterEach(() => {
  cleanup()
})

function renderRoutes(authValue, initialEntry) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route element={<AdminProtectedRoute />}>
            <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
          </Route>
          <Route element={<UserProtectedRoute requireKyc={false} />}>
            <Route path="/kyc" element={<div>KYC Page</div>} />
            <Route path="/user/profile" element={<div>Profile Page</div>} />
          </Route>
          <Route element={<UserProtectedRoute requireKyc />}>
            <Route path="/user/dashboard" element={<div>User Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

describe('Role & KYC Route Guards', () => {
  it('redirects unauthenticated requests to /login', () => {
    renderRoutes(
      { isAuthenticated: false, isAdmin: false, isKycUnlocked: false, role: ROLES.RT },
      '/user/dashboard'
    )
    expect(screen.getByText('Login Page')).toBeTruthy()
  })

  it('allows AD only in /admin/* and redirects non-AD away from /admin/*', () => {
    renderRoutes(
      { isAuthenticated: true, isAdmin: true, isKycUnlocked: true, role: ROLES.AD },
      '/admin/dashboard'
    )
    expect(screen.getByText('Admin Dashboard')).toBeTruthy()
    cleanup()

    renderRoutes(
      { isAuthenticated: true, isAdmin: false, isKycUnlocked: true, role: ROLES.RT },
      '/admin/dashboard'
    )
    expect(screen.getByText('User Dashboard')).toBeTruthy()
  })

  it('gates KYC-required routes to /kyc while keeping /user/profile accessible', () => {
    renderRoutes(
      {
        isAuthenticated: true,
        isAdmin: false,
        isKycUnlocked: false,
        role: ROLES.MD,
        kycStatus: KYC_STATUSES.NOT_SUBMITTED,
      },
      '/user/dashboard'
    )
    expect(screen.getByText('KYC Page')).toBeTruthy()
    cleanup()

    renderRoutes(
      {
        isAuthenticated: true,
        isAdmin: false,
        isKycUnlocked: false,
        role: ROLES.MD,
        kycStatus: KYC_STATUSES.NOT_SUBMITTED,
      },
      '/user/profile'
    )
    expect(screen.getByText('Profile Page')).toBeTruthy()
  })

  it('renders /user/notifications in AppRoutes without redirecting away', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={queryClient}>
        <TenantProvider>
          <ToastProvider>
            <AuthContext.Provider
              value={{
                isAuthenticated: true,
                isAdmin: false,
                isKycUnlocked: true,
                role: ROLES.RT,
                kycStatus: KYC_STATUSES.APPROVED,
                user: { id: '207', name: 'Test Retailer', role: ROLES.RT },
              }}
            >
              <NotificationProvider>
                <MemoryRouter initialEntries={[PATHS.USER_NOTIFICATIONS]}>
                  <AppRoutes />
                </MemoryRouter>
              </NotificationProvider>
            </AuthContext.Provider>
          </ToastProvider>
        </TenantProvider>
      </QueryClientProvider>
    )

    expect(
      await screen.findByRole('heading', { name: 'Notifications' }, { timeout: 4000 })
    ).toBeTruthy()
  })
})
