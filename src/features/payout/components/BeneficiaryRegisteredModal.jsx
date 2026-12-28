import { useEffect } from 'react'
import { CheckCircle2, Loader2, X } from 'lucide-react'

export default function BeneficiaryRegisteredModal({
  registered,
  isVerifying = false,
  verifyError = '',
  onVerify,
  onClose,
}) {
  useEffect(() => {
    if (!registered) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isVerifying) onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [registered, isVerifying, onClose])

  if (!registered) return null

  const detailRows = [
    { label: 'Account Number', value: registered.accountNumber || '—' },
    { label: 'Bank Name', value: registered.bankName || '—' },
    { label: 'Bene Code', value: registered.beneCode || '—', mono: true },
    { label: 'Beneficiary Name', value: registered.beneficiaryName || '—' },
    { label: 'Email', value: registered.email || '—' },
    { label: 'IFSC Code', value: registered.ifsc || '—', mono: true },
    { label: 'Mobile Number', value: registered.mobile || '—' },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
      onClick={() => {
        if (!isVerifying) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bene-registered-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h3
              id="bene-registered-title"
              className="text-[14.5px] font-bold text-emerald-700 dark:text-emerald-400 leading-snug truncate"
            >
              {registered.message || 'Beneficiary registered successfully'}
            </h3>
          </div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1 rounded-lg hover:bg-subtle transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-borderSubtle border-t border-b border-borderSubtle text-[13px]">
          {detailRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-inkMuted shrink-0">{row.label}</span>
              <span
                className={`font-semibold text-inkPrimary text-right break-all tabular-nums ${
                  row.mono ? 'font-mono text-[12.5px]' : ''
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {verifyError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400 leading-relaxed">
            {verifyError}
          </p>
        )}

        <button
          type="button"
          disabled={isVerifying}
          onClick={() => (onVerify ? onVerify(registered) : onClose?.())}
          className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-70 text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
        >
          {isVerifying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Verifying...
            </>
          ) : (
            'Close & Verify Account'
          )}
        </button>
      </div>
    </div>
  )
}