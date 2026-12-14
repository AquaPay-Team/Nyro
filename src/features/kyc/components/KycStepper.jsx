import { Check, Lock } from 'lucide-react'

export const KYC_STEP_LABELS = [
  { step: 1, title: 'Basic Details', subtitle: 'Profile & OTP' },
  { step: 2, title: 'Aadhaar Auth', subtitle: 'DigiLocker' },
  { step: 3, title: 'PAN Verify', subtitle: 'Tax Identity' },
  { step: 4, title: 'Bank Details', subtitle: 'Settlement Account' },
  { step: 5, title: 'Media & Video', subtitle: 'Live Check' },
  { step: 6, title: 'Agreements', subtitle: 'Merchant Terms' },
  { step: 7, title: 'Review & Submit', subtitle: 'Final Check' },
]

/**
 * 7-column desktop / 2-4 column mobile stepper with completion bar & lock support.
 */
export default function KycStepper({
  currentStep,
  completedSteps = [],
  lockedBeforeStep = 1,
  onSelectStep,
}) {
  const completedCount = completedSteps.length
  const progressPercent = Math.round((completedCount / KYC_STEP_LABELS.length) * 100)

  return (
    <div
      className="rounded-2xl border p-4 sm:p-5 space-y-4 shadow-xs"
      style={{
        backgroundColor: 'var(--nyro-surface)',
        borderColor: 'var(--nyro-border)',
      }}
    >
      {/* Top Progress Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--nyro-text-muted)' }}
          >
            Verification Progress
          </span>
          <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--nyro-text-primary)' }}>
            Step {currentStep} of {KYC_STEP_LABELS.length} ·{' '}
            <span className="tabular-nums" style={{ color: 'var(--nyro-primary)' }}>
              {progressPercent}% Completed
            </span>
          </div>
        </div>
        <div className="text-xs tabular-nums" style={{ color: 'var(--nyro-text-muted)' }}>
          {completedCount} / {KYC_STEP_LABELS.length} steps verified
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="w-full h-2 rounded-full overflow-hidden"
        style={{ backgroundColor: 'var(--nyro-elevated)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.max(progressPercent, currentStep === 1 ? 8 : progressPercent)}%`,
            background: 'linear-gradient(90deg, var(--nyro-primary) 0%, var(--nyro-accent) 100%)',
          }}
        />
      </div>

      {/* Responsive 7-Step Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {KYC_STEP_LABELS.map((item) => {
          const isCompleted = completedSteps.includes(item.step)
          const isCurrent = currentStep === item.step
          const isLocked = item.step < lockedBeforeStep
          const allPrevCompleted =
            item.step === 1 ||
            Array.from({ length: item.step - 1 }, (_, i) => i + 1).every((s) =>
              completedSteps.includes(s),
            )
          const isAccessible = !isLocked && (isCompleted || isCurrent || allPrevCompleted)

          return (
            <button
              key={item.step}
              type="button"
              disabled={!isAccessible}
              onClick={() => isAccessible && onSelectStep?.(item.step)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`group text-left p-2.5 rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)] ${
                isAccessible ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
              }`}
              style={{
                backgroundColor: isCurrent
                  ? 'var(--nyro-elevated)'
                  : 'var(--nyro-surface)',
                borderColor: isCurrent
                  ? 'var(--nyro-primary)'
                  : isCompleted
                    ? 'var(--nyro-success)'
                    : 'var(--nyro-border)',
              }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className="text-[11px] font-bold uppercase tabular-nums"
                  style={{
                    color: isCurrent
                      ? 'var(--nyro-primary)'
                      : isCompleted
                        ? 'var(--nyro-success)'
                        : 'var(--nyro-text-muted)',
                  }}
                >
                  Step {item.step}
                </span>

                {isLocked ? (
                  <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--nyro-text-muted)' }} />
                ) : isCompleted ? (
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: 'var(--nyro-success)' }}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                ) : null}
              </div>

              <div
                className="text-xs font-semibold truncate mt-1"
                style={{ color: 'var(--nyro-text-primary)' }}
              >
                {item.title}
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--nyro-text-muted)' }}>
                {item.subtitle}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
