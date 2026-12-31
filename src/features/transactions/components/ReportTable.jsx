import React, { useEffect, useMemo, useRef, useState } from 'react'
import ReportTableRow from './ReportTableRow'
import { Skeleton } from '../../../components/common/SkeletonLoaders'

const EMPTY_FILTERS = Object.freeze({
  dateFrom: '',
  dateTo: '',
  userQuery: '',
  txnType: 'All',
  productType: 'All',
  refQuery: '',
  minAmount: '',
  maxAmount: '',
  status: 'All',
})

function parseRowTimestamp(tx) {
  const rawDate = String(tx?.date || '').trim()
  const rawTime = String(tx?.time || '00:00').trim()
  const parts = rawDate.split('/')
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10) || 1
    const month = (parseInt(parts[1], 10) || 1) - 1
    let year = parseInt(parts[2], 10) || 2000
    if (year < 100) year += 2000
    const [hh = 0, mm = 0] = rawTime.split(':').map((n) => parseInt(n, 10) || 0)
    return new Date(year, month, day, hh, mm).getTime()
  }
  const numId = parseInt(String(tx?.idNumber || tx?.id || '').replace(/\D/g, ''), 10)
  return Number.isFinite(numId) ? numId : 0
}

function getAmountNumber(tx) {
  const n = parseFloat(String(tx?.amount ?? '0').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}

function getTxnTypeLabel(tx) {
  if (typeof tx?.txnDetails === 'string') return tx.txnDetails
  if (tx?.txnDetails && typeof tx.txnDetails === 'object') {
    if (tx.txnDetails.type === 'bank' && tx.txnDetails.bank) return String(tx.txnDetails.bank)
    if (tx.txnDetails.provider) return String(tx.txnDetails.provider)
    if (tx.txnDetails.mode) return String(tx.txnDetails.mode)
    if (tx.txnDetails.type) return String(tx.txnDetails.type).toUpperCase()
  }
  return String(tx?.operatorName || tx?.product || '')
}

function getSortValue(tx, key) {
  switch (key) {
    case 'date':
      return parseRowTimestamp(tx)
    case 'user':
      return String(tx?.userName || tx?.name || '').toLowerCase()
    case 'details':
      return getTxnTypeLabel(tx).toLowerCase()
    case 'reference':
      return String(tx?.txnId || tx?.refId || '').toLowerCase()
    case 'amount':
      return getAmountNumber(tx)
    case 'status':
      return String(tx?.status || '').toLowerCase()
    default:
      return 0
  }
}

function isColumnFiltered(columnKey, filters) {
  switch (columnKey) {
    case 'date':
      return Boolean(filters.dateFrom || filters.dateTo)
    case 'user':
      return Boolean(filters.userQuery.trim())
    case 'details':
      return filters.txnType !== 'All'
    case 'reference':
      return filters.productType !== 'All' || Boolean(filters.refQuery.trim())
    case 'amount':
      return Boolean(filters.minAmount !== '' || filters.maxAmount !== '')
    case 'status':
      return filters.status !== 'All'
    default:
      return false
  }
}

function ColumnHeaderFilter({
  label,
  columnKey,
  activeSort,
  isFiltered,
  isOpen,
  onToggleOpen,
  alignRight = false,
  children,
}) {
  const isSorted = activeSort.key === columnKey
  const isHighlighted = isSorted || isFiltered || isOpen

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => onToggleOpen(columnKey)}
        className={`inline-flex items-center gap-1 select-none cursor-pointer transition-colors px-1.5 py-1 -mx-1.5 -my-1 rounded-md ${
          isHighlighted
            ? 'text-[#243C88] dark:text-blue-300 bg-[#EEF2FF]/80 dark:bg-blue-950/40 font-bold'
            : 'text-inkSecondary hover:text-[#243C88] hover:bg-[#EEF2FF]/50'
        }`}
        aria-label={`Filter and sort by ${label}`}
        aria-expanded={isOpen}
      >
        <span>{label}</span>
        {isFiltered && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#243C88] dark:bg-blue-400 shrink-0" />
        )}
        <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" strokeWidth="2.2">
          <path
            d="m7 9 5-5 5 5"
            stroke="currentColor"
            className={
              isSorted && activeSort.direction === 'asc'
                ? 'text-[#243C88] dark:text-blue-300'
                : 'text-inkMuted/45'
            }
          />
          <path
            d="m7 15 5 5 5-5"
            stroke="currentColor"
            className={
              isSorted && activeSort.direction === 'desc'
                ? 'text-[#243C88] dark:text-blue-300'
                : 'text-inkMuted/45'
            }
          />
        </svg>
      </button>

      {isOpen && (
        <div
          className={`absolute top-full mt-2 z-50 w-64 rounded-xl border border-[#243C88]/15 bg-surface shadow-[0_14px_34px_rgba(15,30,61,0.14)] backdrop-blur-xs p-3.5 space-y-3 text-left font-normal text-inkPrimary animate-in fade-in zoom-in-95 duration-150 ${
            alignRight ? 'right-0' : 'left-0'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      )}
    </div>
  )
}

function SortButtons({ columnKey, activeSort, onSelectSort }) {
  const isAsc = activeSort.key === columnKey && activeSort.direction === 'asc'
  const isDesc = activeSort.key === columnKey && activeSort.direction === 'desc'
  return (
    <div className="flex items-center gap-1.5 pt-2 border-t border-borderSubtle">
      <button
        type="button"
        onClick={() => onSelectSort(columnKey, isAsc ? null : 'asc')}
        className={`flex-1 h-7 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
          isAsc
            ? 'bg-[#243C88] text-white border-[#243C88]'
            : 'bg-surface text-inkSecondary border-borderDefault hover:border-[#243C88]/40'
        }`}
      >
        ↑ Asc
      </button>
      <button
        type="button"
        onClick={() => onSelectSort(columnKey, isDesc ? null : 'desc')}
        className={`flex-1 h-7 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
          isDesc
            ? 'bg-[#243C88] text-white border-[#243C88]'
            : 'bg-surface text-inkSecondary border-borderDefault hover:border-[#243C88]/40'
        }`}
      >
        ↓ Desc
      </button>
    </div>
  )
}

export default function ReportTable({
  transactions = [],
  isLoading = false,
  isAllReport = false,
  isUpiPayoutReport = false,
  isBbpsReport = false,
  isCcReport = false,
  isAddReport = false,
  isRupayReport = false,
  onCopy,
  onCheckStatus,
  onOpenInvoice,
  onPreviewSlip,
  emptyMessage = 'No active transactions found in current settlement cycle',
}) {
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [openColumn, setOpenColumn] = useState(null)
  const tableHeaderRef = useRef(null)

  useEffect(() => {
    if (!openColumn) return undefined
    const handleOutside = (e) => {
      if (tableHeaderRef.current && !tableHeaderRef.current.contains(e.target)) {
        setOpenColumn(null)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpenColumn(null)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [openColumn])

  const txnTypeOptions = useMemo(() => {
    const set = new Set()
    transactions.forEach((tx) => {
      const label = getTxnTypeLabel(tx).trim()
      if (label) set.add(label)
    })
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [transactions])

  const productOptions = useMemo(() => {
    const set = new Set()
    transactions.forEach((tx) => {
      const label = String(tx?.product || '').trim()
      if (label) set.add(label)
    })
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [transactions])

  const statusOptions = ['All', 'Success', 'Pending', 'Failed', 'Refunded']

  const handleToggleOpen = (col) => {
    setOpenColumn((prev) => (prev === col ? null : col))
  }

  const handleSelectSort = (key, direction) => {
    if (!direction) setSortConfig({ key: null, direction: 'asc' })
    else setSortConfig({ key, direction })
  }

  const filteredAndSortedTransactions = useMemo(() => {
    const fromTime = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`).getTime() : null
    const toTime = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`).getTime() : null
    const userQ = filters.userQuery.trim().toLowerCase()
    const refQ = filters.refQuery.trim().toLowerCase()
    const minAmt = filters.minAmount !== '' ? Number(filters.minAmount) : null
    const maxAmt = filters.maxAmount !== '' ? Number(filters.maxAmount) : null

    const filtered = transactions.filter((tx) => {
      if (fromTime !== null || toTime !== null) {
        const ts = parseRowTimestamp(tx)
        if (fromTime !== null && ts < fromTime) return false
        if (toTime !== null && ts > toTime) return false
      }
      if (userQ) {
        const hay = `${tx?.userName || ''} ${tx?.name || ''} ${tx?.phone || ''} ${tx?.role || ''}`.toLowerCase()
        if (!hay.includes(userQ)) return false
      }
      if (filters.txnType !== 'All') {
        if (getTxnTypeLabel(tx).trim() !== filters.txnType) return false
      }
      if (filters.productType !== 'All') {
        if (String(tx?.product || '').trim() !== filters.productType) return false
      }
      if (refQ) {
        const hay = `${tx?.txnId || ''} ${tx?.utr || ''} ${tx?.refId || ''}`.toLowerCase()
        if (!hay.includes(refQ)) return false
      }
      if (minAmt !== null || maxAmt !== null) {
        const amt = getAmountNumber(tx)
        if (minAmt !== null && Number.isFinite(minAmt) && amt < minAmt) return false
        if (maxAmt !== null && Number.isFinite(maxAmt) && amt > maxAmt) return false
      }
      if (filters.status !== 'All') {
        if (String(tx?.status || '').toLowerCase() !== filters.status.toLowerCase()) return false
      }
      return true
    })

    if (!sortConfig.key) return filtered
    const dir = sortConfig.direction === 'desc' ? -1 : 1
    return [...filtered].sort((a, b) => {
      const va = getSortValue(a, sortConfig.key)
      const vb = getSortValue(b, sortConfig.key)
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return String(va).localeCompare(String(vb)) * dir
    })
  }, [transactions, filters, sortConfig])

  const hasAnyColumnFilter = useMemo(
    () =>
      Object.keys(EMPTY_FILTERS).some((k) => filters[k] !== EMPTY_FILTERS[k]),
    [filters],
  )

  const getRowKey = (tx, idx) => String(tx.id || tx.txnId || idx)
  const allSelected =
    filteredAndSortedTransactions.length > 0 &&
    filteredAndSortedTransactions.every((tx, idx) => selectedIds.has(getRowKey(tx, idx)))

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
      return
    }
    setSelectedIds(new Set(filteredAndSortedTransactions.map((tx, idx) => getRowKey(tx, idx))))
  }

  const toggleRow = (key) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  if (isLoading) {
    return (
      <div className="p-4 space-y-2.5">
        <div className="p-3 rounded-xl bg-subtle/60 flex items-center justify-between gap-4">
          <Skeleton className="w-24 h-4 rounded-md" />
          <Skeleton className="w-32 h-4 rounded-md hidden md:block" />
          <Skeleton className="w-36 h-4 rounded-md hidden sm:block" />
          <Skeleton className="w-40 h-4 rounded-md" />
          <Skeleton className="w-24 h-4 rounded-md" />
          <Skeleton className="w-16 h-4 rounded-md" />
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="p-4 rounded-xl border border-borderSubtle flex items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-[100px]">
              <Skeleton className="w-16 h-3.5 rounded-md" />
              <Skeleton className="w-20 h-2.5 rounded-md" />
            </div>
            <Skeleton className="w-28 h-3.5 rounded-md hidden md:block" />
            <Skeleton className="w-32 h-3.5 rounded-md hidden sm:block" />
            <Skeleton className="w-36 h-3.5 rounded-md" />
            <Skeleton className="w-24 h-3.5 rounded-md" />
            <Skeleton className="w-16 h-5 rounded-full" />
          </div>
        ))}
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center px-4">
        <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
          <svg className="w-6 h-6 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M7 15h0M2 9.5h20" />
          </svg>
        </div>
        <p className="text-[14px] font-semibold text-inkPrimary">No transactions found</p>
        <p className="text-xs text-inkMuted mt-1">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto min-h-[300px] px-3 sm:px-4 py-3 bg-[#F6F8FC] dark:bg-[#0B162E]/50">
      {hasAnyColumnFilter && (
        <div className="flex items-center justify-between px-3 py-2 mb-2 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/40 text-xs text-[#243C88] dark:text-blue-300 border border-[#243C88]/15">
          <span>
            Showing <strong>{filteredAndSortedTransactions.length}</strong> of{' '}
            <strong>{transactions.length}</strong> rows matching column filters
          </span>
          <button
            type="button"
            onClick={() => {
              setFilters(EMPTY_FILTERS)
              setSortConfig({ key: null, direction: 'asc' })
            }}
            className="font-semibold underline hover:opacity-80 cursor-pointer"
          >
            Clear column filters
          </button>
        </div>
      )}

      <table className="w-full text-left text-xs min-w-[900px] border-separate border-spacing-y-2.5">
        <thead ref={tableHeaderRef}>
          <tr className="bg-surface text-inkSecondary">
            {isRupayReport ? (
              <>
                <th className="py-3 px-4 font-semibold text-xs text-inkSecondary rounded-l-xl border-y border-l border-borderSubtle">ID</th>
                <th className="py-3 px-4 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">Request By</th>
                <th className="py-3 px-4 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">API Ref</th>
                <th className="py-3 px-4 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">Slip</th>
                <th className="py-3 px-4 font-semibold text-xs text-inkSecondary rounded-r-xl border-y border-r border-borderSubtle">Status</th>
              </>
            ) : (
              <>
                <th className="py-3 pl-4 pr-2 w-10 rounded-l-xl border-y border-l border-borderSubtle">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all transactions"
                    className="w-4 h-4 rounded border-slate-300 accent-[#243C88] cursor-pointer"
                  />
                </th>

                {/* Date filter popover */}
                <th className="py-3 px-3 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">
                  <ColumnHeaderFilter
                    label="Date"
                    columnKey="date"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('date', filters)}
                    isOpen={openColumn === 'date'}
                    onToggleOpen={handleToggleOpen}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Date Range
                        </span>
                        {(filters.dateFrom || filters.dateTo) && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, dateFrom: '', dateTo: '' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <label className="block text-[11px] text-inkMuted">
                        From
                        <input
                          type="date"
                          value={filters.dateFrom}
                          onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
                          className="mt-1 w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:border-[#243C88]"
                        />
                      </label>
                      <label className="block text-[11px] text-inkMuted">
                        To
                        <input
                          type="date"
                          value={filters.dateTo}
                          onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
                          className="mt-1 w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:border-[#243C88]"
                        />
                      </label>
                    </div>
                    <SortButtons columnKey="date" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>

                {/* User Details filter popover */}
                <th className="py-3 px-3 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">
                  <ColumnHeaderFilter
                    label="User Details"
                    columnKey="user"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('user', filters)}
                    isOpen={openColumn === 'user'}
                    onToggleOpen={handleToggleOpen}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Filter User
                        </span>
                        {filters.userQuery && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, userQuery: '' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={filters.userQuery}
                        onChange={(e) => setFilters((f) => ({ ...f, userQuery: e.target.value }))}
                        placeholder="Name, mobile, or role..."
                        className="w-full h-8 px-2.5 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
                      />
                    </div>
                    <SortButtons columnKey="user" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>

                {/* Transaction Details filter popover */}
                <th className="py-3 px-3 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">
                  <ColumnHeaderFilter
                    label="Transaction Details"
                    columnKey="details"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('details', filters)}
                    isOpen={openColumn === 'details'}
                    onToggleOpen={handleToggleOpen}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Transaction Type
                        </span>
                        {filters.txnType !== 'All' && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, txnType: 'All' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <select
                        value={filters.txnType}
                        onChange={(e) => setFilters((f) => ({ ...f, txnType: e.target.value }))}
                        className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:border-[#243C88] cursor-pointer"
                      >
                        {txnTypeOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <SortButtons columnKey="details" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>

                {/* Reference Details filter popover */}
                <th className="py-3 px-3 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">
                  <ColumnHeaderFilter
                    label="Reference Details"
                    columnKey="reference"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('reference', filters)}
                    isOpen={openColumn === 'reference'}
                    onToggleOpen={handleToggleOpen}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Product / Reference
                        </span>
                        {(filters.productType !== 'All' || filters.refQuery) && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, productType: 'All', refQuery: '' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <select
                        value={filters.productType}
                        onChange={(e) => setFilters((f) => ({ ...f, productType: e.target.value }))}
                        className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:border-[#243C88] cursor-pointer"
                      >
                        {productOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={filters.refQuery}
                        onChange={(e) => setFilters((f) => ({ ...f, refQuery: e.target.value }))}
                        placeholder="TXN ID or UTR..."
                        className="w-full h-8 px-2.5 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
                      />
                    </div>
                    <SortButtons columnKey="reference" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>

                {/* Amount range filter popover */}
                <th className="py-3 px-3 font-semibold text-xs text-inkSecondary border-y border-borderSubtle">
                  <ColumnHeaderFilter
                    label="Amount"
                    columnKey="amount"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('amount', filters)}
                    isOpen={openColumn === 'amount'}
                    onToggleOpen={handleToggleOpen}
                    alignRight
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Amount Range (₹)
                        </span>
                        {(filters.minAmount !== '' || filters.maxAmount !== '') && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, minAmount: '', maxAmount: '' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          value={filters.minAmount}
                          onChange={(e) => setFilters((f) => ({ ...f, minAmount: e.target.value }))}
                          placeholder="Min ₹"
                          className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
                        />
                        <input
                          type="number"
                          min="0"
                          value={filters.maxAmount}
                          onChange={(e) => setFilters((f) => ({ ...f, maxAmount: e.target.value }))}
                          placeholder="Max ₹"
                          className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
                        />
                      </div>
                    </div>
                    <SortButtons columnKey="amount" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>

                {/* Action / Status filter popover */}
                <th className="py-3 pl-3 pr-4 font-semibold text-xs text-inkSecondary rounded-r-xl border-y border-r border-borderSubtle">
                  <ColumnHeaderFilter
                    label="Action"
                    columnKey="status"
                    activeSort={sortConfig}
                    isFiltered={isColumnFiltered('status', filters)}
                    isOpen={openColumn === 'status'}
                    onToggleOpen={handleToggleOpen}
                    alignRight
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                          Filter Status
                        </span>
                        {filters.status !== 'All' && (
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, status: 'All' }))}
                            className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {statusOptions.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setFilters((f) => ({ ...f, status: opt }))
                              setOpenColumn(null)
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                              filters.status === opt
                                ? 'bg-[#243C88] text-white border-[#243C88]'
                                : 'bg-surface text-inkSecondary border-borderDefault hover:border-[#243C88]/40'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <SortButtons columnKey="status" activeSort={sortConfig} onSelectSort={handleSelectSort} />
                  </ColumnHeaderFilter>
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {filteredAndSortedTransactions.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-10 text-center text-xs text-inkMuted bg-surface rounded-xl border border-borderSubtle">
                No rows match the selected column filters.
              </td>
            </tr>
          ) : (
            filteredAndSortedTransactions.map((tx, idx) => {
              const rowKey = getRowKey(tx, idx)
              return (
                <ReportTableRow
                  key={rowKey}
                  tx={tx}
                  isSelected={selectedIds.has(rowKey)}
                  onToggleSelect={() => toggleRow(rowKey)}
                  isAllReport={isAllReport}
                  isUpiPayoutReport={isUpiPayoutReport}
                  isBbpsReport={isBbpsReport}
                  isCcReport={isCcReport}
                  isAddReport={isAddReport}
                  isRupayReport={isRupayReport}
                  onCopy={onCopy}
                  onCheckStatus={onCheckStatus}
                  onOpenInvoice={onOpenInvoice}
                  onPreviewSlip={onPreviewSlip}
                />
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
