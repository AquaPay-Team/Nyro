import React, { useEffect } from 'react'
import Icon from '../../../components/common/Icon'

export default function TransactionDetailModal({
  transaction,
  onClose,
  onCopy,
}) {
  useEffect(() => {
    if (!transaction) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [transaction, onClose])

  if (!transaction) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1E3D]/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="txn-detail-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0F1E3D] p-6 shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily:
            "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Top Brand Stripe */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#0F1E3D] via-[#2E489E] to-[#E6552B]" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Transaction Receipt
            </span>
            <h3 id="txn-detail-modal-title" className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {transaction.name || '—'}
            </h3>
            {transaction.refNote && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{transaction.refNote}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Close receipt"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Amount & Status Card */}
        <div className="my-5 p-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Amount</div>
            <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5">
              {transaction.amount}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              transaction.status === 'Success'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
            }`}
          >
            <span className={`size-1.5 rounded-full ${transaction.status === 'Success' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {transaction.status}
          </span>
        </div>

        {/* Key Value Breakdown */}
        <div className="space-y-2.5 text-[0.8125rem] border-t border-slate-100 dark:border-white/10 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
            <button
              type="button"
              onClick={(e) => onCopy?.(transaction.txnId, 'TXN ID', e)}
              className="font-mono font-semibold text-slate-900 dark:text-white hover:text-[#2E489E] dark:hover:text-blue-400 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{transaction.txnId}</span>
              <Icon name="copy" size={12} />
            </button>
          </div>

          {transaction.utr && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">UTR / Ref Note</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{transaction.utr}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Rail / Product</span>
            <span className="font-medium text-slate-900 dark:text-white">{transaction.product}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Timestamp</span>
            <span className="tabular-nums text-slate-700 dark:text-slate-300">{transaction.timestamp}</span>
          </div>

          {transaction.closingBal && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Closing Balance</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{transaction.closingBal}</span>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/10 flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) =>
              onCopy?.(
                `${transaction.name} | ${transaction.txnId} | ${transaction.amount} (${transaction.status})`,
                'Receipt',
                e
              )
            }
            className="flex-1 h-10 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Copy Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl bg-[#2E489E] hover:bg-[#233A7C] text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
