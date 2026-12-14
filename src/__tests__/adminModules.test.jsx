import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboardPage from '../features/admin/AdminDashboardPage'
import AdminServiceManagerPage from '../features/admin/master/AdminServiceManagerPage'
import AdminSliderMasterPage from '../features/admin/master/AdminSliderMasterPage'
import AdminSettlementT1Page from '../features/admin/master/AdminSettlementT1Page'
import AdminMasterRegistryPage from '../features/admin/master/AdminMasterRegistryPage'
import AdminSchemeManagerPage from '../features/admin/master/AdminSchemeManagerPage'
import AdminFundConsolePage from '../features/admin/fund/AdminFundConsolePage'
import RupayUpiView from '../features/wallet/RupayUpiView'
import { walletService } from '../services/wallet/walletService'
import { resetRupayLoadStore } from '../features/wallet/rupayLoadStore'
import KycUploadTab from '../features/users/components/profile-tabs/KycUploadTab'
import { adminNavigationConfig } from '../config/roleNavigation'

afterEach(() => {
  cleanup()
  resetRupayLoadStore()
})

describe('Admin Master & Fund Modules', () => {
  it('renders AdminDashboardPage with 4 wallet cards and collapsible Business Stats', () => {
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
    expect(screen.queryByText('Relative Volume Distribution Matrix')).toBeNull()
    expect(screen.queryByRole('tab', { name: 'All Rails (8)' })).toBeNull()
    expect(screen.queryByText(/Review Pending KYC/i)).toBeNull()
    expect(screen.queryByText(/Manage Users/i)).toBeNull()
    expect(screen.queryByText('8-Tier Role Hierarchy Matrix')).toBeNull()
    expect(screen.queryByText(/Selected view:/i)).toBeNull()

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
    render(<AdminMasterRegistryPage kind="api-manager" />)

    expect(screen.getByText('API Manager')).toBeTruthy()
    expect(screen.getByText('Nyro Payout Rail v2')).toBeTruthy()

    const apiSwitch = screen.getByRole('switch', { name: 'Toggle Nyro Payout Rail v2' })
    expect(apiSwitch.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(apiSwitch)
    expect(apiSwitch.getAttribute('aria-checked')).toBe('false')
  })

  it('supports adding schemes and configuring products in AdminSchemeManagerPage', () => {
    render(<AdminSchemeManagerPage />)

    expect(screen.getByText('Default Scheme (1)')).toBeTruthy()
    expect(screen.getByText('1-8 of 8')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Add Scheme/i }))
    fireEvent.change(screen.getByPlaceholderText('Scheme Name'), {
      target: { value: 'Festival Offer' },
    })
    const dialogButtons = screen.getAllByRole('button', { name: 'Add Scheme' })
    fireEvent.click(dialogButtons[dialogButtons.length - 1])

    expect(screen.getByText('Festival Offer (27)')).toBeTruthy()

    fireEvent.click(
      screen.getByRole('button', { name: 'Configure products for Default Scheme' }),
    )
    expect(screen.getByText('Products')).toBeTruthy()
    expect(screen.getByText('Silver 1 (Nixa Silver 1)')).toBeTruthy()
    expect(screen.getByText('RUPAYUPI')).toBeTruthy()
  })

  it('supports Rupay UPI approval/rejection and wallet transfer submission in AdminFundConsolePage', () => {
    const { unmount } = render(<AdminFundConsolePage mode="rupay-upi-pending" />)

    expect(screen.getByText('Rupay Upi Pending Request')).toBeTruthy()
    expect(screen.getByText(/RUPAYUPISLUVX9LZXA/i)).toBeTruthy()
    expect(screen.getByText(/670262472930/i)).toBeTruthy()
    expect(screen.getByText(/Charge: 460\.94/i)).toBeTruthy()

    const approveButtons = screen.getAllByRole('button', { name: /Approve/i })
    fireEvent.click(approveButtons[0])
    expect(screen.getByText('Approved')).toBeTruthy()
    expect(screen.getByText(/₹ 70,914/i)).toBeTruthy()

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

  it('connects User Rupay UPI slip upload -> Admin slip verification -> User Main Wallet credit', async () => {
    resetRupayLoadStore()

    const { unmount } = render(
      <RupayUpiView onBackToDashboard={() => {}} onShowToast={() => {}} />,
    )

    fireEvent.change(document.querySelector('input[name="amount"]'), {
      target: { value: '2500' },
    })
    fireEvent.change(document.querySelector('input[name="utr"]'), {
      target: { value: 'UTR9988776655' },
    })
    const slipFile = new File(['png-bytes'], 'gpay-slip.png', { type: 'image/png' })
    fireEvent.change(document.getElementById('rupay-slip-file'), {
      target: { files: [slipFile] },
    })

    await waitFor(() => {
      expect(screen.getByText(/Slip screenshot ready for Admin verification/i)).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }))

    await waitFor(() => {
      expect(screen.getAllByDisplayValue('').length).toBeGreaterThanOrEqual(2)
    })
    unmount()

    // Admin views the new pending request + uploaded slip and approves to Main Wallet
    render(<AdminFundConsolePage mode="rupay-upi-pending" />)

    expect(screen.getByText(/UTR9988776655/i)).toBeTruthy()
    const slipButtons = screen.getAllByRole('button', { name: /View slip for/i })
    fireEvent.click(slipButtons[0])

    expect(screen.getByAltText(/Payment slip for UTR9988776655/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Verify & Add to Main Wallet/i }))

    const updatedBalances = await walletService.getBalances()
    const mainCard = updatedBalances.find((card) => card.id === 'main')
    expect(mainCard?.value).toBe('₹10,081.50')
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

  it('exposes Transaction Report and Account Statement menus in adminNavigationConfig', () => {
    const reportsMenu = adminNavigationConfig.find((item) => item.id === 'sub-admin-reports')
    const statementMenu = adminNavigationConfig.find((item) => item.id === 'sub-admin-statement')

    expect(reportsMenu?.label).toBe('Transaction Report')
    expect(reportsMenu?.items?.length).toBe(7)
    expect(reportsMenu?.items?.[0]?.path).toBe('/admin/reports?type=all')

    expect(statementMenu?.label).toBe('Account Statement')
    expect(statementMenu?.items?.length).toBe(2)
    expect(statementMenu?.items?.[0]?.path).toBe('/admin/statement?ledger=main')
    expect(statementMenu?.items?.[1]?.path).toBe('/admin/statement?ledger=settlement')
  })
})
