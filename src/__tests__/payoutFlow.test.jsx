import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PayoutManagementView from '../features/payout/PayoutManagementView'
import { payoutService } from '../services/payout/payoutService'

vi.mock('../services/payout/payoutService', () => ({
  payoutService: {
    lookupCustomer: vi.fn(),
    verifyCustomerKyc: vi.fn(),
    listBeneficiaries: vi.fn(),
    addBeneficiary: vi.fn(),
    verifyBeneficiary: vi.fn(),
    initiatePayout: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function renderPayout(props = {}) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <PayoutManagementView
        onBackToDashboard={vi.fn()}
        onSubmitEntry={vi.fn()}
        onShowToast={vi.fn()}
        {...props}
      />
    </QueryClientProvider>,
  )
}

describe('PayoutManagementView multi-step workflow', () => {
  it('supports lookup -> KYC confirmation popup -> beneficiary list -> Add Bank -> auto Verify Bank popup', async () => {
    payoutService.lookupCustomer.mockResolvedValue({
      mobile: '7738647711',
      customer: null,
      beneficiaries: [],
    })
    payoutService.verifyCustomerKyc.mockResolvedValue({
      customer: {
        mobile: '7738647711',
        name: 'Shubham diwakar',
        dob: '2000-06-05',
        city: 'Vadodara',
        aadhaar: '123456789781',
      },
      beneficiaries: [],
    })
    payoutService.listBeneficiaries.mockResolvedValue([])
    payoutService.addBeneficiary.mockResolvedValue({
      id: 10,
      name: 'Mr. Viral Jain',
      bank: 'STATE BANK OF INDIA',
      accountNumber: '39794599135',
      ifsc: 'SBIN0004343',
      transferType: 'NEFT',
      verified: false,
    })

    renderPayout()

    const mobileInput = screen.getByPlaceholderText('Enter 10-digit number')
    fireEvent.change(mobileInput, { target: { value: '7738647711' } })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Customer' }))

    expect(await screen.findByText('Customer Verification')).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Enter customer name'), {
      target: { value: 'Shubham diwakar' },
    })
    fireEvent.change(screen.getByLabelText('Date of Birth'), {
      target: { value: '2000-06-05' },
    })
    fireEvent.change(screen.getByPlaceholderText('Enter city'), {
      target: { value: 'Vadodara' },
    })
    fireEvent.change(screen.getByPlaceholderText('Enter 12-digit Aadhaar number'), {
      target: { value: '123456789781' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Verify Customer' }))

    expect(await screen.findByText('Verify Customer KYC')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByText('Payouts Beneficiary List', {}, { timeout: 2000 })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /\+\s*Add Bank/i }))
    expect(screen.getByText('Add Bank Account')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Bank Name'), {
      target: { value: 'STATE BANK OF INDIA' },
    })
    fireEvent.change(screen.getByLabelText('IFSC Code'), {
      target: { value: 'SBIN0004343' },
    })
    fireEvent.change(screen.getByLabelText('Account Number'), {
      target: { value: '39794599135' },
    })
    fireEvent.change(screen.getByLabelText('Account Holder Name'), {
      target: { value: 'Mr. Viral Jain' },
    })
    fireEvent.change(screen.getByLabelText('Transfer Type'), {
      target: { value: 'NEFT' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add Account' }))

    await waitFor(() => {
      expect(screen.getByText('Verify Bank Account')).toBeTruthy()
      expect(screen.getByText('Are you sure you want to verify this account?')).toBeTruthy()
    })
  })
})
