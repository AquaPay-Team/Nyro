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
    { label: 'Beneficiary Name', value: registered.beneficiaryName || '—' },
    { label: 'Bank Name', value: registered.bankName || '—' },
    { label: 'Account Number', value: registered.accountNumber || '—', mono: true },
    { label: 'IFSC Code', value: registered.ifsc || '—', mono: true },
    { label: 'Bene Code', value: registered.beneCode || '—', mono: true },
    { label: 'Mobile Number', value: registered.mobile || '—' },
    { label: 'Email', value: registered.email || '—' },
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
        className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-borderSubtle">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F1E3D]/8 dark:bg-white/10 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-[#0F1E3D] dark:text-white" />
            </div>
            <div className="min-w-0">
              <h3
                id="bene-registered-title"
                className="text-[15px] font-semibold text-inkPrimary leading-snug truncate"
              >
                {registered.message || 'Beneficiary Registered'}
              </h3>
              <p className="text-[12px] text-inkMuted mt-0.5">
                Review details below to verify the account
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Details */}
        <div className="px-6 py-4 space-y-4">
          <div className="divide-y divide-borderSubtle rounded-xl bg-subtle/40 px-4 text-[13px]">
            {detailRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-inkMuted shrink-0">{row.label}</span>
                <span
                  className={`font-medium text-inkPrimary text-right break-all tabular-nums ${
                    row.mono ? 'font-mono text-[12.5px]' : ''
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {verifyError && (
            <p className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400 leading-relaxed">
              {verifyError}
            </p>
          )}

          {/* Action */}
          <button
            type="button"
            disabled={isVerifying}
            onClick={() => (onVerify ? onVerify(registered) : onClose?.())}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0F1E3D] hover:bg-[#162a54] dark:bg-white dark:hover:bg-neutral-100 dark:text-[#0F1E3D] disabled:opacity-70 text-white text-[13px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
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
    </div>
  )
}