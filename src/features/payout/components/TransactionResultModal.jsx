import { useEffect } from 'react'

export default function TransactionResultModal({
  isOpen,
  status = 'pending',
  title = 'Transaction Initiated',
  message = '',
  amount = null,
  details = [],
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const numericAmount = Number(amount)
  const formattedAmount =
    amount !== null && amount !== undefined && Number.isFinite(numericAmount)
      ? `₹${numericAmount.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : null

  const toneClass =
    status === 'success'
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
      : status === 'error'
        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/20'
        : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="nyro-modal-in bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-base font-bold shrink-0 ${toneClass}`}
            >
              {status === 'success' ? '✓' : status === 'error' ? '!' : '◷'}
            </span>
            <div>
              <h3 className="text-[16px] font-bold text-inkPrimary leading-snug">{title}</h3>
              {formattedAmount && (
                <p className="text-[20px] font-extrabold text-inkPrimary tabular-nums mt-0.5">
                  {formattedAmount}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {message && <p className="text-[12.5px] text-inkSecondary leading-relaxed">{message}</p>}

        {details.length > 0 && (
          <div className="rounded-xl border border-borderSubtle bg-subtle/60 divide-y divide-borderSubtle text-[12.5px]">
            {details.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-inkMuted shrink-0">{item.label}</span>
                <span className="font-semibold text-inkPrimary text-right break-all tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-borderSubtle flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-6 rounded-xl text-white text-[13px] font-semibold transition-all duration-150 active:scale-[0.98] shadow-sm shadow-[#2E489E]/20 cursor-pointer btn-brand"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}