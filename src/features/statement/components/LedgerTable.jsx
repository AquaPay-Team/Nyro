import React, { useEffect, useMemo, useRef, useState } from 'react'
import LedgerTableRow from './LedgerTableRow'

const EMPTY_FILTERS = Object.freeze({
  dateFrom: '',
  dateTo: '',
  descQuery: '',
  txnType: 'All',
  status: 'All',
  openingMin: '',
  openingMax: '',
  creditMin: '',
  creditMax: '',
  debitMin: '',
  debitMax: '',
  closingMin: '',
  closingMax: '',
})

function parseLedgerTimestamp(row) {
  const rawDate = String(row?.date || '').trim()
  const rawTime = String(row?.time || '00:00').trim()
  const parts = rawDate.split('/')
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10) || 1
    const month = (parseInt(parts[1], 10) || 1) - 1
    let year = parseInt(parts[2], 10) || 2000
    if (year < 100) year += 2000
    const [hh = 0, mm = 0] = rawTime.split(':').map((n) => parseInt(n, 10) || 0)
    return new Date(year, month, day, hh, mm).getTime()
  }
  const parsed = Date.parse(rawDate)
  return Number.isNaN(parsed) ? 0 : parsed
}

function parseMoney(val) {
  const num = parseFloat(String(val ?? '0').replace(/[^0-9.]/g, ''))
  return Number.isFinite(num) ? num : 0
}

