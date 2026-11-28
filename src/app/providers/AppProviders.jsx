import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TenantProvider } from '../../tenants/TenantProvider'
import { AuthProvider } from '../../core/auth/AuthProvider'
import { ThemeProvider } from '../../context/ThemeContext'
import { ToastProvider } from '../../context/ToastContext'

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
 * - QueryClientProvider (@tanstack/react-query)
 * - TenantProvider (white-label dynamic theming & resolution)
 * - AuthProvider (unified RBAC & session management)
 * - ThemeProvider (Light / Dark mode)
 * - ToastProvider (centralized alerts)
 */
export default function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TenantProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </TenantProvider>
    </QueryClientProvider>
  )
}
