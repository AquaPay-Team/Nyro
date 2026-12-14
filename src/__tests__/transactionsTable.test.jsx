import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import TransactionsTable from '../features/transactions/TransactionsTable'
import TransactionReportView from '../features/transactions/TransactionReportView'
import { transactionService } from '../services/transactions/transactionService'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const SAMPLE_TXS = [
  {
    id: '1',
    name: 'Rahul Sharma',
    refNote: 'IMPS Payout',
    timestamp: '27/11/2026 11:42',
    txnId: 'NYR1001',
    utr: 'UTR1001',
    product: 'Payout (IMPS)',
    amount: '+₹1,240.00',
    closingBal: '₹7,581.50',
    type: 'credit',
    status: 'Success',
  },
  {
    id: '2',
    name: 'Chirag Bambhaniya',
    refNote: 'RuPay Load',
    timestamp: '26/11/2026 10:15',
    txnId: 'NYR1002',
    utr: 'UTR1002',
    product: 'RuPay UPI Load',
    amount: '+₹2,500.00',
    closingBal: '₹6,341.50',
    type: 'credit',
    status: 'Pending',
  },
]

describe('TransactionsTable search & filter', () => {
  it('filters transactions by status dropdown and search query', () => {
    render(<TransactionsTable transactions={SAMPLE_TXS} />)

    expect(screen.getByText('Rahul Sharma')).toBeTruthy()
    expect(screen.getByText('Chirag Bambhaniya')).toBeTruthy()

    // Open Filter menu and select Pending
    fireEvent.click(screen.getByRole('button', { name: /Filter/i }))
    fireEvent.click(screen.getByRole('button', { name: /Pending/i }))

    expect(screen.queryByText('Rahul Sharma')).toBeNull()
    expect(screen.getByText('Chirag Bambhaniya')).toBeTruthy()

    // Reset filter to All then search for NYR1001
    fireEvent.click(screen.getByRole('button', { name: /Filter: Pending/i }))
    fireEvent.click(screen.getByRole('button', { name: /All/i }))

    const searchInput = screen.getByPlaceholderText('Search transactions...')
    fireEvent.change(searchInput, { target: { value: 'NYR1001' } })

    expect(screen.getByText('Rahul Sharma')).toBeTruthy()
    expect(screen.queryByText('Chirag Bambhaniya')).toBeNull()
  })

  it('renders empty All Transaction Report without infinite loop or stuck spinner', async () => {
    vi.spyOn(transactionService, 'listReports').mockResolvedValue({ items: [], total: 0 })

    render(
      <TransactionReportView
        reportConfig={{ id: 'rep-all', reportType: 'all', title: 'All Transaction Report' }}
        transactions={[]}
        onBackToDashboard={() => {}}
        onShowToast={() => {}}
      />,
    )

    expect(await screen.findByText('No transactions found')).toBeTruthy()
    expect(screen.getByText('0 total records')).toBeTruthy()
    expect(screen.getByText('0 results')).toBeTruthy()
  })
})
