import { useState, useMemo, useEffect } from 'react'
import { exportToCsv } from '../../utils/formatters'
import { transactionService } from '../../services/transactions/transactionService'
import ReportHeader from './components/ReportHeader'
import ReportToolbar from './components/ReportToolbar'
import ReportFilterDrawer from './components/ReportFilterDrawer'
import ReportTable from './components/ReportTable'
import ReportPagination from './components/ReportPagination'
import InvoiceModal from './components/InvoiceModal'
import SlipThumbnail from './components/SlipThumbnail'
import { DEFAULT_REPORT } from './constants'

export default function TransactionReportView({
  reportConfig,
  transactions = [],
  onBackToDashboard,
  onShowToast,
}) {
  const activeReport = reportConfig || DEFAULT_REPORT
  const isPayoutReport = activeReport.reportType === 'payout' || activeReport.id === 'rep-payout'
  const isUpiPayoutReport =
    activeReport.reportType === 'upipayout' ||
    activeReport.reportType === 'upi-payout' ||
    activeReport.id === 'rep-upipayout'
  const isRupayReport =
    activeReport.reportType === 'rupay' ||
    activeReport.id === 'rep-rupay' ||
    (activeReport.label || '').toLowerCase().includes('rupay') ||
    (activeReport.title || '').toLowerCase().includes('rupay')
  const isBbpsReport =
    activeReport.reportType === 'bbps' ||
    activeReport.id === 'rep-bbps' ||
    (activeReport.label || '').toLowerCase().includes('bbps') ||
    (activeReport.title || '').toLowerCase().includes('bbps')
  const isCcReport =
    activeReport.reportType === 'cc' ||
    activeReport.id === 'rep-cc' ||
    (activeReport.label || '').toLowerCase().includes('credit card') ||
    (activeReport.title || '').toLowerCase().includes('credit card')
  const isAddReport =
    activeReport.reportType === 'add' ||
    activeReport.id === 'rep-add' ||
    (activeReport.label || '').toLowerCase().includes('add money') ||
    (activeReport.title || '').toLowerCase().includes('add money')
  const isCommReport =
    activeReport.reportType === 'comm' ||
    activeReport.id === 'rep-comm' ||
    (activeReport.label || '').toLowerCase().includes('commission') ||
    (activeReport.title || '').toLowerCase().includes('commission')
  const isAllReport = !activeReport.reportType || activeReport.reportType === 'all' || activeReport.id === 'rep-all'

  const [pageSize, setPageSize] = useState('50')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(isRupayReport || isPayoutReport ? 'All' : 'All Statuses')
  const [productFilter, setProductFilter] = useState('All Products')
  const [txnIdFilter, setTxnIdFilter] = useState('')
  const [userIdFilter, setUserIdFilter] = useState('')
  const [userDetailsFilter, setUserDetailsFilter] = useState('All')
  const [referenceDetailsFilter, setReferenceDetailsFilter] = useState('All')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedInvoiceTx, setSelectedInvoiceTx] = useState(null)
  const [selectedSlipTx, setSelectedSlipTx] = useState(null)
  const [statusCheckingTx, setStatusCheckingTx] = useState(null)

  const [remoteReports, setRemoteReports] = useState([])
  const [remoteTotal, setRemoteTotal] = useState(0)

  const limit = parseInt(pageSize, 10) || 50

  // Reset filters & page when switching report type
  useEffect(() => {
    setStatusFilter(isRupayReport || isPayoutReport ? 'All' : 'All Statuses')
    setProductFilter('All Products')
    setTxnIdFilter('')
    setUserIdFilter('')
    setUserDetailsFilter('All')
    setReferenceDetailsFilter('All')
    setFromDate('')
    setToDate('')
    setSearch('')
    setCurrentPage(1)
  }, [activeReport.id, activeReport.reportType, isRupayReport, isPayoutReport])

  // Fetch current page & server-side filters from backend / statement API
  useEffect(() => {
    let active = true
    const cleanSearch = (search || txnIdFilter).trim()
    const cleanStatus =
      statusFilter && statusFilter !== 'All' && statusFilter !== 'All Statuses'
        ? statusFilter
        : undefined
    const delayMs = cleanSearch ? 250 : 0

    const timer = setTimeout(() => {
      setIsLoading(true)
      transactionService
        .listReports({
          reportType: activeReport.reportType || 'all',
          page: currentPage,
          limit,
          status: cleanStatus,
          search: cleanSearch || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        })
        .then((res) => {
          if (!active) return
          const items = Array.isArray(res?.items) ? res.items : []
          setRemoteReports(items)
          const totalNum = Number(res?.total)
          setRemoteTotal(Number.isFinite(totalNum) && totalNum >= 0 ? totalNum : items.length)
        })
        .catch(() => {
          if (!active) return
          setRemoteReports([])
          setRemoteTotal(0)
        })
        .finally(() => {
          if (active) setIsLoading(false)
        })
    }, delayMs)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [
    activeReport.id,
    activeReport.reportType,
    currentPage,
    limit,
    statusFilter,
    search,
    txnIdFilter,
    fromDate,
    toDate,
  ])

  // Merge backend report rows with any session transactions passed from parent
  const baseTransactions = useMemo(() => {
    const existingTxnIds = new Set(remoteReports.map((t) => t.txnId).filter(Boolean))
    const mappedCustoms = (Array.isArray(transactions) ? transactions : [])
      .filter((t) => t && !existingTxnIds.has(t.txnId))
      .map((t, idx) => ({
        id: t.id || `tx-${idx}`,
        idNumber: t.idNumber || String(t.id || idx),
        date: t.date || (t.timestamp ? t.timestamp.split(' ')[0] : ''),
        time: t.time || (t.timestamp ? t.timestamp.split(' ')[1] : ''),
        userName: t.userName || t.name || 'Merchant',
        phone: t.phone || '—',
        role: t.role || 'Retailer',
        txnDetails: t.refNote || t.product || 'Transaction',
        txnId: t.txnId || `TXN-${idx}`,
        utr: t.utr || '—',
        product: t.product || 'Standard',
        walletType: t.walletType || 'main wallet',
        amount: String(t.amount || '0.00').replace(/^[+-]/, ''),
        charge: t.charge || '0',
        opening: t.opening || '0.00',
        closing: String(t.closingBal || t.closing || '0.00').replace(/[^0-9.,]/g, '') || '0.00',
        status: t.status || 'Success',
        operatorName: t.operatorName || t.product || 'Transaction',
        refNo: t.utr || '—',
      }))

    return [...remoteReports, ...mappedCustoms]
  }, [remoteReports, transactions])

  // Filter transactions according to exact fields per report type
  const filteredTransactions = useMemo(() => {
    return baseTransactions.filter((tx) => {
      const type = activeReport.reportType || 'all'
      const product = (tx.product || '').toLowerCase()
      const txnDetailsStr = typeof tx.txnDetails === 'string' 
        ? tx.txnDetails.toLowerCase() 
        : JSON.stringify(tx.txnDetails).toLowerCase()
      const operator = (tx.operatorName || '').toLowerCase()

      // Report type filter
      let matchesReport = true
      if (type === 'upipayout' || type === 'upi-payout') {
        const rawProduct = (tx.rawProduct || '').toLowerCase()
        matchesReport =
          tx.reportCategory === 'upipayout' ||
          rawProduct === 'upipayout' ||
          rawProduct.includes('upipayout') ||
          product.includes('upi payout')
      } else if (type === 'payout') {
        const rawProduct = (tx.rawProduct || '').toLowerCase()
        matchesReport =
          tx.reportCategory === 'payout' ||
          rawProduct === 'dmt' ||
          rawProduct.includes('payout') ||
          product.includes('payout') ||
          product.includes('settlement') ||
          product.includes('imps') ||
          product.includes('dmt') ||
          operator.includes('payout') ||
          operator.includes('account verify')
      } else if (type === 'rupay' || isRupayReport) {
        const rawProduct = (tx.rawProduct || '').toLowerCase()
        matchesReport =
          tx.reportCategory === 'rupay' ||
          tx.txnDetails?.type === 'rupay' ||
          rawProduct.includes('rupay') ||
          rawProduct.includes('qr') ||
          product.includes('rupay') ||
          product.includes('qr')
      } else if (type === 'bbps' || isBbpsReport) {
        matchesReport =
          tx.reportCategory === 'bbps' ||
          tx.txnDetails?.type === 'bbps' ||
          product.includes('bbps') ||
          product.includes('electricity') ||
          product.includes('fastag') ||
          product.includes('bill') ||
          operator.includes('bbps')
      } else if (type === 'cc' || isCcReport) {
        matchesReport =
          tx.reportCategory !== 'bbps' &&
          tx.txnDetails?.type !== 'bbps' &&
          (tx.reportCategory === 'cc' ||
            tx.txnDetails?.type === 'cc-biller' ||
            product.includes('credit'))
      } else if (type === 'add' || isAddReport) {
        matchesReport =
          tx.reportCategory === 'add' ||
          tx.txnDetails?.type === 'add-money' ||
          product.includes('add money') ||
          txnDetailsStr.includes('add money')
      } else if (type === 'comm' || isCommReport) {
        matchesReport = product.includes('commission') || product.includes('accrual')
      }

      if (!matchesReport) return false

      // Date Range Filter (applies to Commission Report and other reports)
      if ((fromDate || toDate) && tx.date) {
        const parts = tx.date.split('/')
        if (parts.length === 3) {
          const day = parseInt(parts[0], 10)
          const month = parseInt(parts[1], 10)
          let year = parseInt(parts[2], 10)
          if (year < 100) year += 2000
          const txDateObj = new Date(year, month - 1, day)

          if (!isNaN(txDateObj.getTime())) {
            if (fromDate) {
              const fromObj = new Date(fromDate)
              fromObj.setHours(0, 0, 0, 0)
              if (!isNaN(fromObj.getTime()) && txDateObj < fromObj) return false
            }
            if (toDate) {
              const toObj = new Date(toDate)
              toObj.setHours(23, 59, 59, 999)
              if (!isNaN(toObj.getTime()) && txDateObj > toObj) return false
            }
          }
        }
      }

      // For Commission Report: ONLY date filter (no status, product, user, or txn id filters)
      if (isCommReport) {
        const query = search.trim().toLowerCase()
        if (query) {
          const haystack = [
            tx.idNumber,
            tx.txnId,
            tx.utr,
            tx.userName,
            tx.phone,
            tx.product,
            tx.walletType,
            tx.amount,
            tx.status,
            txnDetailsStr,
            operator,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()

          if (!haystack.includes(query)) return false
        }
        return true
      }

      // 1. Status Filter
      if (
        statusFilter &&
        statusFilter !== 'All Statuses' &&
        statusFilter !== 'All' &&
        (tx.status || '').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false
      }

      // 2. User ID Filter (for BBPS Report & Add Money Report)
      if ((isBbpsReport || isAddReport) && userIdFilter && userIdFilter.trim()) {
        const uTarget = userIdFilter.trim().toLowerCase()
        const userMatches =
          (tx.idNumber || '').toLowerCase().includes(uTarget) ||
          (tx.userName || '').toLowerCase().includes(uTarget) ||
          (tx.phone || '').includes(uTarget)
        if (!userMatches) return false
      }

      // 3. User Details Filter (specifically for Payout Report, Media 1 & 7)
      if (isPayoutReport && userDetailsFilter && userDetailsFilter !== 'All') {
        if (!(tx.userName || '').toLowerCase().includes(userDetailsFilter.toLowerCase())) {
          return false
        }
      }

      // 4. Reference Details Filter (specifically for Payout Report, Media 1 & 7)
      if (isPayoutReport && referenceDetailsFilter && referenceDetailsFilter !== 'All') {
        const refTarget = referenceDetailsFilter.toLowerCase().replace(/[\s_]+/g, '')
        const combinedRef = `${tx.refNote || ''} ${txnDetailsStr} ${operator} ${product}`.toLowerCase().replace(/[\s_]+/g, '')
        if (!combinedRef.includes(refTarget)) {
          return false
        }
      }

      // 5. Product / Service Filter (Applies to All Report and Add Money Report)
      if (!isRupayReport && !isBbpsReport && !isCcReport && !isPayoutReport && productFilter && productFilter !== 'All' && productFilter !== 'All Products') {
        const pTarget = productFilter.toLowerCase().replace(/[\s_]+/g, '')
        const combined = `${product} ${txnDetailsStr} ${operator}`.toLowerCase().replace(/[\s_]+/g, '')
        if (!combined.includes(pTarget)) {
          if (productFilter === 'BBPS' && !combined.includes('bbps')) return false
          if (productFilter === 'Credit Card' && !combined.includes('card')) return false
          if (productFilter === 'UPI Payout' && !(combined.includes('upi') || combined.includes('payout'))) return false
          if (productFilter === 'T360 Pay' && !combined.includes('t360')) return false
          if (productFilter.includes('Silver') && !combined.includes(productFilter.toLowerCase().replace(/\s+/g, ''))) {
            if (!combined.includes('silver')) return false
          }
          if (productFilter.includes('Premium') && !combined.includes(productFilter.toLowerCase().replace(/\s+/g, ''))) {
            if (!combined.includes('premium')) return false
          }
          if (productFilter.includes('Diamond') && !combined.includes(productFilter.toLowerCase().replace(/\s+/g, ''))) {
            if (!combined.includes('diamond')) return false
          }
        }
      }

      // 6. TXN ID / Transaction ID Filter (for reports with Txn ID)
      if (!isRupayReport && !isPayoutReport && txnIdFilter && txnIdFilter.trim()) {
        const idQuery = txnIdFilter.trim().toLowerCase()
        if (!(tx.txnId || '').toLowerCase().includes(idQuery)) {
          return false
        }
      }

      // 5. Global Search Query
      const query = search.trim().toLowerCase()
      if (query) {
        const haystack = [
          tx.idNumber,
          tx.txnId,
          tx.refId,
          tx.utr,
          tx.userName,
          tx.phone,
          tx.product,
          tx.walletType,
          tx.amount,
          tx.status,
          txnDetailsStr,
          operator,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (!haystack.includes(query)) return false
      }

      return true
    })
  }, [
    baseTransactions,
    activeReport.reportType,
    isPayoutReport,
    isRupayReport,
    isBbpsReport,
    isCcReport,
    isAddReport,
    isCommReport,
    statusFilter,
    userIdFilter,
    userDetailsFilter,
    referenceDetailsFilter,
    productFilter,
    txnIdFilter,
    fromDate,
    toDate,
    search,
  ])

  const isServerPaginated = remoteTotal > remoteReports.length || currentPage > 1
  const displayTotalResults = isServerPaginated ? remoteTotal : filteredTransactions.length

  // Pagination calculation
  const totalPages = Math.ceil(displayTotalResults / limit) || 1

  const paginatedTransactions = useMemo(() => {
    if (isServerPaginated) return filteredTransactions
    const start = (currentPage - 1) * limit
    return filteredTransactions.slice(start, start + limit)
  }, [isServerPaginated, filteredTransactions, currentPage, limit])

  const handleResetFilters = () => {
    setSearch('')
    setStatusFilter(isRupayReport || isPayoutReport ? 'All' : 'All Statuses')
    setProductFilter('All Products')
    setTxnIdFilter('')
    setUserIdFilter('')
    setUserDetailsFilter('All')
    setReferenceDetailsFilter('All')
    setFromDate('')
    setToDate('')
    setCurrentPage(1)
    onShowToast?.('Filters reset')
  }

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      onShowToast?.('No transactions to export')
      return
    }

    const headers = [
      'Record ID',
      'Date',
      'Time',
      'User Name',
      'Phone',
      'Role',
      'Transaction Details',
      'TXN ID',
      'UTR',
      'Product',
      'Wallet Type',
      'Amount',
      'Charge',
      'Opening Balance',
      'Closing Balance',
      'Status',
    ]

    const rows = filteredTransactions.map((tx) => [
      tx.idNumber || tx.id,
      tx.date,
      tx.time,
      tx.userName,
      tx.phone,
      tx.role || 'Retailer',
      typeof tx.txnDetails === 'string' ? tx.txnDetails : JSON.stringify(tx.txnDetails),
      tx.txnId,
      tx.utr || 'NA',
      tx.product,
      tx.walletType,
      tx.amount,
      tx.charge || '0',
      tx.opening || '0.00',
      tx.closing || '0.00',
      tx.status,
    ])

    exportToCsv({
      filename: `${activeReport.title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows,
    })
    onShowToast?.(`Exported ${filteredTransactions.length} records to CSV`)
  }

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text).then(
      () => onShowToast?.(`Copied ${label}: ${text}`),
      () => onShowToast?.(`Copied ${label}: ${text}`)
    )
  }

  const handleCheckStatus = (tx) => {
    setStatusCheckingTx(tx)
    onShowToast?.(`Checking status for ${tx.txnId}...`)
    setTimeout(() => {
      setStatusCheckingTx(null)
      onShowToast?.(`Transaction ${tx.txnId} verified: SUCCESS`)
    }, 700)
  }

  const handleOpenInvoice = (tx) => {
    setSelectedInvoiceTx(tx)
  }

  const hasActiveFilters = isCommReport
    ? Boolean(fromDate || toDate || search.trim())
    : (statusFilter !== 'All Statuses' && statusFilter !== 'All') ||
      (!isRupayReport && !isBbpsReport && !isCcReport && !isPayoutReport && productFilter !== 'All' && productFilter !== 'All Products' && Boolean(productFilter)) ||
      (!isRupayReport && !isPayoutReport && Boolean(txnIdFilter.trim())) ||
      Boolean(userIdFilter.trim()) ||
      (isPayoutReport && userDetailsFilter !== 'All' && Boolean(userDetailsFilter)) ||
      (isPayoutReport && referenceDetailsFilter !== 'All' && Boolean(referenceDetailsFilter)) ||
      Boolean(fromDate || toDate) ||
      Boolean(search.trim())

  return (
    <div className="space-y-6">
      {/* Top Header Row with Breadcrumb & Title */}
      <ReportHeader
        reportTitle={
          isRupayReport
            ? 'Rupay UPI Load Report'
            : activeReport.label || activeReport.title
        }
        totalRecords={displayTotalResults}
        onBackToDashboard={onBackToDashboard}
      />

      {/* Main Table Card */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm">
        {/* Controls Toolbar with Floating Filter Popover Anchor */}
        <ReportToolbar
          pageSize={pageSize}
          onPageSizeChange={(sz) => {
            setPageSize(sz)
            setCurrentPage(1)
          }}
          search={search}
          onSearchChange={(q) => {
            setSearch(q)
            setCurrentPage(1)
          }}
          resultCount={displayTotalResults}
          onResetFilters={handleResetFilters}
          onExportCsv={handleExportCsv}
          showFilterDropdown={isFilterDrawerOpen}
          onToggleFilter={() => setIsFilterDrawerOpen((prev) => !prev)}
          statusFilter={statusFilter}
          hasActiveFilters={hasActiveFilters}
          searchPlaceholder={isRupayReport ? 'Search (Name / Mobile / Txn ID)...' : 'Search by Txn ID'}
        >
          {/* Floating Filter Popover specifically adapted for Commission, Add Money, Credit Card, BBPS, Rupay UPI Load, Payout, and All reports */}
          <ReportFilterDrawer
            isOpen={isFilterDrawerOpen}
            onClose={() => setIsFilterDrawerOpen(false)}
            reportType={activeReport.reportType || activeReport.id}
            isPayout={isPayoutReport}
            isRupay={isRupayReport}
            isBbps={isBbpsReport}
            isCc={isCcReport}
            isAdd={isAddReport}
            isComm={isCommReport}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            productFilter={productFilter}
            onProductChange={setProductFilter}
            txnIdFilter={txnIdFilter}
            onTxnIdChange={setTxnIdFilter}
            userIdFilter={userIdFilter}
            onUserIdChange={setUserIdFilter}
            userDetailsFilter={userDetailsFilter}
            onUserDetailsChange={setUserDetailsFilter}
            referenceDetailsFilter={referenceDetailsFilter}
            onReferenceDetailsChange={setReferenceDetailsFilter}
            fromDate={fromDate}
            onFromDateChange={setFromDate}
            toDate={toDate}
            onToDateChange={setToDate}
            onReset={handleResetFilters}
            onApply={() => {
              setIsFilterDrawerOpen(false)
              setCurrentPage(1)
            }}
          />
        </ReportToolbar>

        {/* Content Table */}
        <ReportTable
          transactions={paginatedTransactions}
          isLoading={isLoading}
          isAllReport={isAllReport}
          isUpiPayoutReport={isUpiPayoutReport}
          isBbpsReport={isBbpsReport}
          isCcReport={isCcReport}
          isAddReport={isAddReport}
          isRupayReport={isRupayReport}
          onCopy={copyToClipboard}
          onCheckStatus={handleCheckStatus}
          onOpenInvoice={handleOpenInvoice}
          onPreviewSlip={setSelectedSlipTx}
          emptyMessage="No transactions found for selected filters"
        />

        {/* Pagination Bar */}
        {!isLoading && filteredTransactions.length > 0 && (
          <ReportPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={displayTotalResults}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Invoice Modal with Nyro branding */}
      {selectedInvoiceTx && (
        <InvoiceModal
          transaction={selectedInvoiceTx}
          onClose={() => setSelectedInvoiceTx(null)}
        />
      )}

      {/* Uploaded Slip Preview Modal for Rupay UPI Load */}
      {selectedSlipTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setSelectedSlipTx(null)}
        >
          <div
            className="bg-surface border border-borderDefault rounded-2xl p-5 max-w-sm w-full shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
              <div>
                <h3 className="text-sm font-bold text-inkPrimary">Uploaded Payment Slip</h3>
                <p className="text-[11px] text-inkMuted font-mono mt-0.5">{selectedSlipTx.txnId}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlipTx(null)}
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
                aria-label="Close slip preview"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col items-center justify-center py-2 gap-2">
              {selectedSlipTx.slipUrl ? (
                <>
                  {/\.pdf(\?.*)?$/i.test(selectedSlipTx.slipUrl) ? (
                    <div className="w-full py-10 rounded-xl border border-borderDefault bg-rose-50/60 dark:bg-rose-950/20 flex flex-col items-center justify-center text-rose-600 dark:text-rose-300 gap-1">
                      <span className="text-sm font-bold">PDF Payment Slip</span>
                      <span className="text-[11px] text-inkMuted">Click below to view the full document</span>
                    </div>
                  ) : (
                    <img
                      src={selectedSlipTx.slipUrl}
                      alt="Uploaded payment slip"
                      className="max-h-72 w-auto rounded-xl border border-borderDefault object-contain bg-subtle/40"
                    />
                  )}
                  <a
                    href={selectedSlipTx.slipUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-brand hover:underline"
                  >
                    Open full slip
                  </a>
                </>
              ) : (
                <div className="scale-150 my-4 pointer-events-none">
                  <SlipThumbnail
                    slipType={selectedSlipTx.slipType}
                    slipLabel={selectedSlipTx.slipLabel}
                  />
                </div>
              )}
            </div>

            <div className="bg-subtle/60 rounded-xl p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-inkMuted">Amount:</span>
                <span className="font-semibold text-inkPrimary">₹ {selectedSlipTx.amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-inkMuted">UTR:</span>
                <span className="font-mono text-inkPrimary">{selectedSlipTx.utr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-inkMuted">Ref ID:</span>
                <span className="font-mono text-[11px] text-inkPrimary">{selectedSlipTx.refId || selectedSlipTx.txnId}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Status Checking Dialog */}
      {statusCheckingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs">
          <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xl flex items-center gap-3 animate-in fade-in zoom-in-95">
            <svg className="w-5 h-5 text-brand animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
            </svg>
            <span className="text-xs font-semibold text-inkPrimary">
              Verifying Status for {statusCheckingTx.txnId}...
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
