import { useEffect, useMemo, useState } from 'react'
import { exportToCsv } from '../../utils/formatters'
import { walletService } from '../../services/wallet/walletService'

export default function TransferReturnView({ onBackToDashboard, onShowToast }) {
  const [pageSize, setPageSize] = useState('10')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [entries, setEntries] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    walletService
      .getTransferReturns({ page: 1, limit: 100, search })
      .then((res) => {
        if (!active) return
        setEntries(Array.isArray(res?.items) ? res.items : [])
      })
      .catch(() => {
        if (!active) return
        setEntries([])
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [search])

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((row) => {
      if (statusFilter !== 'All' && String(row.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
        return false
      }
      if (!q) return true
      return [row.txnId, row.id, row.member, row.name, row.remark, row.type]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [entries, search, statusFilter])

  const limit = parseInt(pageSize, 10) || 10
  const visibleEntries = filteredEntries.slice(0, limit)

  const handleExport = () => {
    if (filteredEntries.length === 0) {
      onShowToast?.('No transfer return records to export')
      return
    }
    exportToCsv({
      filename: `transfer-return-report-${new Date().toISOString().slice(0, 10)}.csv`,
      headers: ['ID', 'Date', 'Member', 'Type', 'Amount', 'Remark', 'Status'],
      rows: filteredEntries.map((r) => [
        r.txnId || r.id || '—',
        r.date || r.timestamp || '—',
        r.member || r.name || '—',
        r.type || 'Transfer/Return',
        r.amount || '0.00',
        r.remark || '',
        r.status || 'Pending',
      ]),
    })
    onShowToast?.(`Exported ${filteredEntries.length} records to CSV`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 text-brand shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>Dashboard</span>
            </button>
            <span className="text-inkMuted">·</span>
            <span className="font-semibold text-brand">TR Report</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] font-bold tracking-tight text-inkPrimary">
              Transfer Return Report
            </h1>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-xs px-2.5 py-1 rounded-md bg-subtle hover:bg-surface border border-borderDefault text-inkSecondary hover:text-inkPrimary transition-colors flex items-center gap-1 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>Back to Overview</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[12.5px] text-inkSecondary">
          <svg className="w-3.5 h-3.5 text-[#E6552B] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>
            Support- <strong className="font-semibold text-inkPrimary tabular-nums">7777978257</strong>
          </span>
        </div>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-borderSubtle flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-inkSecondary">
              <label htmlFor="tr-page-size">Show</label>
              <select
                id="tr-page-size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value)}
                className="h-8 px-2 rounded-lg bg-subtle border border-borderDefault text-xs font-semibold text-inkPrimary focus:outline-none"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
              </select>
            </div>

            <div className="relative">
              <svg className="w-3.5 h-3.5 text-inkMuted absolute left-2.5 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                aria-label="Search transfer return records"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-8 pl-8 pr-3 w-40 sm:w-56 rounded-lg bg-subtle border border-borderDefault text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:bg-surface focus:border-brand"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setStatusFilter('All')
                setShowFilterMenu(false)
                onShowToast?.('Filters reset')
              }}
              className="h-8 px-3 rounded-lg border border-borderDefault bg-surface text-inkSecondary hover:text-inkPrimary text-xs font-medium hover:bg-subtle transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="h-8 px-3.5 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export</span>
            </button>
            <div className="relative">
              <button
                type="button"
                aria-expanded={showFilterMenu}
                onClick={() => setShowFilterMenu((v) => !v)}
                className="h-8 px-3 rounded-lg bg-[#0F1E3D] hover:bg-[#1A2E5A] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <span>Filter{statusFilter !== 'All' ? ` (${statusFilter})` : ''}</span>
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="7" y1="12" x2="17" y2="12" />
                  <line x1="10" y1="18" x2="14" y2="18" />
                </svg>
              </button>
              {showFilterMenu && (
                <div className="absolute right-0 mt-1.5 w-36 bg-surface border border-borderDefault rounded-xl shadow-lg p-1.5 z-20 space-y-0.5 text-xs">
                  {['All', 'Success', 'Pending'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st)
                        setShowFilterMenu(false)
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg cursor-pointer ${
                        statusFilter === st ? 'bg-brandTint text-brand font-semibold' : 'text-inkSecondary hover:bg-subtle'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-full bg-subtle border border-borderDefault flex items-center justify-center text-inkMuted mb-3">
              <svg className="w-6 h-6 animate-spin text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-[14px] font-semibold text-inkPrimary">Loading transactions...</p>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <p className="text-[14px] font-semibold text-inkPrimary">No transfer return records found</p>
            <p className="text-xs text-inkMuted mt-1">
              No active transfer return requests found in the current settlement cycle.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-subtle border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Remark</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {visibleEntries.map((row, idx) => (
                  <tr key={row.id || row.txnId || idx} className="hover:bg-subtle">
                    <td className="py-3 px-4 font-mono text-inkPrimary">{row.txnId || row.id || '—'}</td>
                    <td className="py-3 px-4 text-inkMuted tabular-nums">{row.date || row.timestamp || '—'}</td>
                    <td className="py-3 px-4 font-medium text-inkPrimary">{row.member || row.name || '—'}</td>
                    <td className="py-3 px-4 text-inkSecondary">{row.type || 'Transfer/Return'}</td>
                    <td className="py-3 px-4 text-inkMuted">{row.remark || '—'}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-inkPrimary">{row.amount || '—'}</td>
                    <td className="py-3 px-4 text-right font-semibold text-brand">{row.status || 'Pending'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
