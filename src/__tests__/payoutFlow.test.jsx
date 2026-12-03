import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PayoutManagementView from '../features/payout/PayoutManagementView'

afterEach(() => {
  cleanup()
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
    </QueryClientProvider>
  )
}

describe('PayoutManagementView multi-step workflow', () => {
  it('supports lookup -> KYC confirmation popup -> beneficiary list -> Add Bank -> auto Verify Bank popup', async () => {
    renderPayout()

    // Step 1: Enter 10-digit mobile and fetch
    const mobileInput = screen.getByPlaceholderText('Enter 10-digit number')
    fireEvent.change(mobileInput, { target: { value: '7738647711' } })
    fireEvent.click(screen.getByRole('button', { name: 'Fetch Customer' }))

    // Step 2: Customer Verification form appears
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

    // KYC confirmation popup opens
    expect(await screen.findByText('Verify Customer KYC')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }))

    // Beneficiary List unlocks after 550ms simulated verification
    expect(await screen.findByText('Payouts Beneficiary List', {}, { timeout: 2000 })).toBeTruthy()

    // Open Add Bank Account modal with the 5 updated fields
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

    // Auto-opens Verify Bank Account popup immediately after adding bank
    await waitFor(() => {
      expect(screen.getByText('Verify Bank Account')).toBeTruthy()
      expect(screen.getByText('Are you sure you want to verify this account?')).toBeTruthy()
    })
  })
})
