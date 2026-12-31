import { afterEach, describe, expect, it, vi } from 'vitest'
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
import { adminPortalService } from '../services/admin/adminPortalService'
import KycUploadTab from '../features/users/components/profile-tabs/KycUploadTab'
import { adminNavigationConfig } from '../config/roleNavigation'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Admin Master & Fund Modules', () => {
  it('renders AdminDashboardPage with backend wallets and collapsible Business Stats', async () => {
    vi.spyOn(adminPortalService, 'getDashboardStats').mockResolvedValue({
      wallets: {
        mainBalance: 150000,
        downlineMainBalance: 25000,
        mainPercent: 60,
        settlementBalance: 0,
        downlineSettlementBalance: 0,
        settlementPercent: 20,
      },
      businessStats: [
        {
          id: 'rupayupi',
          label: 'RUPAYUPI',
          numericAmount: 50000,
          amount: '₹50,000.00',
          transactions: 12,
          variant: 'orange',
          icon: 'creditCard',
        },
        {
          id: 'settlementtransfer',
          label: 'SETTLEMENTTRANSFER',
          numericAmount: 25000,
          amount: '₹25,000.00',
          transactions: 4,
          variant: 'navy',
          icon: 'shieldCheck',
        },
      ],
    })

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
    expect(await screen.findByText('RUPAYUPI')).toBeTruthy()
    expect(screen.getByText('SETTLEMENTTRANSFER')).toBeTruthy()

    const toggleStatsBtn = screen.getByRole('button', { name: 'Toggle Business Stats' })
    expect(toggleStatsBtn.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(toggleStatsBtn)
    expect(toggleStatsBtn.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('SETTLEMENTTRANSFER')).toBeNull()
  })

  it('renders AdminServiceManagerPage from backend, supports search and interactive toggle', async () => {
    vi.spyOn(adminPortalService, 'getServices').mockResolvedValue([
      { id: 1, name: 'Payout', category: 'Disbursement', enabled: true },
      { id: 2, name: 'BBPS', category: 'Utility', enabled: true },
    ])
    const toggleSpy = vi.spyOn(adminPortalService, 'toggleService').mockResolvedValue({ success: true })

    render(<AdminServiceManagerPage />)

    expect(await screen.findByText('1-2 of 2')).toBeTruthy()
    const payoutSwitch = screen.getByRole('switch', { name: 'Toggle Payout' })
    expect(payoutSwitch.getAttribute('aria-checked')).toBe('true')

    fireEvent.click(payoutSwitch)
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith(1, false)
      expect(payoutSwitch.getAttribute('aria-checked')).toBe('false')
    })

    const searchInput = screen.getByPlaceholderText('Search service name...')
    fireEvent.change(searchInput, { target: { value: 'BBPS' } })

    expect(screen.getByText('BBPS')).toBeTruthy()
    expect(screen.queryByText('Payout')).toBeNull()
  })

  it('displays DigiPhonePay portal service code, label, type, and value and supports Sync Portal', async () => {
    const getSpy = vi
      .spyOn(adminPortalService, 'getServices')
      .mockResolvedValueOnce([
        {
          id: 1,
          name: 'Domestic Remittance',
          type: 'service',
          label: 'domestic-remittance',
          code: 'domesticrem',
          value: '0',
          category: 'Disbursement',
          enabled: false,
          updatedAt: '2026-12-15T09:19:52.000000Z',
        },
        {
          id: 23,
          name: 'qr_image',
          type: 'qr',
          label: 'QR Image',
          code: 'qr_image',
          value: 'QRRuPayUPI_1796619351_6b163c57dbf39.jpeg',
          category: 'QR Config',
          enabled: true,
          updatedAt: '2026-12-07T04:55:51.000000Z',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 1,
          name: 'Domestic Remittance',
          type: 'service',
          label: 'domestic-remittance',
          code: 'domesticrem',
          value: '1',
          category: 'Disbursement',
          enabled: true,
          updatedAt: '2026-12-15T10:00:00.000000Z',
        },
      ])

    render(<AdminServiceManagerPage />)

    expect(await screen.findByText('Domestic Remittance')).toBeTruthy()
    expect(screen.getByText('domesticrem')).toBeTruthy()
    expect(screen.getByText('domestic-remittance')).toBeTruthy()
    expect(screen.getByText(/QRRuPayUPI_1796619351_6b163c57dbf39\.jpeg/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Sync Portal' }))
    await waitFor(() => {
      expect(getSpy).toHaveBeenLastCalledWith({ sync: true })
    })
  })

  it('renders AdminSliderMasterPage with Rupay UPI QR upload dropzone', () => {
    render(<AdminSliderMasterPage />)

    expect(screen.getByText('Rupay UPI QR')).toBeTruthy()
    expect(screen.getByText('Click to select slider images')).toBeTruthy()
    expect(screen.getByText(/PNG, JPG, WEBP supported/i)).toBeTruthy()
  })

  it('applies batch T+1 settlement amounts to selected retailers via backend in AdminSettlementT1Page', async () => {
    vi.spyOn(adminPortalService, 'getSettlementT1').mockResolvedValue([
      {
        id: 1452,
        name: 'Test Retailer',
        mobile: '9876543210',
        t1Amount: 19658.03,
        settledAmount: 0,
        pendingAmount: 19658.03,
        lastRemark: '',
      },
    ])
    const applySpy = vi.spyOn(adminPortalService, 'applySettlementT1').mockResolvedValue({ success: true })

    render(<AdminSettlementT1Page />)

    const checkbox = await screen.findByLabelText('Select Test Retailer')
    fireEvent.click(checkbox)

    const amountInput = screen.getByPlaceholderText('Settlement Amount (Optional)')
    fireEvent.change(amountInput, { target: { value: '1000' } })

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() => {
      expect(applySpy).toHaveBeenCalled()
      expect(screen.getByText('₹1000.00')).toBeTruthy()
      expect(screen.getByText('₹18658.03')).toBeTruthy()
    })
  })

  it('supports adding records and toggling status via backend in AdminMasterRegistryPage', async () => {
    vi.spyOn(adminPortalService, 'getMasterRegistry').mockResolvedValue([
      { id: 1, col1: 'Nyro Payout Rail v2', col2: 'https://api.nyropay.in/v2/payout', col3: 'LIVE', active: true },
    ])
    const toggleSpy = vi
      .spyOn(adminPortalService, 'toggleMasterRegistryItem')
      .mockResolvedValue({ success: true })

    render(<AdminMasterRegistryPage kind="api-manager" />)

    expect(screen.getByText('API Manager')).toBeTruthy()
    expect(await screen.findByText('Nyro Payout Rail v2')).toBeTruthy()

    const apiSwitch = screen.getByRole('switch', { name: 'Toggle Nyro Payout Rail v2' })
    expect(apiSwitch.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(apiSwitch)
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('api-manager', 1, false)
      expect(apiSwitch.getAttribute('aria-checked')).toBe('false')
    })
  })

  it('supports adding schemes and configuring products via backend in AdminSchemeManagerPage', async () => {
    vi.spyOn(adminPortalService, 'getSchemes').mockResolvedValue({
      schemes: [{ id: 1, name: 'Default Scheme', active: true }],
      products: ['Silver 1 (Nixa Silver 1)', 'RUPAYUPI'],
    })
    vi.spyOn(adminPortalService, 'createScheme').mockResolvedValue({
      id: 27,
      name: 'Festival Offer',
      active: true,
    })

    render(<AdminSchemeManagerPage />)

    expect(await screen.findByText('Default Scheme (1)')).toBeTruthy()
    expect(screen.getByText('1-1 of 1')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Add Scheme/i }))
    fireEvent.change(screen.getByPlaceholderText('Scheme Name'), {
      target: { value: 'Festival Offer' },
    })
    const dialogButtons = screen.getAllByRole('button', { name: 'Add Scheme' })
    fireEvent.click(dialogButtons[dialogButtons.length - 1])

    expect(await screen.findByText('Festival Offer (27)')).toBeTruthy()

    fireEvent.click(
      screen.getByRole('button', { name: 'Configure products for Default Scheme' }),
    )
    expect(screen.getByText('Products')).toBeTruthy()
    expect(screen.getByText('Silver 1 (Nixa Silver 1)')).toBeTruthy()
    expect(screen.getByText('RUPAYUPI')).toBeTruthy()
  })

  it('supports Rupay UPI approval/rejection and wallet transfer submission in AdminFundConsolePage', async () => {
    vi.spyOn(adminPortalService, 'getFundLedger').mockResolvedValue({ items: [], total: 0 })
    vi.spyOn(adminPortalService, 'getRupayPending').mockResolvedValue({
      items: [
        {
          id: '89280',
          date: '14/12/26',
          time: '12:04',
          userName: 'Test Merchant (1440)',
          userMobile: '9876543210',
          userRole: 'Retailer',
          payeeName: 'Merchant Point',
          product: 'RupayUpi',
          txnId: 'RUPAYUPISLUVX9LZXA',
          utr: '670262472930',
          amount: 70914,
          charge: 460.94,
          status: 'Pending',
        },
      ],
      total: 1,
    })
    const decideSpy = vi.spyOn(adminPortalService, 'decideRupayRequest').mockResolvedValue({ status: 'Approved' })
    const transferSpy = vi.spyOn(adminPortalService, 'submitTransferReturn').mockResolvedValue({
      id: 'TR-9910',
      status: 'Success',
    })

    const { unmount } = render(<AdminFundConsolePage mode="rupay-upi-pending" />)

    expect(screen.getByText('Rupay Upi Pending Request')).toBeTruthy()
    expect(await screen.findByText(/RUPAYUPISLUVX9LZXA/i)).toBeTruthy()
    expect(screen.getByText(/670262472930/i)).toBeTruthy()

    const approveButtons = screen.getAllByRole('button', { name: /Approve/i })
    fireEvent.click(approveButtons[0])
    await waitFor(() => {
      expect(decideSpy).toHaveBeenCalledWith({ id: '89280', decision: 'Approved' })
      expect(screen.getByText('Approved')).toBeTruthy()
    })

    unmount()
    render(<AdminFundConsolePage mode="transfer-return" />)

    fireEvent.change(screen.getByPlaceholderText('Enter member name or ID'), {
      target: { value: 'New Partner (1501)' },
    })
    fireEvent.change(screen.getByPlaceholderText('5000'), {
      target: { value: '7500' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Adjustment' }))

    await waitFor(() => {
      expect(transferSpy).toHaveBeenCalled()
      expect(screen.getByText('New Partner (1501)')).toBeTruthy()
      expect(screen.getByText('₹7,500.00')).toBeTruthy()
    })
  })

  it('connects User Rupay UPI slip upload -> Admin slip verification API calls', async () => {
    const submitSpy = vi.spyOn(walletService, 'submitRupayLoad').mockResolvedValue({
      success: true,
      status: 'Pending',
    })
    vi.spyOn(adminPortalService, 'getFundLedger').mockResolvedValue({ items: [], total: 0 })
    vi.spyOn(adminPortalService, 'getRupayPending').mockResolvedValue({
      items: [
        {
          id: 'REQ-501',
          date: '14/12/26',
          time: '12:30',
          userName: 'Partner Account',
          userMobile: '9876543210',
          userRole: 'Retailer',
          payeeName: 'Karan Gehlot',
          product: 'RupayUpi',
          txnId: 'RUPAY-REQ-501',
          utr: 'UTR9988776655',
          amount: 2500,
          charge: 0,
          slipFileName: 'gpay-slip.png',
          slipDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
          status: 'Pending',
        },
      ],
      total: 1,
    })
    const qrSpy = vi.spyOn(walletService, 'getRupayQr').mockResolvedValue({
      qr_image: 'https://cdn.example/live-rupay-qr.png',
    })
    const decideSpy = vi.spyOn(adminPortalService, 'decideRupayRequest').mockResolvedValue({ status: 'Approved' })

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
      expect(screen.getByText(/Slip attached and ready for Admin verification/i)).toBeTruthy()
    })
    await waitFor(() => {
      expect(qrSpy).toHaveBeenCalled()
      expect(screen.getByRole('button', { name: 'Submit Request' }).disabled).toBe(false)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }))

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: '2500.00',
          utr: 'UTR9988776655',
          slipFileName: 'gpay-slip.png',
        }),
      )
    })
    unmount()

    render(<AdminFundConsolePage mode="rupay-upi-pending" />)

    expect(await screen.findByText(/UTR9988776655/i)).toBeTruthy()
    const slipButtons = screen.getAllByRole('button', { name: /View slip for/i })
    fireEvent.click(slipButtons[0])

    expect(screen.getByAltText(/Payment slip for UTR9988776655/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Verify & Add to Main Wallet/i }))

    await waitFor(() => {
      expect(decideSpy).toHaveBeenCalledWith({ id: 'REQ-501', decision: 'Approved' })
    })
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
    expect(reportsMenu?.items?.length).toBe(8)
    expect(reportsMenu?.items?.[0]?.path).toBe('/admin/reports?type=all')

    expect(statementMenu?.label).toBe('Account Statement')
    expect(statementMenu?.items?.length).toBe(2)
    expect(statementMenu?.items?.[0]?.path).toBe('/admin/statement?ledger=main')
    expect(statementMenu?.items?.[1]?.path).toBe('/admin/statement?ledger=settlement')
  })
})
