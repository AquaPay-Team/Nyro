import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AccountStatementView from '../features/statement/AccountStatementView'
import TransferReturnView from '../features/wallet/TransferReturnView'
import RupayUpiView from '../features/wallet/RupayUpiView'
import ServiceWorkspaceView from '../features/services/ServiceWorkspaceView'
import { kycApi, parseApiError, resetMockKycCase } from '../features/kyc/api/kycApi'
import { normalizeAndValidateTenantSlug } from '../tenants/tenantResolver'
import { escapeCsvCell, isSafeUrl } from '../utils/formatters'
import { authService } from '../services/auth/authService'
import { ROLES } from '../constants/roles'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Frontend Audit Security & Regression Suite', () => {
  it('FE-001 & FE-007: AccountStatementView renders without .label and filters rows by date range', async () => {
    render(
      <AccountStatementView
        statementConfig={{
          id: 'stmt-settle-ledger',
          ledgerType: 'settlement',
          title: 'Settlement Ledger Statement',
        }}
      />,
    )

    await waitFor(() => {
      expect(document.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Filter transactions' }))
    const dateInputs = document.querySelectorAll('input[type="date"]')
    fireEvent.change(dateInputs[0], { target: { value: '2099-01-01' } })
    fireEvent.change(dateInputs[1], { target: { value: '2099-01-02' } })

    await waitFor(() => {
      expect(screen.getByText(/No active settlement ledger statement entries found/i)).toBeTruthy()
    })
  })

  it('NYRO-FE-001 & NYRO-FE-003: parseApiError sanitizes server internals & mock verifyStep1Otp rejects invalid OTP', async () => {
    const leakedErr = {
      message: 'Service is temporarily busy.',
      response: {
        data: {
          message: 'SQL syntax error at /var/app/node_modules/prisma/runtime/index.js',
        },
      },
    }
    const parsed = parseApiError(leakedErr, 'Unable to verify KYC.')
    expect(parsed.message).toBe('Unable to verify KYC.')

    const codedErr = {
      response: {
        data: { code: 'PAN_PROVIDER_BUSY', message: 'internal stack trace' },
      },
    }
    expect(parseApiError(codedErr).code).toBe('PAN_PROVIDER_BUSY')
    expect(parseApiError(codedErr).message).toContain('busy upstream')

    resetMockKycCase()
    await expect(kycApi.verifyStep1Otp({ otp: '000000' })).rejects.toThrow(/Invalid verification code/i)
    await expect(kycApi.verifyStep1Otp({ otp: '' })).rejects.toThrow(/Invalid verification code/i)
    const valid = await kycApi.verifyStep1Otp({ otp: '482910' })
    expect(valid.verified).toBe(true)
  })

  it('NYRO-FE-002: offline dev login rejects empty password and ignores substring admin escalation', async () => {
    await expect(
      authService.authenticateWithMe({ identifier: 'user@example.test', password: '' }),
    ).rejects.toThrow(/Password is required/i)

    const nonAdmin = await authService.authenticateWithMe({
      identifier: 'badadmin@example.test',
      password: 'Password123',
    })
    expect(nonAdmin.user.role).toBe(ROLES.MD)

    const demoAdmin = await authService.authenticateWithMe({
      identifier: 'demo-admin@nyro.test',
      password: 'Password123',
    })
    expect(demoAdmin.user.role).toBe(ROLES.AD)
  })

  it('NYRO-FE-005 & FE-012 & FE-013: validates tenant slugs, URLs, and CSV formula cells', () => {
    expect(normalizeAndValidateTenantSlug('client-a')).toBe('client-a')
    expect(normalizeAndValidateTenantSlug('unknown-tenant')).toBeNull()
    expect(normalizeAndValidateTenantSlug('../evil slug')).toBeNull()

    expect(isSafeUrl('/tenants/default/favicon.svg')).toBe(true)
    expect(isSafeUrl('https://digilocker.gov.in/auth', { allowRelative: false })).toBe(true)
    expect(isSafeUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false)

    expect(escapeCsvCell('=CMD()')).toBe('"\'=CMD()"')
    expect(escapeCsvCell('+100')).toBe('"\'+100"')
    expect(escapeCsvCell('Normal "Name"')).toBe('"Normal ""Name"""')
  })

  it('FE-006 & FE-025: TransferReturnView resolves loading spinner into empty state with module heading', async () => {
    render(<TransferReturnView onBackToDashboard={() => {}} onShowToast={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Transfer Return Report' })).toBeTruthy()
    expect(await screen.findByText('No transfer return records found')).toBeTruthy()
  })

  it('FE-010: RupayUpiView omits Name, Mobile, QR Vendor, renders real UPI QR, and validates Amount, UTR, and Slip', async () => {
    const onSubmitEntry = vi.fn()
    render(<RupayUpiView onBackToDashboard={() => {}} onSubmitEntry={onSubmitEntry} onShowToast={() => {}} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Rupay UPI Load Request' })).toBeTruthy()
    expect(document.querySelector('input[name="name"]')).toBeNull()
    expect(document.querySelector('input[name="mobile"]')).toBeNull()
    expect(screen.queryByText(/QR Vendor/i)).toBeNull()

    const qrImg = screen.getByRole('img', { name: /UPI Payment QR Code for 9725509355@timecosmos/i })
    expect(qrImg.getAttribute('data-upi-uri')).toBe(
      'upi://pay?pa=9725509355@timecosmos&pn=VD%20CHAMPION%20PRIVATE%20LIMITED&cu=INR',
    )

    fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: '500' } })
    expect(qrImg.getAttribute('data-upi-uri')).toBe(
      'upi://pay?pa=9725509355@timecosmos&pn=VD%20CHAMPION%20PRIVATE%20LIMITED&cu=INR&am=500.00',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }))

    expect(screen.getByRole('alert').textContent).toMatch(/valid UTR reference/i)
    expect(onSubmitEntry).not.toHaveBeenCalled()
  })

  it('FE-020: ServiceWorkspaceView validates 12-digit Aadhaar format on ABPS', () => {
    const onSubmitEntry = vi.fn()
    render(
      <MemoryRouter initialEntries={['/user/services/abps']}>
        <Routes>
          <Route
            path="/user/services/:serviceSlug"
            element={<ServiceWorkspaceView onSubmitEntry={onSubmitEntry} onShowToast={() => {}} />}
          />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByPlaceholderText('12-digit Aadhaar'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Process ABPS' }))
    expect(screen.getByText('Beneficiary Aadhaar Number must be a 12-digit number.')).toBeTruthy()
    expect(onSubmitEntry).not.toHaveBeenCalled()
  })
})
