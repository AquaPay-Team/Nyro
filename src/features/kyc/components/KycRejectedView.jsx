import { AlertOctagon, RotateCcw } from 'lucide-react'

/**
 * Rejected KYC view showing admin rejection reason + Restart KYC (From Step 5) button.
 */
export default function KycRejectedView({ rejectionReason, isRestarting, onRestart }) {
  return (
    <div
      className="rounded-2xl border p-6 sm:p-8 max-w-2xl mx-auto space-y-5 shadow-xs"
      style={{
        backgroundColor: 'var(--nyro-surface)',
        borderColor: 'var(--nyro-danger)',
      }}
    >
      <div className="flex items-start gap-3.5">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
          style={{ backgroundColor: 'var(--nyro-danger)' }}
        >
          <AlertOctagon className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold" style={{ color: 'var(--nyro-danger)' }}>
            KYC Verification Rejected
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--nyro-text-muted)' }}>
            Steps 1–4 (Identity, Aadhaar, PAN &amp; Bank Details) remain verified. Re-upload your verification media from Step 5 to resubmit.
          </p>
        </div>
      </div>

      <div
        className="rounded-xl border p-4 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--nyro-elevated)',
          borderColor: 'var(--nyro-border)',
          color: 'var(--nyro-text-primary)',
        }}
      >
        <strong className="block mb-1 uppercase tracking-wider text-[11px]" style={{ color: 'var(--nyro-danger)' }}>
          Compliance Rejection Reason
        </strong>
        <span>
          {rejectionReason ||
            'Uploaded verification media or premises photos did not pass review. Please restart from Step 5.'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          disabled={isRestarting}
          onClick={onRestart}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--nyro-primary)' }}
        >
          <RotateCcw className="w-4 h-4" />
          <span>{isRestarting ? 'Restarting...' : 'Restart KYC (From Step 5)'}</span>
        </button>
      </div>
    </div>
  )
}
