import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboardPage from '../features/admin/AdminDashboardPage'
import AdminServiceManagerPage from '../features/admin/master/AdminServiceManagerPage'
import AdminSliderMasterPage from '../features/admin/master/AdminSliderMasterPage'
import AdminSettlementT1Page from '../features/admin/master/AdminSettlementT1Page'
import AdminMasterRegistryPage from '../features/admin/master/AdminMasterRegistryPage'
import AdminFundConsolePage from '../features/admin/fund/AdminFundConsolePage'
import KycUploadTab from '../features/users/components/profile-tabs/KycUploadTab'

afterEach(() => {
  cleanup()
})

describe('Admin Master & Fund Modules', () => {
  it('renders AdminDashboardPage with 4 wallet cards, collapsible Business Stats, and hierarchy matrix', () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AdminDashboardPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Main Wallet')).toBeTruthy()
    expect(screen.getByText('Settlement Wallet')).toBeTruthy()
    expect(screen.getByText('PG Wallet')).toBeTruthy()
    expect(screen.getByText('AEPS Wallet')).toBeTruthy()
    expect(screen.getByText('RUPAYUPI')).toBeTruthy()
    expect(screen.getByText('SETTLEMENTTRANSFER')).toBeTruthy()

    const toggleStatsBtn = screen.getByRole('button', { name: 'Toggle Business Stats' })
    expect(toggleStatsBtn.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(toggleStatsBtn)
    expect(toggleStatsBtn.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('SETTLEMENTTRANSFER')).toBeNull()
  })

  it('renders AdminServiceManagerPage with 29 services, search, and interactive toggle', () => {
    render(<AdminServiceManagerPage />)

    expect(screen.getByText('1-20 of 29')).toBeTruthy()
    const payoutSwitch = screen.getByRole('switch', { name: 'Toggle Payout' })
    expect(payoutSwitch.getAttribute('aria-checked')).toBe('true')

    fireEvent.click(payoutSwitch)
    expect(payoutSwitch.getAttribute('aria-checked')).toBe('false')

    const searchInput = screen.getByPlaceholderText('Search service name...')
    fireEvent.change(searchInput, { target: { value: 'BBPS' } })

    expect(screen.getByText('BBPS')).toBeTruthy()
    expect(screen.queryByText('Payout')).toBeNull()
  })

  it('renders AdminSliderMasterPage with Rupay UPI QR upload dropzone', () => {
    render(<AdminSliderMasterPage />)

    expect(screen.getByText('Rupay UPI QR')).toBeTruthy()
    expect(screen.getByText('Click to select slider images')).toBeTruthy()
    expect(screen.getByText(/PNG, JPG, WEBP supported/i)).toBeTruthy()
  })

  it('applies batch T+1 settlement amounts to selected retailers in AdminSettlementT1Page', () => {
    render(<AdminSettlementT1Page />)

    const checkbox = screen.getByLabelText('Select ANURAG RADADIYA')
    fireEvent.click(checkbox)

    const amountInput = screen.getByPlaceholderText('Settlement Amount (Optional)')
    fireEvent.change(amountInput, { target: { value: '1000' } })

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.getByText('₹1000.00')).toBeTruthy()
    expect(screen.getByText('₹18658.03')).toBeTruthy()
  })

  it('supports adding records and toggling status in AdminMasterRegistryPage', () => {
    render(<AdminMasterRegistryPage kind="scheme-manager" />)

    expect(screen.getByText('Scheme Manager')).toBeTruthy()
    expect(screen.getByText('Silver Partner Plan')).toBeTruthy()

    const schemeSwitch = screen.getByRole('switch', { name: 'Toggle Silver Partner Plan' })
    expect(schemeSwitch.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(schemeSwitch)
    expect(schemeSwitch.getAttribute('aria-checked')).toBe('false')
  })

  it('supports Rupay UPI approval/rejection and wallet transfer submission in AdminFundConsolePage', () => {
    const { unmount } = render(<AdminFundConsolePage mode="rupay-upi-pending" />)

    const approveButtons = screen.getAllByRole('button', { name: /Approve/i })
    fireEvent.click(approveButtons[0])
    expect(screen.getByText('Approved')).toBeTruthy()

    unmount()
    render(<AdminFundConsolePage mode="transfer-return" />)

    fireEvent.change(screen.getByPlaceholderText('e.g. RT VIRAL (1389)'), {
      target: { value: 'New Partner (1501)' },
    })
    fireEvent.change(screen.getByPlaceholderText('5000'), {
      target: { value: '7500' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Adjustment' }))

    expect(screen.getByText('New Partner (1501)')).toBeTruthy()
    expect(screen.getByText('₹7,500.00')).toBeTruthy()
  })

  it('renders KycUploadTab cards cleanly with approved notice when not actionable', () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <QueryClientProvider client={qc}>
        <KycUploadTab
          kycData={{
            case_id: 'KYC-555',
            status: 'approved',
            aadhaar_masked: 'XXXXXX6588',
            aadhaar_name: 'Chauhan Meet',
            aadhaar_verified: true,
            pan_masked: 'XXXXXX688Q',
            pan_name: 'MEET CHAUHAN',
            pan_verified: true,
            account_holder_name: 'CHAUHAN MEET',
            bank_name: 'Bank of Baroda',
            account_masked: '•••• 6235',
            ifsc: 'BARB0UDHNAX',
            bank_verified: true,
            assets: [
              { id: 'consent_video', label: 'Consent Video', status: 'uploaded' },
              { id: 'shop_image', label: 'Shop Image', status: 'uploaded' },
              { id: 'selfie', label: 'Selfie', status: 'uploaded' },
            ],
          }}
        />
      </QueryClientProvider>,
    )

    expect(screen.getByText('Identity Verifications')).toBeTruthy()
    expect(screen.getByText('Bank Account Details')).toBeTruthy()
    expect(screen.getByText('Uploaded Compliance Documents')).toBeTruthy()
    expect(screen.getByText('Merchant Agreement History')).toBeTruthy()
    expect(screen.getByText('Admin Review Decision')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Open securely/i })).toHaveLength(3)
    expect(
      screen.getByText(/This application is currently Approved\./i),
    ).toBeTruthy()
  })
})