function getSortValue(row, key) {
  switch (key) {
    case 'date':
      return parseLedgerTimestamp(row)
    case 'desc':
      return String(row?.name || row?.type || '').toLowerCase()
    case 'status':
      return String(row?.status || '').toLowerCase()
    case 'opening':
      return parseMoney(row?.opening)
    case 'credit':
      return parseMoney(row?.credit)
    case 'debit':
      return parseMoney(row?.debit)
    case 'closing':
      return parseMoney(row?.closing)
    default:
      return 0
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
          className={`absolute top-full mt-2 z-50 w-60 rounded-xl border border-[#243C88]/15 bg-surface shadow-[0_14px_34px_rgba(15,30,61,0.14)] backdrop-blur-xs p-3.5 space-y-3 text-left font-normal text-inkPrimary animate-in fade-in zoom-in-95 duration-150 ${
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

function RangeInputs({ title, minValue, maxValue, onMinChange, onMaxChange, onClear }) {
  const hasRange = minValue !== '' || maxValue !== ''
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
          {title}
        </span>
        {hasRange && (
          <button
            type="button"
            onClick={onClear}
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
          value={minValue}
          onChange={(e) => onMinChange(e.target.value)}
          placeholder="Min ₹"
          className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
        />
        <input
          type="number"
          min="0"
          value={maxValue}
          onChange={(e) => onMaxChange(e.target.value)}
          placeholder="Max ₹"
          className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
        />
      </div>
    </div>
  )
}

export default function LedgerTable({
  entries = [],
  onCopy,
  isLoading = false,
  isSettlement = false,
  emptyMessage = 'No active statement entries found matching criteria',
}) {
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [openColumn, setOpenColumn] = useState(null)
  const headerRef = useRef(null)

  useEffect(() => {
    if (!openColumn) return undefined
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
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

  const typeOptions = useMemo(() => {
    const set = new Set()
    entries.forEach((row) => {
      const label = String(row?.type || '').trim()
      if (label) set.add(label)
    })
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))]
  }, [entries])

  const statusOptions = ['All', 'Success', 'Pending', 'Failed', 'Refunded']

  const handleToggleOpen = (col) => {
    setOpenColumn((prev) => (prev === col ? null : col))
  }

  const handleSelectSort = (key, direction) => {
    if (!direction) setSortConfig({ key: null, direction: 'asc' })
    else setSortConfig({ key, direction })
  }

  const filteredAndSortedEntries = useMemo(() => {
    const fromTime = filters.dateFrom ? new Date(`${filters.dateFrom}T00:00:00`).getTime() : null
    const toTime = filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`).getTime() : null
    const descQ = filters.descQuery.trim().toLowerCase()

    const checkRange = (val, minStr, maxStr) => {
      const num = parseMoney(val)
      if (minStr !== '' && Number.isFinite(Number(minStr)) && num < Number(minStr)) return false
      if (maxStr !== '' && Number.isFinite(Number(maxStr)) && num > Number(maxStr)) return false
      return true
    }

    const filtered = entries.filter((row) => {
      if (fromTime !== null || toTime !== null) {
        const ts = parseLedgerTimestamp(row)
        if (fromTime !== null && ts < fromTime) return false
        if (toTime !== null && ts > toTime) return false
      }
      if (descQ) {
        const hay = `${row?.name || ''} ${row?.mob || ''} ${row?.txnId || ''} ${row?.type || ''} ${row?.description || ''} ${row?.remark || ''}`.toLowerCase()
        if (!hay.includes(descQ)) return false
      }
      if (filters.txnType !== 'All' && String(row?.type || '').trim() !== filters.txnType) {
        return false
      }
      if (filters.status !== 'All' && String(row?.status || '').toLowerCase() !== filters.status.toLowerCase()) {
        return false
      }
      if (!checkRange(row?.opening, filters.openingMin, filters.openingMax)) return false
      if (!checkRange(row?.credit, filters.creditMin, filters.creditMax)) return false
      if (!checkRange(row?.debit, filters.debitMin, filters.debitMax)) return false
      if (!checkRange(row?.closing, filters.closingMin, filters.closingMax)) return false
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
  }, [entries, filters, sortConfig])

  const hasAnyColumnFilter = useMemo(
    () => Object.keys(EMPTY_FILTERS).some((k) => filters[k] !== EMPTY_FILTERS[k]),
    [filters],
  )

  const getRowKey = (row, idx) => String(row.id || row.txnId || idx)
  const allSelected =
    filteredAndSortedEntries.length > 0 &&
    filteredAndSortedEntries.every((row, idx) => selectedIds.has(getRowKey(row, idx)))

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
      return
    }
    setSelectedIds(new Set(filteredAndSortedEntries.map((row, idx) => getRowKey(row, idx))))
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
      <div className="py-20 flex flex-col items-center justify-center text-center px-4">
        <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
          <svg className="w-6 h-6 animate-spin text-[#243C88]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-[14px] font-semibold text-inkPrimary">Loading transactions...</p>
        <p className="text-xs text-inkMuted mt-1">
          Fetching ledger statement records...
        </p>
      </div>
    )
  }

  if (entries.length === 0) {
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
            Showing <strong>{filteredAndSortedEntries.length}</strong> of{' '}
            <strong>{entries.length}</strong> rows matching column filters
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

      <table className="w-full text-left text-xs min-w-[920px] border-separate border-spacing-y-2.5">
        <thead ref={headerRef}>
          <tr className="bg-surface text-inkSecondary">
            <th className="py-3 pl-4 pr-2 w-10 rounded-l-xl border-y border-l border-borderSubtle">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                aria-label="Select all entries"
                className="w-4 h-4 rounded border-slate-300 accent-[#243C88] cursor-pointer"
              />
            </th>

            <th className="py-3 px-3 w-[120px] font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Date"
                columnKey="date"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.dateFrom || filters.dateTo)}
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

            <th className="py-3 px-3 min-w-[360px] font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Description"
                columnKey="desc"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.descQuery.trim() || filters.txnType !== 'All')}
                isOpen={openColumn === 'desc'}
                onToggleOpen={handleToggleOpen}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-inkSecondary">
                      Filter Description
                    </span>
                    {(filters.descQuery || filters.txnType !== 'All') && (
                      <button
                        type="button"
                        onClick={() => setFilters((f) => ({ ...f, descQuery: '', txnType: 'All' }))}
                        className="text-[11px] font-semibold text-[#243C88] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={filters.descQuery}
                    onChange={(e) => setFilters((f) => ({ ...f, descQuery: e.target.value }))}
                    placeholder="Name, mobile, TXN ID..."
                    className="w-full h-8 px-2.5 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88]"
                  />
                  <select
                    value={filters.txnType}
                    onChange={(e) => setFilters((f) => ({ ...f, txnType: e.target.value }))}
                    className="w-full h-8 px-2 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:border-[#243C88] cursor-pointer"
                  >
                    {typeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <SortButtons columnKey="desc" activeSort={sortConfig} onSelectSort={handleSelectSort} />
              </ColumnHeaderFilter>
            </th>

            <th className="py-3 px-3 w-[115px] text-center font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Status"
                columnKey="status"
                activeSort={sortConfig}
                isFiltered={filters.status !== 'All'}
                isOpen={openColumn === 'status'}
                onToggleOpen={handleToggleOpen}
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

            <th className="py-3 px-3 w-[105px] text-center font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Opening"
                columnKey="opening"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.openingMin !== '' || filters.openingMax !== '')}
                isOpen={openColumn === 'opening'}
                onToggleOpen={handleToggleOpen}
                alignRight
              >
                <RangeInputs
                  title="Opening Range (₹)"
                  minValue={filters.openingMin}
                  maxValue={filters.openingMax}
                  onMinChange={(v) => setFilters((f) => ({ ...f, openingMin: v }))}
                  onMaxChange={(v) => setFilters((f) => ({ ...f, openingMax: v }))}
                  onClear={() => setFilters((f) => ({ ...f, openingMin: '', openingMax: '' }))}
                />
                <SortButtons columnKey="opening" activeSort={sortConfig} onSelectSort={handleSelectSort} />
              </ColumnHeaderFilter>
            </th>

            <th className="py-3 px-3 w-[105px] text-center font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Credit"
                columnKey="credit"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.creditMin !== '' || filters.creditMax !== '')}
                isOpen={openColumn === 'credit'}
                onToggleOpen={handleToggleOpen}
                alignRight
              >
                <RangeInputs
                  title="Credit Range (₹)"
                  minValue={filters.creditMin}
                  maxValue={filters.creditMax}
                  onMinChange={(v) => setFilters((f) => ({ ...f, creditMin: v }))}
                  onMaxChange={(v) => setFilters((f) => ({ ...f, creditMax: v }))}
                  onClear={() => setFilters((f) => ({ ...f, creditMin: '', creditMax: '' }))}
                />
                <SortButtons columnKey="credit" activeSort={sortConfig} onSelectSort={handleSelectSort} />
              </ColumnHeaderFilter>
            </th>

            <th className="py-3 px-3 w-[105px] text-center font-semibold text-xs border-y border-borderSubtle">
              <ColumnHeaderFilter
                label="Debit"
                columnKey="debit"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.debitMin !== '' || filters.debitMax !== '')}
                isOpen={openColumn === 'debit'}
                onToggleOpen={handleToggleOpen}
                alignRight
              >
                <RangeInputs
                  title="Debit Range (₹)"
                  minValue={filters.debitMin}
                  maxValue={filters.debitMax}
                  onMinChange={(v) => setFilters((f) => ({ ...f, debitMin: v }))}
                  onMaxChange={(v) => setFilters((f) => ({ ...f, debitMax: v }))}
                  onClear={() => setFilters((f) => ({ ...f, debitMin: '', debitMax: '' }))}
                />
                <SortButtons columnKey="debit" activeSort={sortConfig} onSelectSort={handleSelectSort} />
              </ColumnHeaderFilter>
            </th>

            <th className="py-3 pl-3 pr-4 w-[105px] text-center font-semibold text-xs rounded-r-xl border-y border-r border-borderSubtle">
              <ColumnHeaderFilter
                label="Closing"
                columnKey="closing"
                activeSort={sortConfig}
                isFiltered={Boolean(filters.closingMin !== '' || filters.closingMax !== '')}
                isOpen={openColumn === 'closing'}
                onToggleOpen={handleToggleOpen}
                alignRight
              >
                <RangeInputs
                  title="Closing Range (₹)"
                  minValue={filters.closingMin}
                  maxValue={filters.closingMax}
                  onMinChange={(v) => setFilters((f) => ({ ...f, closingMin: v }))}
                  onMaxChange={(v) => setFilters((f) => ({ ...f, closingMax: v }))}
                  onClear={() => setFilters((f) => ({ ...f, closingMin: '', closingMax: '' }))}
                />
                <SortButtons columnKey="closing" activeSort={sortConfig} onSelectSort={handleSelectSort} />
              </ColumnHeaderFilter>
            </th>
          </tr>
        </thead>
        <tbody>
          {filteredAndSortedEntries.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-10 text-center text-xs text-inkMuted bg-surface rounded-xl border border-borderSubtle">
                No entries match the selected column filters.
              </td>
            </tr>
          ) : (
            filteredAndSortedEntries.map((row, idx) => {
              const rowKey = getRowKey(row, idx)
              return (
                <LedgerTableRow
                  key={rowKey}
                  row={row}
                  isSelected={selectedIds.has(rowKey)}
                  onToggleSelect={() => toggleRow(rowKey)}
                  onCopy={onCopy}
                  isSettlement={isSettlement}
                />
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
