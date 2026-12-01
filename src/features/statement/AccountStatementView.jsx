import { useState, useMemo, useEffect, useRef } from 'react'
import { exportToCsv } from '../../utils/formatters'
import {
  DEFAULT_MAIN_LEDGER_ENTRIES,
  DEFAULT_SETTLEMENT_LEDGER_ENTRIES,
  DEFAULT_STATEMENT,
} from './constants'
import LedgerHeader from './components/LedgerHeader'
import LedgerToolbar from './components/LedgerToolbar'
import FloatingFilterPopover from './components/FloatingFilterPopover'
import LedgerTable from './components/LedgerTable'
import LedgerPagination from './components/LedgerPagination'

export default function AccountStatementView({
  statementConfig,
  transactions = [],
  onBackToDashboard,
  onShowToast,
}) {
  const activeStatement = statementConfig || DEFAULT_STATEMENT
  const isSettlement = activeStatement.ledgerType === 'settlement'
  const ledgerTitle = isSettlement
    ? 'Settlement Wallet Ledger'
    : 'Main Wallet Ledger'

  // Filter & Pagination States
  const [pageSize, setPageSize] = useState('10')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [txnIdFilter, setTxnIdFilter] = useState('')
  const [txnTypeFilter, setTxnTypeFilter] = useState('All Types')
  const [fromDate, setFromDate] = useState('2026-11-28')
  const [toDate, setToDate] = useState('2026-11-30')
  const [entryFlow, setEntryFlow] = useState('all') // 'all' | 'credit' | 'debit'
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)

  const filterRef = useRef(null)

  // Close floating filter popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setIsFilterOpen(false)
      }
    }
    if (isFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isFilterOpen])

  // Count active non-default filters for indicator badge
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (statusFilter !== 'All Statuses') count++
    if (txnIdFilter.trim()) count++
    if (isSettlement) {
      if (txnTypeFilter !== 'All Types') count++
    } else {
      if (entryFlow !== 'all') count++
    }
    if (fromDate !== '2026-11-28' || toDate !== '2026-11-30') count++
    return count
  }, [statusFilter, txnIdFilter, txnTypeFilter, entryFlow, isSettlement, fromDate, toDate])

  // Brief loading spinner on ledger change
  useEffect(() => {
    setIsLoading(true)
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 350)
    return () => clearTimeout(timer)
  }, [activeStatement.id, activeStatement.ledgerType])

  // Initial records based on active ledger
  const allLedgerEntries = useMemo(() => {
    if (isSettlement) {
      return DEFAULT_SETTLEMENT_LEDGER_ENTRIES
    }
    return DEFAULT_MAIN_LEDGER_ENTRIES
  }, [isSettlement])

  // Filter entries
  const filteredEntries = useMemo(() => {
    return allLedgerEntries.filter((row) => {
      // 1. Status Filter
      if (statusFilter !== 'All Statuses' && row.status !== statusFilter) {
        return false
      }

      // 2. Txn ID Filter
      if (txnIdFilter.trim()) {
        const queryTxn = txnIdFilter.trim().toLowerCase()
        if (!row.txnId.toLowerCase().includes(queryTxn)) {
          return false
        }
      }

      // 3. Transaction Type Filter (for Settlement Ledger)
      if (isSettlement && txnTypeFilter !== 'All Types') {
        if (row.txnTypeCategory !== txnTypeFilter) {
          return false
        }
      }

      // 4. Entry Flow Filter (for Main Ledger)
      if (!isSettlement) {
        if (entryFlow === 'credit' && !row.isCredit) {
          return false
        }
        if (entryFlow === 'debit' && row.isCredit) {
          return false
        }
      }

      // 5. Search Bar Filter
      const searchTerms = search.trim().toLowerCase()
      if (searchTerms) {
        const haystack = [
          row.name,
          row.mob,
          row.txnId,
          row.type,
          row.txnTypeCategory,
          row.description,
          row.remark,
          row.amount,
          row.status,
          row.opening,
          row.closing,
          row.processNote,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (!haystack.includes(searchTerms)) {
          return false
        }
      }

      return true
    })
  }, [allLedgerEntries, statusFilter, txnIdFilter, txnTypeFilter, entryFlow, isSettlement, search])

  // Calculate totals
  const totalCredits = useMemo(() => {
    return filteredEntries
      .filter((r) => r.isCredit)
      .reduce((sum, r) => {
        const val = parseFloat(String(r.credit).replace(/[^0-9.]/g, '')) || 0
        return sum + val
      }, 0)
  }, [filteredEntries])

  const totalDebits = useMemo(() => {
    return filteredEntries
      .filter((r) => !r.isCredit)
      .reduce((sum, r) => {
        const val = parseFloat(String(r.debit).replace(/[^0-9.]/g, '')) || 0
        return sum + val
      }, 0)
  }, [filteredEntries])

  // Pagination calculation
  const limit = parseInt(pageSize, 10) || 10
  const totalPages = Math.ceil(filteredEntries.length / limit) || 1
  const paginatedEntries = useMemo(() => {
    const start = (currentPage - 1) * limit
    return filteredEntries.slice(start, start + limit)
  }, [filteredEntries, currentPage, limit])

  // Filter actions
  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('All Statuses')
    setTxnIdFilter('')
    setTxnTypeFilter('All Types')
    setFromDate('2026-11-28')
    setToDate('2026-11-30')
    setEntryFlow('all')
    setCurrentPage(1)
    onShowToast?.('Filters reset')
  }

  const handleApplyFilters = () => {
    setIsFilterOpen(false)
    setCurrentPage(1)
    onShowToast?.('Filters applied')
  }

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text).then(
      () => onShowToast?.(`Copied ${label}: ${text}`),
      () => onShowToast?.(`Copied ${label}: ${text}`)
    )
  }

  const handleExportCsv = () => {
    if (filteredEntries.length === 0) {
      onShowToast?.('No statement entries to export')
      return
    }

    const headers = [
      'Date',
      'Name',
      'Mobile',
      'Transaction Type',
      'Transaction ID',
      'Amount',
      'Charge',
      'Description',
      'Remark',
      'Status',
      'Opening Balance',
      'Credit',
      'Debit',
      'Closing Balance',
    ]

    const rows = filteredEntries.map((row) => [
      row.timestamp,
      row.name,
      row.mob,
      row.type,
      row.txnId,
      row.amount,
      row.charge,
      row.description,
      row.remark || '',
      row.status,
      row.opening,
      row.credit,
      row.debit,
      row.closing,
    ])

    exportToCsv({
      filename: `${activeStatement.label.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    })
    onShowToast?.(`Exported ${filteredEntries.length} entries to CSV`)
  }

  return (
    <div className="space-y-6 relative">
      {/* Top Header Summary Component */}
      <LedgerHeader
        breadcrumbLabel={activeStatement.label}
        title={ledgerTitle}
        count={filteredEntries.length}
        isSettlement={isSettlement}
        totalCredits={totalCredits}
        totalDebits={totalDebits}
        onBackToDashboard={onBackToDashboard}
      />

      {/* Main Table Card */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm relative">
        {/* Controls Toolbar with Filter Popover */}
        <LedgerToolbar
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize)
            setCurrentPage(1)
          }}
          search={search}
          onSearchChange={(query) => {
            setSearch(query)
            setCurrentPage(1)
          }}
          isSettlement={isSettlement}
          onResetFilters={handleResetFilters}
          onExportCsv={handleExportCsv}
          filterRef={filterRef}
          isFilterOpen={isFilterOpen}
          onToggleFilter={() => setIsFilterOpen((prev) => !prev)}
          activeFiltersCount={activeFiltersCount}
        >
          <FloatingFilterPopover
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            txnIdFilter={txnIdFilter}
            onTxnIdChange={setTxnIdFilter}
            fromDate={fromDate}
            onFromDateChange={setFromDate}
            toDate={toDate}
            onToDateChange={setToDate}
            isSettlement={isSettlement}
            txnTypeFilter={txnTypeFilter}
            onTxnTypeChange={setTxnTypeFilter}
            entryFlow={entryFlow}
            onEntryFlowChange={setEntryFlow}
            onReset={handleResetFilters}
            onApply={handleApplyFilters}
          />
        </LedgerToolbar>

        {/* Ledger Table Component */}
        <LedgerTable
          entries={paginatedEntries}
          onCopy={copyToClipboard}
          isLoading={isLoading}
          isSettlement={isSettlement}
          emptyMessage={`No active ${activeStatement.label.toLowerCase()} entries found matching criteria`}
        />

        {/* Pagination Component */}
        {!isLoading && filteredEntries.length > 0 && (
          <LedgerPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={filteredEntries.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            isSettlement={isSettlement}
          />
        )}
      </div>
    </div>
  )
}
