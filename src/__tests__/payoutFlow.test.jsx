import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PayoutManagementView from '../features/payout/PayoutManagementView'
import { payoutService } from '../services/payout/payoutService'

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn()
  }
})

vi.mock('../services/payout/payoutService', () => ({
  payoutService: {
    lookupCustomer: vi.fn(),
    verifyCustomerKyc: vi.fn(),
    listBanks: vi.fn(),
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
  it('supports lookup -> KYC -> beneficiary list -> Add Bank -> Verify Bank error retention -> Pay success', async () => {
    const onSubmitEntry = vi.fn().mockResolvedValue(undefined)
    const onShowToast = vi.fn()

    payoutService.lookupCustomer.mockResolvedValue({
      mobile: '7738647711',
      customer: null,
      beneficiaries: [],
    })
    payoutService.verifyCustomerKyc.mockResolvedValue({
      mobile: '7738647711',
      customer: {
        id: 'CUST-1',
        mobile: '7738647711',
        fullName: 'Shubham diwakar',
        dob: '2000-06-05',
        city: 'Vadodara',
        aadhaar: '123456789781',
      },
      beneficiaries: [],
    })
    payoutService.listBanks.mockResolvedValue([
      { id: 1, name: 'STATE BANK OF INDIA', defaultIfsc: 'SBIN0004343' },
    ])
    payoutService.listBeneficiaries.mockResolvedValue([])
    payoutService.addBeneficiary.mockResolvedValue([
      {
        id: 10,
        name: 'Mr. Viral Jain',
        bank: 'STATE BANK OF INDIA',
        accountNumber: '39794599135',
        ifsc: 'SBIN0004343',
        verified: false,
      },
    ])
    payoutService.verifyBeneficiary
      .mockRejectedValueOnce(new Error('Verification provider timeout'))
      .mockResolvedValueOnce({
        txnid: 'NYR10CUST1',
        message: 'Bank account verified successfully.',
        beneficiaries: [
          {
            id: 10,
            name: 'Mr. Viral Jain',
            bank: 'STATE BANK OF INDIA',
            accountNumber: '39794599135',
            ifsc: 'SBIN0004343',
            verified: true,
          },
        ],
      })
    payoutService.initiatePayout
      .mockRejectedValueOnce(new Error('Insufficient wallet balance'))
      .mockResolvedValueOnce({
        txnid: 'NYR10PAY1',
        statuscode: 'TXN',
        message: 'Payout initiated successfully.',
      })

    renderPayout({ onSubmitEntry, onShowToast })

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
    fireEvent.change(screen.getByPlaceholderText('Enter 12-digit Aadhaar'), {
      target: { value: '123456789781' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Verify Customer' }))

    expect(
      await screen.findByText('Payouts Beneficiary List', {}, { timeout: 2000 }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /\+\s*Add Bank/i }))
    expect(screen.getByText('Add Bank Account')).toBeTruthy()

    const bankSelect = await screen.findByLabelText('Select Bank')
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'STATE BANK OF INDIA' })).toBeTruthy()
    })
    fireEvent.change(bankSelect, { target: { value: 'STATE BANK OF INDIA' } })

    const ifscInput = screen.getByLabelText('IFSC Code')
    expect(ifscInput.value).toBe('SBIN0004343')

    fireEvent.change(screen.getByLabelText('Bank Account Number'), {
      target: { value: '39794599135' },
    })
    fireEvent.change(screen.getByLabelText('Account Holder Name'), {
      target: { value: 'Mr. Viral Jain' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add Bank' }))

    expect(await screen.findByText('Mr. Viral Jain')).toBeTruthy()

    // Click Verify -> first attempt fails -> modal stays open with inline error
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }))
    expect(await screen.findByText('Verify Bank Account')).toBeTruthy()
    const verifyDialog = screen.getByRole('dialog')
    fireEvent.click(within(verifyDialog).getByRole('button', { name: 'Verify Account' }))

    expect(await screen.findByText('Verification provider timeout')).toBeTruthy()
    expect(verifyDialog).toBeTruthy()

    // Retry Verify -> succeeds, opens verification result modal with TXN ID, then close it
    fireEvent.click(within(verifyDialog).getByRole('button', { name: 'Verify Account' }))
    expect(await screen.findByText('Bank Account Verified')).toBeTruthy()
    expect(screen.getByText('NYR10CUST1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(await screen.findByRole('button', { name: 'Pay' })).toBeTruthy()

    // Click Pay -> enter amount -> first attempt fails -> modal stays open with inline error
    fireEvent.click(screen.getByRole('button', { name: 'Pay' }))
    expect(await screen.findByText('Transfer Payout')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Amount (INR)'), {
      target: { value: '1000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Process Payout' }))
    expect(await screen.findByText('Insufficient wallet balance')).toBeTruthy()
    expect(onSubmitEntry).not.toHaveBeenCalled()

    // Retry Pay -> succeeds, opens Transaction Result Modal with TXN ID, and calls onSubmitEntry
    fireEvent.click(screen.getByRole('button', { name: 'Process Payout' }))
    expect(await screen.findByText('Transaction Initiated')).toBeTruthy()
    expect(screen.getByText('NYR10PAY1')).toBeTruthy()
    await waitFor(() => {
      expect(onSubmitEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: '1000.00',
          product: 'Payout · IMPS · STATE BANK OF INDIA',
        }),
      )
    })
  })

  it('does not show a payout error if secondary onSubmitEntry fails after provider success', async () => {
    const onSubmitEntry = vi.fn().mockRejectedValue(new Error('Local backend offline'))
    payoutService.lookupCustomer.mockResolvedValue({
      mobile: '7738647711',
      customer: {
        id: 'CUST-1',
        mobile: '7738647711',
        fullName: 'Shubham diwakar',
        dob: '2000-06-05',
        city: 'Vadodara',
        aadhaar: '123456789781',
        remainingLimit: 50000,
      },
      beneficiaries: [
        {
          id: 10,
          name: 'Mr. Viral Jain',
          bank: 'STATE BANK OF INDIA',
          accountNumber: '39794599135',
          ifsc: 'SBIN0004343',
          verified: true,
        },
      ],
    })
    payoutService.listBeneficiaries.mockResolvedValue([
      {
        id: 10,
        name: 'Mr. Viral Jain',
        bank: 'STATE BANK OF INDIA',
        accountNumber: '39794599135',
        ifsc: 'SBIN0004343',
        verified: true,
      },
    ])
    payoutService.initiatePayout.mockResolvedValue({
      txnid: 'T1321700000',
      apiTxnId: 'API-777',
      utr: 'UTR999',
      statuscode: 'TXP',
      outcome: 'initiated',
      message: 'Transaction initiated',
    })

    renderPayout({ onSubmitEntry })

    fireEvent.change(screen.getByPlaceholderText('Enter 10-digit number'), {
      target: { value: '7738647711' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Customer' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Pay' }))
    fireEvent.change(screen.getByLabelText('Amount (INR)'), {
      target: { value: '1000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Process Payout' }))

    expect(await screen.findByText('Transaction Initiated')).toBeTruthy()
    expect(screen.getByText('API-777')).toBeTruthy()
    expect(screen.getByText('UTR999')).toBeTruthy()
    expect(screen.queryByText('Local backend offline')).toBeNull()
  })

  it('keeps Add Bank modal open and displays inline error on submit failure', async () => {
    payoutService.lookupCustomer.mockResolvedValue({
      mobile: '7738647711',
      customer: {
        id: 'CUST-1',
        mobile: '7738647711',
        fullName: 'Shubham diwakar',
        dob: '2000-06-05',
        city: 'Vadodara',
        aadhaar: '123456789781',
      },
      beneficiaries: [],
    })
    payoutService.listBanks.mockResolvedValue([
      { id: 1, name: 'STATE BANK OF INDIA', defaultIfsc: 'SBIN0004343' },
    ])
    payoutService.addBeneficiary.mockRejectedValue(new Error('Duplicate bank account'))

    renderPayout()

    fireEvent.change(screen.getByPlaceholderText('Enter 10-digit number'), {
      target: { value: '7738647711' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Customer' }))

    expect(await screen.findByText('Payouts Beneficiary List')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /\+\s*Add Bank/i }))

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'STATE BANK OF INDIA' })).toBeTruthy()
    })
    fireEvent.change(screen.getByLabelText('Select Bank'), {
      target: { value: 'STATE BANK OF INDIA' },
    })
    fireEvent.change(screen.getByLabelText('Bank Account Number'), {
      target: { value: '39794599135' },
    })
    fireEvent.change(screen.getByLabelText('Account Holder Name'), {
      target: { value: 'Mr. Viral Jain' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Add Bank' }))

    expect(await screen.findByText('Duplicate bank account')).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})
