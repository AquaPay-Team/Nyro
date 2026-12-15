import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { TenantProvider } from '../../tenants/TenantProvider'
import { AuthProvider } from '../../core/auth/AuthProvider'
import { ThemeProvider } from '../../context/ThemeContext'
import { ToastProvider } from '../../context/ToastContext'
import { NotificationProvider } from '../../context/NotificationContext'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 60000,
    },
  },
})

/**
 * AppProviders:
 * - BrowserRouter (URL-driven routing)
 * - QueryClientProvider (@tanstack/react-query)
 * - TenantProvider (white-label dynamic theming & resolution)
 * - ThemeProvider (Light / Dark mode)
 * - ToastProvider (centralized alerts)
 * - AuthProvider (8-tier RBAC, KYC status & session hydration)
 */
export default function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <TenantProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <NotificationProvider>
                  {children}
                  <Toaster position="top-right" richColors />
                </NotificationProvider>
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </TenantProvider>
      </QueryClientProvider>
    </BrowserRouter>
  )
}
