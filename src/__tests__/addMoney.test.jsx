import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AddMoneyView from '../features/services/AddMoneyView'
import { walletService } from '../services/wallet/walletService'

vi.mock('../services/wallet/walletService', () => ({
  walletService: {
    getSettlementPlans: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('AddMoneyView', () => {
  it('fetches dynamic settlement plans and invokes callbacks on Select Plan', async () => {
    walletService.getSettlementPlans.mockResolvedValue({
      categories: [
        { label: 'Debit Card', tPlusOne: '1.70%', instantExtra: '0.10%' },
        { label: 'Credit Card', tPlusOne: '1.88%', instantExtra: '0.17%' },
      ],
      plans: [
        { id: 'silver-1', name: 'Silver 1', subtitle: 'Settlement Plan' },
        { id: 'diamond-3', name: 'Diamond 3', subtitle: 'Settlement Plan' },
        { id: 'silver-2', name: 'Silver 2', subtitle: 'Settlement Plan' },
        { id: 'diamond-4', name: 'Diamond 4', subtitle: 'Settlement Plan' },
        { id: 'silver-5', name: 'Silver 5', subtitle: 'T+1 Settlement' },
        { id: 'silver-4', name: 'Silver 4', subtitle: 'Settlement Plan' },
      ],
    })

    const onSelectPlanModal = vi.fn()
    const onShowToast = vi.fn()
    const onBackToDashboard = vi.fn()

    render(
      <MemoryRouter>
        <AddMoneyView
          onBackToDashboard={onBackToDashboard}
          onSelectPlanModal={onSelectPlanModal}
          onShowToast={onShowToast}
        />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Silver 1')).toBeTruthy()
    expect(screen.getByText('Diamond 3')).toBeTruthy()
    expect(screen.getByText('Silver 2')).toBeTruthy()
    expect(screen.getByText('Diamond 4')).toBeTruthy()
    expect(screen.getByText('Silver 5')).toBeTruthy()
    expect(screen.getByText('Silver 4')).toBeTruthy()

    const selectButtons = screen.getAllByRole('button', { name: 'Select Plan' })
    expect(selectButtons).toHaveLength(6)

    fireEvent.click(selectButtons[1])

    expect(screen.getByRole('button', { name: 'Selected — Diamond 3' })).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Instant Pay' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'T+1 Pay' })).toBeNull()

    const amountInput = screen.getByLabelText('Enter Amount')
    fireEvent.change(amountInput, { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Instant Pay' }))
    expect(screen.getByText('Minimum amount is ₹100.')).toBeTruthy()
  })

  it('renders clean empty state when backend returns no settlement plans', async () => {
    walletService.getSettlementPlans.mockResolvedValue({ categories: [], plans: [] })
    render(
      <MemoryRouter>
        <AddMoneyView onBackToDashboard={vi.fn()} onSelectPlanModal={vi.fn()} onShowToast={vi.fn()} />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText('No Settlement Plans Configured')).toBeTruthy()
    })
  })
})
