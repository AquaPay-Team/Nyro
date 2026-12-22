import { useEffect } from 'react'

export default function ConfirmVerifyModal({
  isOpen,
  title,
  message,
  summaryTitle,
  summarySubtitle,
  confirmLabel = 'Verify',
  isSubmitting = false,
  error = '',
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
      onClick={() => {
        if (!isSubmitting) onClose?.()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-[18px] font-bold text-[#243C88] dark:text-blue-400 leading-snug">
            {title}
          </h3>
          <button
            type="button"
            disabled={isSubmitting}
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

        {error && (
          <p className="mt-3 text-[12px] font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 mt-5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="py-2.5 px-4 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-[#243C88] dark:text-inkPrimary transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm?.()}
            className="py-2.5 px-4 rounded-lg text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-80 flex items-center justify-center gap-2 btn-brand"
          >
            {isSubmitting && (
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
            <span>{isSubmitting ? 'Verifying...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}