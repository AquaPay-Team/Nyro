import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import UserProfile from '../features/users/pages/UserProfile'
import ProfilePage from '../features/profile/ProfilePage'
import { useAuth } from '../hooks/useAuth'
import * as usersApi from '../features/users/api/usersApi'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('../features/users/api/usersApi', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    fetchBackendUserById: vi.fn(),
    getCurrentUser: vi.fn(),
    updateBackendUser: vi.fn(),
    resetBackendUserPassword: vi.fn(),
    getKycStatus: vi.fn(),
    getAdminKycDetailsByUserId: vi.fn(),
    approveAdminKyc: vi.fn(),
    rejectAdminKyc: vi.fn(),
    getAdminKycDocument: vi.fn(),
  }
})

const ADMIN_USER = {
  id: '100',
  name: 'Super Admin',
  role: 'AD',
  role_id: 1,
}

const PARTNER_USER = {
  id: '207',
  name: 'Aarav Enterprises',
  email: 'aarav@nyro.in',
  mobile: '9876543210',
  shopname: 'Aarav FinServe',
  address: '12 MG Road',
  city: 'Jaipur',
  state: 'Rajasthan',
  pincode: '302001',
  status: 'active',
  dob: '1994-05-14',
  role: 'MD',
  role_id: 6,
  kyc_status: 'pending_review',
  wallet_locked: false,
  daily_limit: 500000,
}

const KYC_DOSSIER = {
  case_id: 'CASE-207',
  status: 'pending_review',
  aadhaar_masked: 'XXXX-XXXX-4321',
  pan_masked: 'ABCDE1234F',
  bank_name: 'HDFC Bank',
  ifsc: 'HDFC0001234',
  assets: [
    { id: 'asset-pan', label: 'PAN Card', status: 'uploaded' },
  ],
}

function renderProfileRoute(initialEntry) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/admin/profile" element={<UserProfile />} />
          <Route path="/admin/users/:id" element={<UserProfile />} />
          <Route path="/user/profile" element={<UserProfile />} />
          <Route path="/user/team/:id" element={<UserProfile />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('UserProfile module', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders all 7 tabs for Admin on /admin/users/207 and supports editing, KYC decision & password dialog', async () => {
    useAuth.mockReturnValue({
      user: ADMIN_USER,
      updateUser: vi.fn(),
    })
    usersApi.fetchBackendUserById.mockResolvedValue({ ...PARTNER_USER })
    usersApi.getAdminKycDetailsByUserId.mockResolvedValue({ ...KYC_DOSSIER })
    usersApi.updateBackendUser.mockResolvedValue({ ...PARTNER_USER, name: 'Aarav Updated' })
    usersApi.approveAdminKyc.mockResolvedValue({ ok: true })

    renderProfileRoute('/admin/users/207')

    await waitFor(() => {
      expect(screen.getByText('Aarav Enterprises')).toBeTruthy()
      expect(screen.getByRole('button', { name: /View & Verify KYC/i })).toBeTruthy()
    })

    const expectedTabs = [
      'Profile',
      'Schemes',
      'Security',
      'KYC',
      'Wallet Lock',
      'Parent Mapping',
      'Device Mapping',
    ]
    for (const label of expectedTabs) {
      expect(screen.getByRole('tab', { name: label })).toBeTruthy()
    }

    // Editable profile fields & Save Changes
    const nameInput = screen.getByDisplayValue('Aarav Enterprises')
    expect(nameInput.disabled).toBe(false)
    fireEvent.change(nameInput, { target: { value: 'Aarav Updated' } })
    expect(nameInput.value).toBe('Aarav Updated')
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }))

    await waitFor(() => {
      expect(usersApi.updateBackendUser).toHaveBeenCalledWith(
        '207',
        expect.objectContaining({ name: 'Aarav Updated' }),
      )
    })

    // View & Verify KYC CTA switches to KYC tab and supports Approve KYC
    fireEvent.click(screen.getByRole('button', { name: /View & Verify KYC/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Approve KYC/i })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /Approve KYC/i }))
    await waitFor(() => {
      expect(usersApi.approveAdminKyc).toHaveBeenCalledWith('CASE-207')
    })

    // Security tab opens Reset User Password dialog
    fireEvent.click(screen.getByRole('tab', { name: 'Security' }))
    const resetTrigger = await screen.findByRole('button', { name: /Reset User Password/i })
    fireEvent.click(resetTrigger)

    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText(/Reset Password for/i)).toBeTruthy()
  })

  it('clamps non-admin user on /user/team/207?tab=kyc strictly to 2 tabs with read-only fields', async () => {
    useAuth.mockReturnValue({
      user: {
        id: '207',
        name: 'Aarav Enterprises',
        role: 'MD',
        role_id: 6,
      },
      updateUser: vi.fn(),
    })
    usersApi.fetchBackendUserById.mockResolvedValue({ ...PARTNER_USER })
    usersApi.getKycStatus.mockResolvedValue({
      status: 'approved',
      masked_aadhaar: 'XXXX-XXXX-4321',
      masked_pan: 'ABCDE1234F',
    })

    renderProfileRoute('/user/team/207?tab=kyc')

    await waitFor(() => {
      expect(screen.getByText('Aarav Enterprises')).toBeTruthy()
    })

    // Strictly 2 tabs rendered
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(2)
    expect(screen.getByRole('tab', { name: 'Profile' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Security' })).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'KYC' })).toBeNull()
    expect(screen.queryByRole('tab', { name: 'Schemes' })).toBeNull()

    // Profile locked for compliance
    expect(
      screen.getByText(/Verified merchant profile fields are locked for compliance/i),
    ).toBeTruthy()
    expect(screen.getByDisplayValue('Aarav Enterprises').disabled).toBe(true)
    expect(screen.queryByRole('button', { name: /Save Changes/i })).toBeNull()

    // Inline password update form in Security tab
    fireEvent.click(screen.getByRole('tab', { name: 'Security' }))
    expect(await screen.findByText('Change Account Password')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Update Password/i })).toBeTruthy()
  })

  it('renders the standard ProfilePage UI when inspecting a downline user on /user/team/:id', async () => {
    useAuth.mockReturnValue({
      user: {
        id: '132',
        name: 'Karan Gehlot',
        role: 'MD',
        role_id: 6,
      },
      updateUser: vi.fn(),
    })
    usersApi.fetchBackendUserById.mockResolvedValue({ ...PARTNER_USER })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/user/team/207']}>
          <Routes>
            <Route path="/user/team/:id" element={<ProfilePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Aarav Enterprises' })).toBeTruthy()
    })

    expect(screen.getByRole('tab', { name: /General Profile/i })).toBeTruthy()
    expect(screen.getByDisplayValue('Aarav Enterprises').disabled).toBe(true)
    expect(screen.getByText(/Business entity/i)).toBeTruthy()
  })
})
