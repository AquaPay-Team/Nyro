import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AccountStatementView from '../features/statement/AccountStatementView'
import TransferReturnView from '../features/wallet/TransferReturnView'
import RupayUpiView from '../features/wallet/RupayUpiView'
import ServiceWorkspaceView from '../features/services/ServiceWorkspaceView'
import { kycApi, parseApiError } from '../features/kyc/api/kycApi'
import { apiClient, httpClient } from '../core/http/apiClient'
import { transactionService } from '../services/transactions/transactionService'
import { walletService } from '../services/wallet/walletService'
import { normalizeAndValidateTenantSlug } from '../tenants/tenantResolver'
import { escapeCsvCell, isSafeUrl } from '../utils/formatters'
import { authService } from '../services/auth/authService'
import { ROLES } from '../constants/roles'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('Frontend Audit Security & Regression Suite', () => {
  it('FE-001 & FE-007: AccountStatementView loads from backend and filters rows by date range', async () => {
    vi.spyOn(transactionService, 'listStatements').mockResolvedValue({
      items: [
        {
          id: 'stlt-s1',
          date: '28/11/26',
          time: '15:14',
          timestamp: '28/11/26 15:14',
          name: 'Test Merchant',
          mob: '9876543210',
          type: 'Settlement T+1',
          txnTypeCategory: 'T+1',
          txnId: 'TXN-STMT-001',
          amount: '500.00',
          charge: '5.00',
          description: 'Settlement Batch',
          remark: 'Cleared',
          status: 'Success',
          opening: '100.00',
          credit: '+ 495.00',
          debit: '0',
          closing: '595.00',
          isCredit: true,
        },
      ],
      total: 1,
    })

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

  it('NYRO-FE-001 & NYRO-FE-003: parseApiError sanitizes server internals & verifyStep1Otp calls backend API cleanly', async () => {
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

    const postSpy = vi
      .spyOn(httpClient, 'post')
      .mockRejectedValueOnce(new Error('Invalid verification code.'))
      .mockResolvedValueOnce({ data: { verified: true } })

    await expect(kycApi.verifyStep1Otp({ otp: '000000' })).rejects.toThrow(/Invalid verification code/i)
    const valid = await kycApi.verifyStep1Otp({ otp: '123456' })
    expect(valid.verified).toBe(true)
    expect(postSpy).toHaveBeenCalledWith('/kyc/basic-details/verify-otp', { otp: '123456' })
  })

  it('NYRO-FE-002: authService rejects missing tokens & unrecognized roles from backend', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'backend')
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: {} })
    await expect(
      authService.authenticateWithMe({ identifier: 'user@example.test', password: 'secret' }),
    ).rejects.toThrow(/Missing access token/i)

    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { accessToken: 'tok-1' } })
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { user: { id: '9', role: 'UNKNOWN' } } })
    await expect(
      authService.authenticateWithMe({ identifier: 'user@example.test', password: 'secret' }),
    ).rejects.toThrow(/Unrecognized account role/i)

    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { accessToken: 'tok-2' } })
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: { user: { id: '1', role: ROLES.AD } } })
    const adminSession = await authService.authenticateWithMe({
      identifier: 'admin@nyro.in',
      password: 'Password123',
    })
    expect(adminSession.user.role).toBe(ROLES.AD)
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
    vi.spyOn(walletService, 'getTransferReturns').mockResolvedValue({ items: [] })
    render(<TransferReturnView onBackToDashboard={() => { }} onShowToast={() => { }} />)
    expect(screen.getByRole('heading', { name: 'Transfer Return Report' })).toBeTruthy()
    expect(await screen.findByText('No transfer return records found')).toBeTruthy()
  })

  it('FE-010: RupayUpiView omits static fallback QR, omits Name/Mobile/QR Vendor, and validates Amount, UTR, and Slip', async () => {
    vi.spyOn(walletService, 'getRupayQr').mockResolvedValue({
      qr_image: 'https://cdn.example/live-rupay-qr.png',
    })
    const onSubmitEntry = vi.fn()
    render(<RupayUpiView onBackToDashboard={() => { }} onSubmitEntry={onSubmitEntry} onShowToast={() => { }} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Rupay UPI Load Request' })).toBeTruthy()
    expect(document.querySelector('input[name="name"]')).toBeNull()
    expect(document.querySelector('input[name="mobile"]')).toBeNull()
    expect(screen.queryByText(/QR Vendor/i)).toBeNull()

    expect(screen.queryByText('Scan and Pay')).toBeNull()
    expect(screen.queryByText(/nyrotech\.wallet@okaxis/i)).toBeNull()
    expect(screen.queryByRole('img', { name: /Karan Gehlot/i })).toBeNull()

    const submitBtn = screen.getByRole('button', { name: 'Submit Request' })
    await waitFor(() => expect(submitBtn.disabled).toBe(false))

    fireEvent.change(document.querySelector('input[name="amount"]'), { target: { value: '500' } })
    fireEvent.change(document.querySelector('input[name="utr"]'), { target: { value: 'Testing....' } })
    fireEvent.click(submitBtn)

    expect(screen.getByRole('alert').textContent).toMatch(/valid UTR reference/i)
    expect(onSubmitEntry).not.toHaveBeenCalled()
  })

  it('FE-020: ServiceWorkspaceView validates 12-digit Aadhaar format on AEPS', () => {
    const onSubmitEntry = vi.fn()
    render(
      <MemoryRouter initialEntries={['/user/services/aeps']}>
        <Routes>
          <Route
            path="/user/services/:serviceSlug"
            element={<ServiceWorkspaceView onSubmitEntry={onSubmitEntry} onShowToast={() => { }} />}
          />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByPlaceholderText('12-digit Aadhaar'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Process AEPS' }))
    expect(screen.getByText('Beneficiary Aadhaar Number must be a 12-digit number.')).toBeTruthy()
    expect(onSubmitEntry).not.toHaveBeenCalled()
  })
})
