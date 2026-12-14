import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Settings, X } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import { adminPortalService } from '../../../services/admin/adminPortalService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

const formatInr = (val) => `₹${Number(val || 0).toFixed(2)}`

/**
 * Admin Settlement T1 batch processing workspace (/admin/master/settlement-t1).
 */
export default function AdminSettlementT1Page() {
  const { showToast } = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [amountInput, setAmountInput] = useState('')
  const [remark, setRemark] = useState('')
  const [settlementDate, setSettlementDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [rowsPerPage, setRowsPerPage] = useState(25)
  const [page, setPage] = useState(1)
  const [inspectRow, setInspectRow] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    adminPortalService
      .getSettlementT1()
      .then((list) => {
        if (active) setRows(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (active) setRows([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const totalPages = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * rowsPerPage
  const visibleRows = rows.slice(startIndex, startIndex + rowsPerPage)

  const allSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedIds.includes(r.id))

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleRows.some((r) => r.id === id)))
    } else {
      const ids = visibleRows.map((r) => r.id)
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])))
    }
  }

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const handleApplyBatch = async () => {
    if (selectedIds.length === 0) {
      showToast('Select at least one retailer row to apply settlement.')
      return
    }
    const parsedOptional = amountInput.trim() ? Number(amountInput) : null
    if (parsedOptional !== null && (!Number.isFinite(parsedOptional) || parsedOptional <= 0)) {
      showToast('Enter a valid positive settlement amount.')
      return
    }

    try {
      await adminPortalService.applySettlementT1({
        retailerIds: selectedIds,
        amount: parsedOptional,
        remark: remark || `Batch settled on ${settlementDate}`,
        settlementDate,
      })

      setRows((prev) =>
        prev.map((row) => {
          if (!selectedIds.includes(row.id)) return row
          const delta =
            parsedOptional !== null
              ? Math.min(row.pendingAmount, parsedOptional)
              : row.pendingAmount
          const nextSettled = Number((row.settledAmount + delta).toFixed(2))
          const nextPending = Number(Math.max(0, row.pendingAmount - delta).toFixed(2))
          return {
            ...row,
            settledAmount: nextSettled,
            pendingAmount: nextPending,
            lastRemark: remark || `Batch settled on ${settlementDate}`,
          }
        }),
      )

      showToast(`Applied T+1 settlement to ${selectedIds.length} retailer(s).`)
      setAmountInput('')
      setSelectedIds([])
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to apply T+1 batch settlement.'))
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
          Home / Master / Settlement T1
        </p>
        <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
          Settlement T1
        </h1>
        <p className="text-[13px] text-inkMuted mt-0.5">
          Review pending retailer T+1 payouts and execute batch settlements.
        </p>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        {/* Batch Controls */}
        <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px] max-w-xs">
            <label className="sr-only" htmlFor="t1-amount">
              Settlement Amount (Optional)
            </label>
            <input
              id="t1-amount"
              type="number"
              min="0"
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="Settlement Amount (Optional)"
              className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-inkSecondary cursor-pointer px-2">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              aria-label="Select all retailers"
              className="w-4 h-4 rounded border-borderDefault accent-brand cursor-pointer"
            />
            <span>Select All</span>
          </label>

          <input
            type="text"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="Settlement Remark"
            className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary min-w-[180px]"
          />

          <input
            type="date"
            aria-label="Settlement Date"
            value={settlementDate}
            onChange={(e) => setSettlementDate(e.target.value)}
            className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
          />

          <button
            type="button"
            onClick={handleApplyBatch}
            className="h-9 px-5 rounded-lg text-xs font-semibold btn-brand cursor-pointer"
          >
            Apply
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-4 w-20">Status</th>
                <th className="py-3 px-4">RT Details</th>
                <th className="py-3 px-4">T+1 Settlement Amount</th>
                <th className="py-3 px-4">Settled Amount</th>
                <th className="py-3 px-4">Pending Settlement Amount</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[13px]">
              {loading && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-inkMuted">
                    Loading T+1 settlement batches...
                  </td>
                </tr>
              )}

              {!loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-inkMuted">
                    No pending T+1 settlement rows available from backend.
                  </td>
                </tr>
              )}

              {!loading && visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-subtle/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(row.id)}
                      onChange={() => toggleRow(row.id)}
                      aria-label={`Select ${row.name}`}
                      className="w-4 h-4 rounded border-borderDefault accent-brand cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-inkPrimary">
                      {row.name}{' '}
                      <span className="text-[11px] text-inkMuted tabular-nums">({row.id})</span>
                    </div>
                    <div className="text-[11px] text-inkMuted tabular-nums">{row.mobile}</div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums text-rose-600">
                    {formatInr(row.t1Amount)}
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums text-emerald-600">
                    {formatInr(row.settledAmount)}
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums text-rose-600">
                    {formatInr(row.pendingAmount)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => setInspectRow(row)}
                      aria-label={`Inspect settlement for ${row.name}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-inkPrimary cursor-pointer"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-3.5 border-t border-borderSubtle flex flex-wrap items-center justify-end gap-4 text-xs text-inkSecondary">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value))
                setPage(1)
              }}
              className="h-8 px-2 rounded-md border border-borderDefault bg-surface text-xs text-inkPrimary"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <span className="tabular-nums font-medium">
            {rows.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + rowsPerPage, rows.length)} of{' '}
            {rows.length}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {inspectRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
          onClick={() => setInspectRow(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
              <h3 className="text-[15px] font-bold text-inkPrimary">
                T+1 Ledger — {inspectRow.name}
              </h3>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="p-1 rounded-lg text-inkMuted hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <p className="flex justify-between">
                <span className="text-inkMuted">Retailer ID</span>
                <span className="font-semibold text-inkPrimary tabular-nums">{inspectRow.id}</span>
              </p>
              <p className="flex justify-between">
                <span className="text-inkMuted">T+1 Gross Amount</span>
                <span className="font-semibold text-inkPrimary tabular-nums">
                  {formatInr(inspectRow.t1Amount)}
                </span>
              </p>
              <p className="flex justify-between">
                <span className="text-inkMuted">Settled</span>
                <span className="font-semibold text-emerald-600 tabular-nums">
                  {formatInr(inspectRow.settledAmount)}
                </span>
              </p>
              <p className="flex justify-between">
                <span className="text-inkMuted">Pending</span>
                <span className="font-semibold text-rose-600 tabular-nums">
                  {formatInr(inspectRow.pendingAmount)}
                </span>
              </p>
              {inspectRow.lastRemark && (
                <p className="pt-2 border-t border-borderSubtle text-inkSecondary">
                  Last Remark: {inspectRow.lastRemark}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
