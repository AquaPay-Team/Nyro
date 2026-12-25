import { useState, useMemo, useEffect, useRef } from 'react'
import { exportToCsv } from '../../utils/formatters'
import { transactionService } from '../../services/transactions/transactionService'
import { DEFAULT_STATEMENT } from './constants'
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
  const statementLabel =
    activeStatement.label ||
    activeStatement.title ||
    (isSettlement ? 'Settlement Ledger' : 'Main Ledger')
  const ledgerTitle = isSettlement
    ? 'Settlement Wallet Ledger'
    : 'Main Wallet Ledger'

  // Filter & Pagination States
  const [pageSize, setPageSize] = useState('10')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [txnIdFilter, setTxnIdFilter] = useState('')
  const [txnTypeFilter, setTxnTypeFilter] = useState('All Types')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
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
    if (fromDate || toDate) count++
    return count
  }, [statusFilter, txnIdFilter, txnTypeFilter, entryFlow, isSettlement, fromDate, toDate])

  const [remoteEntries, setRemoteEntries] = useState([])
  const [remoteTotal, setRemoteTotal] = useState(0)

  const limit = parseInt(pageSize, 10) || 10

  // Fetch ledger entries from backend / statement API on ledger/page/filter change
  useEffect(() => {
    let active = true
    setIsLoading(true)
    transactionService
      .listStatements({
        ledgerType: activeStatement.ledgerType || 'main',
        page: currentPage,
        limit,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        status: statusFilter !== 'All Statuses' ? statusFilter : undefined,
        search: (search || txnIdFilter).trim() || undefined,
      })
      .then((res) => {
        if (!active) return
        const items = Array.isArray(res?.items) ? res.items : []
        setRemoteEntries(items)
        const totalNum = Number(res?.total)
        setRemoteTotal(Number.isFinite(totalNum) && totalNum >= 0 ? totalNum : items.length)
      })
      .catch(() => {
        if (!active) return
        setRemoteEntries([])
        setRemoteTotal(0)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [
    activeStatement.id,
    activeStatement.ledgerType,
    currentPage,
    limit,
    fromDate,
    toDate,
    statusFilter,
    search,
    txnIdFilter,
  ])

  // Use live server-paginated ledger entries when available; fall back to session transactions only when empty
  const allLedgerEntries = useMemo(() => {
    if (remoteEntries.length > 0) {
      return remoteEntries
    }
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return []
    }
    return transactions.map((t, idx) => {
      const cleanAmt = String(t.amount || '0.00').replace(/^[+-]/, '')
      const isCredit = t.type === 'credit' || String(t.amount || '').startsWith('+')
      return {
        id: t.id || `stmt-custom-${idx}`,
        date: t.date || (t.timestamp ? String(t.timestamp).split(' ')[0] : ''),
        time: t.time || (t.timestamp ? String(t.timestamp).split(' ')[1] : ''),
        timestamp: t.timestamp || `${t.date || ''} ${t.time || ''}`.trim(),
        name: t.name || 'Merchant',
        mob: t.phone || '—',
        type: t.product || 'Transaction',
        txnTypeCategory: t.product || 'Transaction',
        txnId: t.txnId,
        amount: cleanAmt,
        charge: t.charge || '0.00',
        description: t.refNote || t.product || 'Ledger entry',
        remark: t.refNote || '',
        status: t.status || 'Success',
        opening: t.opening || '0.00',
        credit: isCredit ? `+ ${cleanAmt}` : '0',
        debit: isCredit ? '0' : `- ${cleanAmt}`,
        closing: String(t.closingBal || '0.00').replace(/[^0-9.,]/g, '') || '0.00',
        isCredit,
      }
    })
  }, [remoteEntries, transactions])

  // Filter entries including date range
  const filteredEntries = useMemo(() => {
    return allLedgerEntries.filter((row) => {
      if (statusFilter !== 'All Statuses' && row.status !== statusFilter) {
        return false
      }

      if (txnIdFilter.trim()) {
        const queryTxn = txnIdFilter.trim().toLowerCase()
        if (!String(row.txnId || '').toLowerCase().includes(queryTxn)) {
          return false
        }
      }

      if (isSettlement && txnTypeFilter !== 'All Types') {
        if (row.txnTypeCategory !== txnTypeFilter) {
          return false
        }
      }

      if (!isSettlement) {
        if (entryFlow === 'credit' && !row.isCredit) return false
        if (entryFlow === 'debit' && row.isCredit) return false
      }

      if ((fromDate || toDate) && row.date) {
        const parts = String(row.date).split('/')
        let rowDateObj = null
        if (parts.length === 3) {
          const day = parseInt(parts[0], 10)
          const month = parseInt(parts[1], 10)
          let year = parseInt(parts[2], 10)
          if (year < 100) year += 2000
          rowDateObj = new Date(year, month - 1, day)
        } else {
          const parsed = new Date(row.date)
          if (!isNaN(parsed.getTime())) rowDateObj = parsed
        }
        if (rowDateObj && !isNaN(rowDateObj.getTime())) {
          if (fromDate) {
            const fromObj = new Date(fromDate)
            fromObj.setHours(0, 0, 0, 0)
            if (!isNaN(fromObj.getTime()) && rowDateObj < fromObj) return false
          }
          if (toDate) {
            const toObj = new Date(toDate)
            toObj.setHours(23, 59, 59, 999)
            if (!isNaN(toObj.getTime()) && rowDateObj > toObj) return false
          }
        }
      }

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
  }, [allLedgerEntries, statusFilter, txnIdFilter, txnTypeFilter, entryFlow, isSettlement, fromDate, toDate, search])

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
  const isServerPaginated = remoteTotal > remoteEntries.length || currentPage > 1
  const displayTotalCount = isServerPaginated ? remoteTotal : filteredEntries.length
  const totalPages = Math.ceil(displayTotalCount / limit) || 1
  const paginatedEntries = useMemo(() => {
    if (isServerPaginated) return filteredEntries
    const start = (currentPage - 1) * limit
    return filteredEntries.slice(start, start + limit)
  }, [isServerPaginated, filteredEntries, currentPage, limit])

  // Filter actions
  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter('All Statuses')
    setTxnIdFilter('')
    setTxnTypeFilter('All Types')
    setFromDate('')
    setToDate('')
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
      filename: `${statementLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    })
    onShowToast?.(`Exported ${filteredEntries.length} entries to CSV`)
  }

  return (
    <div className="space-y-6 relative">
      {/* Top Header Summary Component */}
      <LedgerHeader
        breadcrumbLabel={statementLabel}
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
          emptyMessage={`No active ${statementLabel.toLowerCase()} entries found matching criteria`}
        />

        {/* Pagination Component */}
        {!isLoading && filteredEntries.length > 0 && (
          <LedgerPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={displayTotalCount}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            isSettlement={isSettlement}
          />
        )}
      </div>
    </div>
  )
}
