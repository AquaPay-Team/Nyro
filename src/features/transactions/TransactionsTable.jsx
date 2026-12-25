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

          {/* Row 2: Search transactions, Filter, Short by, and Export buttons */}
          <div ref={menusRef} className="flex flex-wrap items-center gap-2.5 pt-1">
            {/* Search Input Box */}
            <div className="relative flex-1 min-w-[240px] sm:min-w-[280px]">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search transactions..."
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#14264B]/60 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/15 transition-all shadow-2xs"
              />
            </div>

            {/* Filter Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowFilterMenu((v) => !v)
                  setShowSortMenu(false)
                }}
                className={`h-10 px-3.5 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
                  effectiveStatus !== 'All' || showFilterMenu
                    ? 'bg-[#243C88] ring-2 ring-blue-300 dark:ring-blue-800'
                    : 'bg-[#0F1E3D] hover:bg-[#1A2E5A]'
                }`}
              >
                <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="4" y1="21" x2="4" y2="14" />
                  <line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" />
                  <line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" />
                  <line x1="9" y1="8" x2="15" y2="8" />
                  <line x1="17" y1="16" x2="23" y2="16" />
                </svg>
                <span>{effectiveStatus === 'All' ? 'Filter' : `Filter: ${effectiveStatus}`}</span>
              </button>

              {showFilterMenu && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0F1E3D] p-1.5 shadow-xl z-40 animate-fade-in">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Filter Status
                  </div>
                  {['All', 'Success', 'Pending'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleSelectStatus(status)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                        effectiveStatus === status
                          ? 'bg-[#EEF2FF] dark:bg-indigo-900/40 text-[#243C88] dark:text-indigo-300'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>
                        {status}{' '}
                        <span className="text-[10px] font-medium text-slate-400 ml-1">
                          ({counts[status] ?? 0})
                        </span>
                      </span>
                      {effectiveStatus === status && (
                        <svg className="w-3.5 h-3.5 text-[#243C88]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Short by Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowSortMenu((v) => !v)
                  setShowFilterMenu(false)
                }}
                className="h-10 px-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#14264B]/60 hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              >
                <svg className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="4" y1="6" x2="11" y2="6" />
                  <line x1="4" y1="12" x2="9" y2="12" />
                  <line x1="4" y1="18" x2="7" y2="18" />
                  <polyline points="15 15 18 18 21 15" />
                  <line x1="18" y1="6" x2="18" y2="18" />
                </svg>
                <span>Short by</span>
              </button>

              {showSortMenu && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0F1E3D] p-1.5 shadow-xl z-40 animate-fade-in">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Sort Transactions
                  </div>
                  {[
                    { id: 'date-desc', label: 'Date: Newest first' },
                    { id: 'date-asc', label: 'Date: Oldest first' },
                    { id: 'amount-desc', label: 'Amount: High to Low' },
                    { id: 'amount-asc', label: 'Amount: Low to High' },
                    { id: 'name-asc', label: 'Beneficiary Name' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.id)
                        setShowSortMenu(false)
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                        sortBy === opt.id
                          ? 'bg-[#EEF2FF] dark:bg-indigo-900/40 text-[#243C88] dark:text-indigo-300'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {sortBy === opt.id && (
                        <svg className="w-3.5 h-3.5 text-[#243C88]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Export Button */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-4 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-[#243C88]/25 transition-all cursor-pointer active:scale-[0.98]"
            >
              <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Table matching exact 5-column Recent Transaction format */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-slate-200/80 dark:border-white/10 text-[12px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Name</th>
                <th className="py-3 px-4 sm:px-5 whitespace-nowrap">TXN ID</th>
                <th className="py-3 px-4 sm:px-5 whitespace-nowrap">Product</th>
                <th className="py-3 px-4 sm:px-5 whitespace-nowrap">Amount</th>
                <th className="py-3 px-5 sm:px-6 whitespace-nowrap">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-[13px]">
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
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions matching your current filter or search query.
          </div>
        )}

        {/* Pagination Footer */}
        {filteredAndSorted.length > 0 && (
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#14264B]/60 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#14264B]/60 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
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
