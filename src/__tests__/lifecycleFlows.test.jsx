import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { generateSecurePassword } from '../features/users/utils/passwordGenerator'
import LoginPage from '../features/auth/LoginPage'
import UsersDirectoryPage from '../features/users/UsersDirectoryPage'
import AdminKycReviewPage from '../features/admin/AdminKycReviewPage'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/auth/authService'
import { userService } from '../services/users/userService'
import * as usersApi from '../features/users/api/usersApi'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({
    showToast: vi.fn(),
  }),
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('../services/auth/authService', () => ({
  authService: {
    authenticateWithMe: vi.fn(),
    requestOtp: vi.fn(),
    verifyOtp: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

vi.mock('../services/users/userService', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    userService: {
      ...actual.userService,
      fetchBackendDescendantRoles: vi.fn(),
      listUsersPaginated: vi.fn(),
      createUser: vi.fn(),
    },
  }
})

vi.mock('../features/users/api/usersApi', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    listAdminKycApplications: vi.fn(),
    getAdminKycCaseById: vi.fn(),
    approveAdminKyc: vi.fn(),
    rejectAdminKyc: vi.fn(),
  }
})

function renderWithQuery(ui, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('End-to-End Lifecycle Phases 1, 2 & 5', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('generateSecurePassword returns a 12-character mixed password', () => {
    const pw = generateSecurePassword(12)
    expect(pw).toHaveLength(12)
    expect(/[A-Z]/.test(pw)).toBe(true)
    expect(/[a-z]/.test(pw)).toBe(true)
    expect(/[0-9]/.test(pw)).toBe(true)
    expect(/[!@#$%&*]/.test(pw)).toBe(true)
  })

  it('Phase 1 LoginPage validates via RHF+Zod, runs authenticateWithMe -> OTP popup -> login', async () => {
    const loginMock = vi.fn()
    const verifyOtpMock = vi.fn().mockResolvedValue({
      id: '132',
      name: 'Karan Gehlot',
      role: 'MD',
      role_id: 6,
      kyc: { status: 'pending' },
    })
    const onLoginSuccess = vi.fn()

    useAuth.mockReturnValue({
      login: loginMock,
      verifyOtp: verifyOtpMock,
    })

    authService.authenticateWithMe.mockResolvedValue({
      token: 'jwt_token_123',
      requiresOtp: true,
      user: {
        id: '132',
        name: 'Karan Gehlot',
        role: 'MD',
        role_id: 6,
        phone: '9876543210',
        kyc: { status: 'pending' },
      },
    })
    authService.requestOtp.mockResolvedValue({ success: true })

    renderWithQuery(<LoginPage onLoginSuccess={onLoginSuccess} />, '/login')

    fireEvent.change(screen.getByPlaceholderText('merchant@nyro.in'), {
      target: { value: 'merchant@nyro.in' },
    })
    fireEvent.change(screen.getByPlaceholderText('Enter password'), {
      target: { value: 'StrongPass@123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }))

    await waitFor(() => {
      expect(authService.authenticateWithMe).toHaveBeenCalled()
      expect(screen.getByText(/Verify One-Time Password/i)).toBeTruthy()
    })

    for (let i = 1; i <= 6; i++) {
      fireEvent.change(screen.getByLabelText(`OTP digit ${i}`), {
        target: { value: String(i) },
      })
    }
    const verifyBtn = screen.getByRole('button', { name: /Verify & Sign in/i })
    await waitFor(() => {
      expect(verifyBtn.disabled).toBe(false)
    })
    fireEvent.click(verifyBtn)

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith(
        expect.objectContaining({
          token: 'jwt_token_123',
          user: expect.objectContaining({ id: '132', role: 'MD' }),
        }),
      )
      expect(onLoginSuccess).toHaveBeenCalled()
    })
  }, 15000)

  it('Phase 2 UsersDirectoryPage creates user via AddAgentModal and shows AgentCredentialSuccess', async () => {
    useAuth.mockReturnValue({
      role: 'AD',
      canManageDownline: true,
    })

    userService.fetchBackendDescendantRoles.mockResolvedValue([
      { id: 6, slug: 'MD', name: 'Master Distributor' },
      { id: 8, slug: 'RT', name: 'Retailer' },
    ])
    userService.listUsersPaginated.mockResolvedValue({
      items: [
        {
          id: '207',
          name: 'Rahul Sharma',
          email: 'rahul.rt@nyro.in',
          phone: '9876501234',
          role: 'RT',
          roleId: 8,
          shop: 'Sharma Point',
          city: 'Jodhpur',
          kycStatus: 'pending',
          status: 'Active',
          walletBalance: '₹1,200.00',
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    })
    userService.createUser.mockResolvedValue({ id: '305', name: 'Neha Patel' })

    renderWithQuery(<UsersDirectoryPage isAdminPortal />, '/admin/users?roleId=8')

    expect(await screen.findByText('Rahul Sharma')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /\+ Create User/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.change(screen.getByPlaceholderText('Aarav Mehta'), {
      target: { value: 'Neha Patel' },
    })
    fireEvent.change(screen.getByPlaceholderText('9876543210'), {
      target: { value: '9898989898' },
    })
    fireEvent.change(screen.getByPlaceholderText('partner@nyro.in'), {
      target: { value: 'Neha.Patel@nyro.in' },
    })

    const modalSubmit = screen.getAllByRole('button', { name: /^Create User$/i })[0]
    fireEvent.click(modalSubmit)

    await waitFor(() => {
      expect(userService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Neha Patel',
          mobile: '9898989898',
          email: 'neha.patel@nyro.in',
        }),
      )
      expect(screen.getByText(/User Created & Credentials Ready/i)).toBeTruthy()
    })
  })

  it('Phase 5 AdminKycReviewPage loads queue via GET /admin/kyc, inspects case, and approves KYC', async () => {
    useAuth.mockReturnValue({
      user: { id: '1', role: 'AD', role_id: 1 },
      role: 'AD',
      isAdmin: true,
    })

    usersApi.listAdminKycApplications.mockResolvedValue([
      {
        case_id: 'KYC-207',
        user_id: '207',
        applicant_name: 'Rahul Sharma',
        email: 'rahul.rt@nyro.in',
        phone: '9876501234',
        role: 'RT',
        role_id: 8,
        shop: 'Sharma Point',
        city: 'Jodhpur',
        status: 'under_review',
      },
    ])
    usersApi.getAdminKycCaseById.mockResolvedValue({
      case_id: 'KYC-207',
      user_id: '207',
      status: 'under_review',
      aadhaar_masked: 'XXXX-XXXX-1234',
      pan_masked: 'ABCDE1234F',
      bank_name: 'SBI',
      ifsc: 'SBIN0000123',
      assets: [{ id: 'selfie', label: 'Signatory Selfie', status: 'uploaded' }],
    })
    usersApi.approveAdminKyc.mockResolvedValue({ status: 'approved' })

    renderWithQuery(<AdminKycReviewPage />, '/admin/kyc')

    expect(await screen.findByText(/Rahul Sharma/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Inspect/i }))

    await waitFor(() => {
      expect(usersApi.getAdminKycCaseById).toHaveBeenCalledWith('KYC-207')
      expect(screen.getByRole('button', { name: /Approve KYC/i })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: /Approve KYC/i }))

    await waitFor(() => {
      expect(usersApi.approveAdminKyc).toHaveBeenCalledWith('KYC-207')
    })
  })
})
