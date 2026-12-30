import { useState, useMemo, useRef, useEffect } from 'react'
import { exportToCsv } from '../../utils/formatters'
import { TransactionsTableSkeleton } from '../../components/common/SkeletonLoaders'
import TransactionTableRow from './components/TransactionTableRow'
import TransactionDetailModal from './components/TransactionDetailModal'

function parseTxTimestamp(ts) {
  if (!ts) return 0
  const [datePart, timePart = '00:00'] = String(ts).trim().split(' ')
  const parts = datePart.split('/')
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    let year = parseInt(parts[2], 10)
    if (year < 100) year += 2000
    const [hh = 0, mm = 0] = timePart.split(':').map((n) => parseInt(n, 10) || 0)
    return new Date(year, month, day, hh, mm).getTime()
  }
  const parsed = Date.parse(ts)
  return isNaN(parsed) ? 0 : parsed
}

const PAGE_SIZE = 5

export default function TransactionsTable({
  transactions = [],
  searchQuery,
  statusFilter = 'All',
  onStatusFilterChange,
  onRefresh,
  onShowToast,
  isLoading = false,
}) {
  const [selectedTx, setSelectedTx] = useState(null)
  const [localSearch, setLocalSearch] = useState('')
  const [localStatus, setLocalStatus] = useState(statusFilter)
  const [sortBy, setSortBy] = useState('date-desc')
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [lastUpdated, setLastUpdated] = useState('2 min ago')
  const [currentPage, setCurrentPage] = useState(1)
  const menusRef = useRef(null)

  useEffect(() => {
    setLocalStatus(statusFilter)
  }, [statusFilter])

  useEffect(() => {
    setCurrentPage(1)
  }, [localSearch, searchQuery, statusFilter, localStatus, sortBy, transactions])

  useEffect(() => {
    function handleClickOutside(event) {
      if (menusRef.current && !menusRef.current.contains(event.target)) {
        setShowFilterMenu(false)
        setShowSortMenu(false)
      }
    }
    if (showFilterMenu || showSortMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showFilterMenu, showSortMenu])

  const txList = Array.isArray(transactions) ? transactions : []
  const effectiveStatus = onStatusFilterChange ? statusFilter : localStatus
  const activeSearch = (localSearch || searchQuery || '').trim().toLowerCase()

  const counts = useMemo(
    () => ({
      All: txList.length,
      Success: txList.filter((t) => (t.status || '').toLowerCase() === 'success').length,
      Pending: txList.filter((t) => (t.status || '').toLowerCase() === 'pending').length,
    }),
    [txList]
  )

  const filteredAndSorted = useMemo(() => {
    const result = txList.filter((tx) => {
      const matchesStatus =
        effectiveStatus === 'All' ||
        (tx.status || '').toLowerCase() === effectiveStatus.toLowerCase()
      const searchHaystack = [
        tx.name,
        tx.refNote,
        tx.txnId,
        tx.utr,
        tx.product,
        tx.amount,
        tx.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const matchesSearch = !activeSearch || searchHaystack.includes(activeSearch)
      return matchesStatus && matchesSearch
    })

    result.sort((a, b) => {
      if (sortBy === 'amount-desc') {
        const numA = parseFloat(String(a.amount).replace(/[^0-9.-]+/g, '')) || 0
        const numB = parseFloat(String(b.amount).replace(/[^0-9.-]+/g, '')) || 0
        return numB - numA
      }
      if (sortBy === 'amount-asc') {
        const numA = parseFloat(String(a.amount).replace(/[^0-9.-]+/g, '')) || 0
        const numB = parseFloat(String(b.amount).replace(/[^0-9.-]+/g, '')) || 0
        return numA - numB
      }
      if (sortBy === 'name-asc') {
        return (a.name || '').localeCompare(b.name || '')
      }
      if (sortBy === 'date-asc') {
        return parseTxTimestamp(a.timestamp) - parseTxTimestamp(b.timestamp)
      }
      // Default: date-desc
      return parseTxTimestamp(b.timestamp) - parseTxTimestamp(a.timestamp)
    })

    return result
  }, [txList, effectiveStatus, activeSearch, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const startIndex = (safeCurrentPage - 1) * PAGE_SIZE
  const paginatedRows = filteredAndSorted.slice(startIndex, startIndex + PAGE_SIZE)

  if (isLoading) {
    return <TransactionsTableSkeleton />
  }

  const handleSelectStatus = (nextStatus) => {
    setLocalStatus(nextStatus)
    onStatusFilterChange?.(nextStatus)
    setShowFilterMenu(false)
  }

  const copyText = (text, label = 'TXN ID', e) => {
    e?.stopPropagation()
    if (!text) return
    navigator.clipboard?.writeText(String(text)).then(
      () => onShowToast?.(`Copied ${label}: ${text}`),
      () => onShowToast?.(`Copied ${label}: ${text}`)
    )
  }

  const handleReload = () => {
    onRefresh?.()
    setLastUpdated('just now')
    onShowToast?.('Transactions refreshed')
  }

  const handleExportCsv = () => {
    const headers = [
      'Beneficiary',
      'Reference',
      'Timestamp',
      'Transaction ID',
      'UTR',
      'Rail / Product',
      'Amount',
      'Closing Balance',
      'Status',
    ]
    const rows = filteredAndSorted.map((t) => [
      t.name,
      t.refNote || '',
      t.timestamp,
      t.txnId,
      t.utr || '',
      t.product,
      t.amount,
      t.closingBal || '',
      t.status,
    ])
    exportToCsv({ filename: 'nyro-recent-transactions.csv', headers, rows })
    onShowToast?.(`Exported ${filteredAndSorted.length} transactions to CSV`)
  }

  return (
    <>
      <section
        aria-label="Recent Transactions"
        style={{
          fontFamily:
            "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0F1E3D] shadow-[0_4px_20px_rgba(72,111,190,0.06)]"
      >
        {/* Top Header Section */}
        <div className="px-5 sm:px-6 pt-5 pb-4 space-y-4">
          {/* Row 1: Title & Status Pills & Updated Timestamp */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base sm:text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
                  Recent Transactions
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Updated timestamp + Reload button */}
              <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 pl-1">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Updated {lastUpdated}
                </span>
                <button
                  type="button"
                  onClick={handleReload}
                  className="inline-flex items-center gap-1 font-semibold text-[#243C88] hover:text-[#1E3A8A] dark:text-indigo-400 cursor-pointer transition-colors"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                  </svg>
                  Reload
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modern Floating-Card 5-Column Recent Transactions Table */}
        <div className="overflow-x-auto px-4 sm:px-5 py-3">
          <table className="w-full text-left border-separate border-spacing-y-2.5">
            <thead>
              <tr className="text-[12px] font-semibold text-inkSecondary bg-subtle/60">
                <th className="py-3 pl-5 pr-4 whitespace-nowrap rounded-l-xl border-y border-l border-borderSubtle">
                  Name
                </th>
                <th className="py-3 px-4 whitespace-nowrap border-y border-borderSubtle">
                  TXN ID
                </th>
                <th className="py-3 px-4 whitespace-nowrap border-y border-borderSubtle">
                  Product
                </th>
                <th className="py-3 px-4 whitespace-nowrap border-y border-borderSubtle">
                  Amount
                </th>
                <th className="py-3 pl-4 pr-5 whitespace-nowrap rounded-r-xl border-y border-r border-borderSubtle">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="text-[13px]">
              {paginatedRows.map((tx) => (
                <TransactionTableRow
                  key={tx.id || tx.txnId}
                  tx={tx}
                  onSelect={setSelectedTx}
                  onCopy={copyText}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty Filter State */}
        {filteredAndSorted.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-inkMuted">
            No transactions matching your current filter or search query.
          </div>
        )}

        {/* Pagination Footer */}
        {filteredAndSorted.length > 0 && (
          <div className="px-5 sm:px-6 py-3.5 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-3 text-xs text-inkSecondary">
            <span className="tabular-nums">
              Showing <strong>{startIndex + 1}</strong>–
              <strong>{Math.min(startIndex + PAGE_SIZE, filteredAndSorted.length)}</strong> of{' '}
              <strong>{filteredAndSorted.length}</strong> transactions
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage <= 1}
                className="btn-secondary h-8 px-3 rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2 tabular-nums font-medium">
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage >= totalPages}
                className="btn-secondary h-8 px-3 rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Interactive Transaction Receipt Modal Component */}
      <TransactionDetailModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onCopy={copyText}
      />
    </>
  )
}
