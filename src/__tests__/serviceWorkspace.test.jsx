import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ServiceWorkspaceView from '../features/services/ServiceWorkspaceView'
import BbpsBillPaymentPage from '../features/services/BbpsBillPaymentPage'
import ServicesSection from '../features/dashboard/ServicesSection'
import Sidebar from '../components/layout/Sidebar'
import { userNavigationConfig } from '../config/roleNavigation'
import { services as dashboardServices } from '../data/dashboardData'
import { bbpsService } from '../services/services/bbpsService'
import { portalMasterService } from '../services/admin/portalMasterService'

vi.mock('../services/services/bbpsService', () => ({
  bbpsService: {
    getCreditCardBillers: vi.fn(),
    fetchCreditCardBill: vi.fn(),
    payCreditCardBill: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  window.localStorage.clear()
})

describe('ServiceWorkspaceView', () => {
  it('omits T360, UPI Request, and DMT from user panel Services navigation and dashboard grid', () => {
    const servicesMenu = userNavigationConfig.find((item) => item.id === 'sub-services')
    const menuLabels = (servicesMenu?.items || []).map((i) => i.label)
    expect(menuLabels).not.toContain('T360')
    expect(menuLabels).not.toContain('UPI Request')
    expect(menuLabels).not.toContain('DMT')
    expect(menuLabels).toContain('BBPS')

    const cardNames = dashboardServices.map((s) => s.name)
    expect(cardNames).not.toContain('T360')
    expect(cardNames).not.toContain('UPI Request')
    expect(cardNames).not.toContain('DMT')
    expect(cardNames).toContain('BBPS')
  })

  it('renders routed CMS workspace, validates required fields, and submits transaction', async () => {
    const onSubmitEntry = vi.fn().mockResolvedValue(undefined)
    const onShowToast = vi.fn()

    render(
      <MemoryRouter initialEntries={['/user/services/cms']}>
        <Routes>
          <Route
            path="/user/services/:serviceSlug"
            element={
              <ServiceWorkspaceView
                onSubmitEntry={onSubmitEntry}
                onShowToast={onShowToast}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Cash Management Services (CMS)')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Process CMS' }))
    expect(screen.getByText('Please enter Agent / Loan Account ID.')).toBeTruthy()

    fireEvent.change(screen.getByPlaceholderText('Enter loan / agent ID'), {
      target: { value: 'LN-99887766' },
    })
    fireEvent.click(screen.getByRole('button', { name: '₹50,000' }))
    fireEvent.click(screen.getByRole('button', { name: 'Process CMS' }))

    await waitFor(() => {
      expect(onSubmitEntry).toHaveBeenCalledWith({
        amount: '50000.00',
        product: 'Bank CMS Cash Collection',
      })
    })
  }, 15000)

  it('renders BBPS Services with backend Credit Card billers, Fetch Bill, PAN entry, and Pay submission', async () => {
    bbpsService.getCreditCardBillers.mockResolvedValue([
      { id: 'AUBL', opcode: 'AUBL', name: 'AU Bank Credit Card' },
      { id: 'UTIB', opcode: 'UTIB', name: 'Axis Bank Credit Card' },
    ])
    let resolveFetchBill
    bbpsService.fetchCreditCardBill.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetchBill = resolve
        }),
    )
    bbpsService.payCreditCardBill.mockResolvedValue({
      success: true,
      txnId: 'BBPS-1001',
    })

    const onSubmitEntry = vi.fn().mockResolvedValue(undefined)
    const onShowToast = vi.fn()

    render(
      <MemoryRouter initialEntries={['/user/services/bbps']}>
        <Routes>
          <Route
            path="/user/services/bbps/:billerId"
            element={
              <BbpsBillPaymentPage
                onSubmitEntry={onSubmitEntry}
                onShowToast={onShowToast}
              />
            }
          />
          <Route
            path="/user/services/:serviceSlug"
            element={
              <ServiceWorkspaceView
                onSubmitEntry={onSubmitEntry}
                onShowToast={onShowToast}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('BBPS Services')).toBeTruthy()
    expect(screen.queryByText('Transaction Details')).toBeNull()

    const axisBtn = await screen.findByRole('button', { name: /Axis Bank Credit Card/i })
    fireEvent.click(axisBtn)

    expect(await screen.findByRole('heading', { name: 'Axis Bank Credit Card' })).toBeTruthy()
    expect(screen.queryByText(/BBPS Bill Fetch & Instant Settlement/i)).toBeNull()

    fireEvent.change(screen.getByPlaceholderText('10-digit mobile number'), {
      target: { value: '7412932564' },
    })
    fireEvent.change(screen.getByPlaceholderText('e.g. 4821'), {
      target: { value: '2002' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Bill' }))

    expect(await screen.findByLabelText('Loading live bill details')).toBeTruthy()

    resolveFetchBill({
      cardName: 'Axis Bank Credit Card',
      opcode: 'UTIB',
      customerName: 'Karan Gehlot',
      mobile: '7412932564',
      last4: '2002',
      billDate: '2026-12-01',
      dueDate: '2026-12-20',
      fetchReference: 'BILL-REF-99',
      totalAmount: 1311.32,
    })

    const verifiedHeading = await screen.findByText('Live Bill Details Verified')
    expect(verifiedHeading).toBeTruthy()
    expect(verifiedHeading.closest('form')?.className).toContain('animate-slide-in-left')
    expect(screen.getByText(/₹ 1,311\.32/)).toBeTruthy()

    const capNote = screen.getByText(/Per-transaction cap:/i)
    expect(capNote.className).toContain('text-rose-600')
    expect(capNote.className).toContain('font-medium')

    const mobileInput = screen.getByPlaceholderText('10-digit mobile number')
    const last4Input = screen.getByPlaceholderText('e.g. 4821')
    expect(mobileInput.disabled).toBe(true)
    expect(mobileInput.readOnly).toBe(true)
    expect(last4Input.disabled).toBe(true)
    expect(last4Input.readOnly).toBe(true)
    expect(screen.getByRole('button', { name: 'Fetch Bill' }).disabled).toBe(true)

    const payButton = screen.getByRole('button', { name: /Pay ₹1,311\.32/i })
    expect(payButton.disabled).toBe(true)

    fireEvent.change(screen.getByPlaceholderText('ABCDE1234F'), {
      target: { value: 'ABCDE1234F' },
    })
    expect(payButton.disabled).toBe(false)

    fireEvent.click(payButton)

    await waitFor(() => {
      expect(bbpsService.payCreditCardBill).toHaveBeenCalledWith(
        expect.objectContaining({
          billerId: 'UTIB',
          opcode: 'UTIB',
          pan: 'ABCDE1234F',
          amount: '1311.32',
          fetchReference: 'BILL-REF-99',
        }),
      )
      expect(onSubmitEntry).toHaveBeenCalledWith({
        amount: '1311.32',
        product: 'BBPS · Axis Bank Credit Card',
      })
    })
    expect(await screen.findByText(/Transaction SUCCESS/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => {
      expect(screen.getByText('BBPS Services')).toBeTruthy()
    })
  })

  it('hides and blocks disabled Admin Service Manager services across User Sidebar, Dashboard, and Workspace', async () => {
    await portalMasterService.toggleService(34, false)
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/user/services/bbps']}>
          <Sidebar portalMode="user" sidebarOpen />
          <ServicesSection onOpenModal={vi.fn()} onShowToast={vi.fn()} />
          <Routes>
            <Route
              path="/user/services/:serviceSlug"
              element={<ServiceWorkspaceView onSubmitEntry={vi.fn()} onShowToast={vi.fn()} />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.queryByRole('button', { name: 'BBPS' })).toBeNull()
    expect(screen.queryByText('Credit card bill fetch and instant BBPS bill payments')).toBeNull()
    expect(screen.getByText('Service Disabled by Admin')).toBeTruthy()
    expect(screen.getByText('BBPS is currently turned off in Service Manager.')).toBeTruthy()
    expect(screen.getAllByText('Payout').length).toBeGreaterThan(0)

    await portalMasterService.toggleService(34, true)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'BBPS' })).toBeTruthy()
      expect(
        screen.getAllByText('Credit card bill fetch and instant BBPS bill payments').length,
      ).toBeGreaterThan(0)
      expect(screen.getByText('BBPS Services')).toBeTruthy()
    })
  })
})
