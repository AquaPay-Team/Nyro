import { useState } from 'react'
import Icon from '../../components/common/Icon'
import { exportToCsv } from '../../utils/formatters'

export default function TransactionsTable({
  transactions = [],
  searchQuery,
  statusFilter,
  onStatusFilterChange,
  onShowToast,
}) {
  const [selectedTx, setSelectedTx] = useState(null)

  const txList = Array.isArray(transactions) ? transactions : []
  const query = (searchQuery || '').trim().toLowerCase()
  const filtered = txList.filter((tx) => {
    const matchesStatus = statusFilter === 'All' || tx.status === statusFilter
    const matchesSearch =
      !query ||
      tx.name?.toLowerCase().includes(query) ||
      (tx.refNote || '').toLowerCase().includes(query) ||
      tx.txnId?.toLowerCase().includes(query) ||
      tx.product?.toLowerCase().includes(query) ||
      tx.amount?.toLowerCase().includes(query)
    return matchesStatus && matchesSearch
  })

  const counts = {
    All: txList.length,
    Success: txList.filter((t) => t.status === 'Success').length,
    Pending: txList.filter((t) => t.status === 'Pending').length,
  }

  const copyText = (text, label = 'TXN ID', e) => {
    e?.stopPropagation()
    navigator.clipboard?.writeText(text).then(
      () => onShowToast(`Copied ${label}: ${text}`),
      () => {
        const tempInput = document.createElement('input')
        tempInput.value = text
        document.body.appendChild(tempInput)
        tempInput.select()
        document.execCommand('copy')
        document.body.removeChild(tempInput)
        onShowToast(`Copied ${label}: ${text}`)
      }
    )
  }

  const handleExportCsv = () => {
    const headers = ['Beneficiary', 'Reference', 'Timestamp', 'Transaction ID', 'UTR', 'Rail / Product', 'Amount', 'Status']
    const rows = filtered.map((t) => [
      t.name,
      t.refNote || '',
      t.timestamp,
      t.txnId,
      t.utr || '',
      t.product,
      t.amount,
      t.status,
    ])
    exportToCsv({ filename: 'nyro-transactions.csv', headers, rows })
    onShowToast(`Exported ${filtered.length} transactions to CSV`)
  }

  return (
    <>
      <section
        aria-label="Recent Transactions"
        className="bg-surface border border-gray-200 dark:border-white/10 rounded-2xl shadow-xs overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-inkPrimary">
                Recent Transactions
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Ledger
              </span>
            </div>
            <p className="text-[0.8125rem] text-inkMuted mt-0.5">
              Click any row to view receipt &amp; UTR settlement details
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter Pills with Counts */}
            <div className="inline-flex items-center bg-subtle p-1 rounded-xl border border-gray-200 dark:border-white/10 text-xs">
              {['All', 'Success', 'Pending'].map((status) => {
                const active = statusFilter === status
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onStatusFilterChange(status)}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-surface text-inkPrimary shadow-xs border border-gray-200 dark:border-white/15'
                        : 'text-inkSecondary hover:text-inkPrimary hover:bg-surface/60'
                    }`}
                  >
                    <span>{status}</span>
                    <span
                      className={`text-[11px] font-mono px-1.5 rounded-md ${
                        active
                          ? 'bg-subtle text-inkPrimary'
                          : 'text-inkMuted'
                      }`}
                    >
                      {counts[status]}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-subtle hover:bg-surface hover:border-gray-300 dark:hover:border-white/20 hover:shadow-xs px-3 py-1.5 text-xs font-semibold text-inkPrimary transition-all cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-inkSecondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Table Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/50 border-b border-gray-200/80 dark:border-white/10 text-xs font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-5 sm:px-6">Beneficiary / Reference</th>
                <th className="py-3 px-5 sm:px-6">Transaction ID / UTR</th>
                <th className="py-3 px-5 sm:px-6">Rail / Product</th>
                <th className="py-3 px-5 sm:px-6 text-right">Amount (INR)</th>
                <th className="py-3 px-5 sm:px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/80 dark:divide-white/10 text-sm">
              {filtered.map((tx) => {
                const isCredit = tx.type === 'credit' || String(tx.amount).startsWith('+')

                return (
                  <tr
                    key={tx.id || tx.txnId}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-gray-100/80 dark:hover:bg-white/[0.04] hover:shadow-[inset_3px_0_0_0_#2E489E] transition-all duration-150 cursor-pointer group"
                  >
                    {/* Beneficiary, Reference & Timestamp */}
                    <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div
                          className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isCredit
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-subtle text-inkSecondary'
                          }`}
                        >
                          <Icon name={isCredit ? 'dn' : 'up'} size={15} strokeWidth={2.2} />
                        </div>
                        <div>
                          <div className="font-semibold text-inkPrimary group-hover:text-[#2E489E] dark:group-hover:text-[#8BAFF7] transition-colors">
                            {tx.name}
                          </div>
                          <div className="text-xs text-inkMuted flex items-center gap-1.5 tabular-nums">
                            {tx.refNote && <span>{tx.refNote}</span>}
                            {tx.refNote && <span>·</span>}
                            <span>{tx.timestamp}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Copyable Transaction ID + UTR */}
                    <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => copyText(tx.txnId, 'TXN ID', e)}
                        title="Click to copy TXN ID"
                        className="inline-flex items-center gap-1.5 font-mono text-[0.8125rem] font-semibold text-inkPrimary hover:text-[#2E489E] dark:hover:text-[#8BAFF7] transition-colors cursor-pointer"
                      >
                        <span>{tx.txnId}</span>
                        <Icon
                          name="copy"
                          size={12}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-inkMuted"
                        />
                      </button>
                      {tx.utr && (
                        <div className="text-xs font-mono text-inkMuted mt-0.5">
                          {tx.utr}
                        </div>
                      )}
                    </td>

                    {/* Rail / Product Pill */}
                    <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-lg bg-subtle px-2.5 py-1 text-xs font-medium text-inkSecondary">
                        {tx.product}
                      </span>
                    </td>

                    {/* Right-Aligned Amount + Closing Balance */}
                    <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap text-right tabular-nums">
                      <div
                        className={`font-bold ${
                          isCredit
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-inkPrimary'
                        }`}
                      >
                        {tx.amount}
                      </div>
                      {tx.closingBal && (
                        <div className="text-xs text-inkMuted font-medium mt-0.5">
                          Bal: {tx.closingBal}
                        </div>
                      )}
                    </td>

                    {/* Status Pill + Receipt Chevron */}
                    <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        {tx.status === 'Success' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            <span className="size-1.5 rounded-full bg-amber-500" />
                            Pending
                          </span>
                        )}
                        <Icon
                          name="right"
                          size={14}
                          className="text-inkMuted group-hover:text-inkPrimary group-hover:translate-x-0.5 transition-all"
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Empty Filter State */}
        {filtered.length === 0 && (
          <div className="px-6 py-10 text-center text-sm text-inkMuted">
            No transactions matching your current filter or search query.
          </div>
        )}
      </section>

      {/* Interactive Transaction Receipt Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E3D]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-borderDefault bg-surface p-6 shadow-2xl relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#0F1E3D] via-[#2E489E] to-[#E6552B]" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-inkMuted">
                  Transaction Receipt
                </span>
                <h3 className="text-lg font-bold text-inkPrimary mt-0.5">
                  {selectedTx.name}
                </h3>
                {selectedTx.refNote && (
                  <p className="text-xs text-inkMuted">{selectedTx.refNote}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
                aria-label="Close receipt"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="my-5 p-4 rounded-xl bg-subtle/60 border border-borderDefault flex items-center justify-between">
              <div>
                <div className="text-xs text-inkMuted font-medium">Amount</div>
                <div className="text-2xl font-extrabold tabular-nums text-inkPrimary mt-0.5">
                  {selectedTx.amount}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  selectedTx.status === 'Success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                }`}
              >
                <span className={`size-1.5 rounded-full ${selectedTx.status === 'Success' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {selectedTx.status}
              </span>
            </div>

            <div className="space-y-2.5 text-[0.8125rem] border-t border-borderDefault/70 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-inkMuted">Transaction ID</span>
                <button
                  type="button"
                  onClick={(e) => copyText(selectedTx.txnId, 'TXN ID', e)}
                  className="font-mono font-semibold text-inkPrimary hover:text-brand inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{selectedTx.txnId}</span>
                  <Icon name="copy" size={12} />
                </button>
              </div>
              {selectedTx.utr && (
                <div className="flex items-center justify-between">
                  <span className="text-inkMuted">UTR / RRN</span>
                  <span className="font-mono text-inkSecondary">{selectedTx.utr}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-inkMuted">Rail / Product</span>
                <span className="font-medium text-inkPrimary">{selectedTx.product}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-inkMuted">Timestamp</span>
                <span className="tabular-nums text-inkSecondary">{selectedTx.timestamp}</span>
              </div>
              {selectedTx.closingBal && (
                <div className="flex items-center justify-between">
                  <span className="text-inkMuted">Closing Balance</span>
                  <span className="font-semibold tabular-nums text-inkPrimary">{selectedTx.closingBal}</span>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-borderDefault/70 flex items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => copyText(`${selectedTx.name} | ${selectedTx.txnId} | ${selectedTx.amount} (${selectedTx.status})`, 'Receipt', e)}
                className="flex-1 h-10 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-sm font-semibold text-inkPrimary transition-colors cursor-pointer"
              >
                Copy Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="flex-1 h-10 rounded-xl bg-[#0F1E3D] hover:bg-[#192F5E] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
