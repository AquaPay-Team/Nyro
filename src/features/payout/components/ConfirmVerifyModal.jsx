import { useState, useEffect } from 'react'

/**
 * Reusable confirmation modal with simulated verification spinner,
 * shared by Customer KYC verification and Bank Account verification.
 */
export default function ConfirmVerifyModal({
  isOpen,
  title,
  message,
  summaryTitle,
  summarySubtitle,
  confirmLabel = 'Verify',
  onClose,
  onConfirm,
}) {
  const [isVerifying, setIsVerifying] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setIsVerifying(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleConfirm = () => {
    setIsVerifying(true)
    setTimeout(() => {
      onConfirm?.()
      setIsVerifying(false)
    }, 550)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4">
      <div className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-[18px] font-bold text-[#243C88] dark:text-blue-400 leading-snug">
            {title}
          </h3>
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            aria-label="Close modal"
            className="text-inkMuted hover:text-inkPrimary p-1 rounded-lg hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50"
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

        {/* Message */}
        <p className="text-[13.5px] font-medium text-inkPrimary">{message}</p>

        {(summaryTitle || summarySubtitle) && (
          <div className="mt-3 rounded-xl bg-subtle/70 border border-borderSubtle px-3.5 py-2.5 text-[12px] text-inkSecondary space-y-0.5">
            {summaryTitle && (
              <div className="font-semibold text-inkPrimary">{summaryTitle}</div>
            )}
            {summarySubtitle && (
              <div className="tabular-nums">{summarySubtitle}</div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 mt-5">
          <button
            type="button"
            disabled={isVerifying}
            onClick={onClose}
            className="py-2.5 px-4 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-[#243C88] dark:text-inkPrimary transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isVerifying}
            onClick={handleConfirm}
            className="py-2.5 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-80 flex items-center justify-center gap-2"
          >
            {isVerifying && (
              <svg
                className="w-4 h-4 animate-spin text-white"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  className="opacity-90"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
            )}
            <span>{isVerifying ? 'Verifying...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
