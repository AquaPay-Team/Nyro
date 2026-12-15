import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AppLayout from '../components/layout/AppLayout'
import { AuthContext } from '../core/auth/AuthProvider'
import { TenantProvider } from '../tenants/TenantProvider'
import { ROLES } from '../constants/roles'

function Harness({ portalMode = 'admin' }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const handleToggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setSidebarCollapsed((prev) => !prev)
    } else {
      setSidebarOpen((prev) => !prev)
    }
  }

  return (
    <AppLayout
      portalMode={portalMode}
      sidebarOpen={sidebarOpen}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={handleToggleSidebar}
      onExpandSidebar={() => setSidebarCollapsed(false)}
      onCloseSidebar={() => setSidebarOpen(false)}
      searchQuery=""
      onSearchChange={() => {}}
      isDark={false}
      onToggleTheme={() => {}}
    >
      <div>Page Content</div>
    </AppLayout>
  )
}

function renderHarness(portalMode = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const authValue = {
    isAuthenticated: true,
    isAdmin: portalMode === 'admin',
    isKycUnlocked: true,
    canManageDownline: true,
    role: portalMode === 'admin' ? ROLES.AD : ROLES.RT,
    user: { id: '1', name: 'Admin User', role: portalMode === 'admin' ? ROLES.AD : ROLES.RT },
  }

  return render(
    <QueryClientProvider client={queryClient}>
      <TenantProvider>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={[portalMode === 'admin' ? '/admin/dashboard' : '/user/dashboard']}>
            <Harness portalMode={portalMode} />
          </MemoryRouter>
        </AuthContext.Provider>
      </TenantProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
})

describe('Header Menu Bar & Icon-Rail Sidebar Toggle', () => {
  it('collapses sidebar to 72px icon rail on desktop (>= 1024px) keeping menu icons visible and expands back', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 })
    renderHarness('admin')

    const sidebar = document.getElementById('sidebar')
    const toggleBtn = screen.getByRole('button', { name: 'Toggle Sidebar' })

    expect(sidebar.className).toContain('lg:w-[240px]')

    // Collapse to icon rail
    fireEvent.click(toggleBtn)
    expect(sidebar.className).toContain('lg:w-[72px]')
    expect(screen.getByRole('button', { name: 'Dashboard' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Fund' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Logout' })).toBeTruthy()

    // Clicking a submenu icon while collapsed expands the sidebar back to full width
    fireEvent.click(screen.getByRole('button', { name: 'Fund' }))
    expect(sidebar.className).toContain('lg:w-[240px]')

    // Toggle collapse and expand again via menu button
    fireEvent.click(toggleBtn)
    expect(sidebar.className).toContain('lg:w-[72px]')
    fireEvent.click(toggleBtn)
    expect(sidebar.className).toContain('lg:w-[240px]')
  })

  it('opens and closes slide-over drawer on mobile (< 1024px)', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 375 })
    renderHarness('user')

    const sidebar = document.getElementById('sidebar')
    const toggleBtn = screen.getByRole('button', { name: 'Toggle Sidebar' })

    expect(sidebar.className).toContain('-translate-x-full')

    fireEvent.click(toggleBtn)
    expect(sidebar.className).toContain('translate-x-0')

    fireEvent.click(toggleBtn)
    expect(sidebar.className).toContain('-translate-x-full')
  })
})
