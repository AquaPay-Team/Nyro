import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Edit3, Loader2, Lock } from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'
import { resolveActualPersonName } from '../utils/consentScripts'

/**
 * Step 7: Review & Final Submission with Edit Jump Links (respects lockedBeforeStep).
 */
export default function Step7ReviewSubmit({
  formData,
  onChange,
  lockedBeforeStep = 1,
  onJumpToStep,
  onSubmitted,
}) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const summarySections = [
    {
      step: 1,
      title: 'Step 1 · Basic Details (OTP Verified)',
      lines: [
        `Applicant: ${resolveActualPersonName(formData.aadhaarVerifiedName, formData.fullName) || '—'}`,
        `Mobile: +91 ${formData.phone || '—'} · Email: ${formData.email || '—'}`,
        `Business: ${formData.businessType || 'Sole Proprietorship'}`,
        `Address: ${formData.shopAddress || '—'}`,
      ],
    },
    {
      step: 2,
      title: 'Step 2 · Aadhaar Auth (DigiLocker)',
      lines: [
        formData.aadhaarVerified
          ? `Verified Name: ${formData.aadhaarVerifiedName || formData.fullName}`
          : 'Pending DigiLocker Verification',
        formData.aadhaarMasked
          ? `Masked Aadhaar: ${formData.aadhaarMasked}`
          : 'Aadhaar ID synced from DigiLocker',
      ],
    },
    {
      step: 3,
      title: 'Step 3 · PAN Verification',
      lines: [
        formData.panVerified
          ? `PAN: ${formData.panMasked || formData.panNumber} (${formData.panVerifiedName})`
          : formData.panNumber || 'Not Verified',
        formData.panVerified
          ? formData.panMatched
            ? 'Name Match: Verified against Aadhaar'
            : 'Name Match: Mismatch flagged'
          : 'Awaiting PAN verification',
      ],
    },
    {
      step: 4,
      title: 'Step 4 · Bank Account Details',
      lines: [
        formData.bankName
          ? `Bank: ${formData.bankName}`
          : 'Bank details pending',
        formData.ifscCode
          ? `A/C: ••••${String(formData.accountNumber || '').slice(-4) || '••••'} · IFSC: ${formData.ifscCode}`
          : 'Account verification pending',
      ],
    },
    {
      step: 5,
      title: 'Step 5 · Media & Live Video KYC',
      lines: [
        '1. Signatory Selfie: Uploaded',
        '2. Live Consent Video KYC: Uploaded',
        '3. Commercial Shop Photo: Uploaded',
      ],
    },
    {
      step: 6,
      title: 'Step 6 · Agreements & Consents',
      lines: [
        formData.agreedTerms
          ? `Accepted ${formData.agreementCode || 'NYRO-MERCHANT-MSA'} (v${formData.agreementVersion || '2026.1'})`
          : 'Agreement acceptance required before final submission',
      ],
    },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.agreedTerms) {
      toast.error('Please accept the agreements in Step 6 first.')
      return
    }
    setIsSubmitting(true)
    try {
      const res = await kycApi.submitKyc({
        confirm: true,
        notes: formData.notes || '',
      })
      toast.success('KYC verification submitted successfully!')
      onSubmitted?.(res?.referenceId)
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to submit KYC case.')
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 7: Review &amp; Submit KYC
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Review all verified details before sending your KYC application to compliance review.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {summarySections.map((sec) => {
          const isLocked = sec.step < lockedBeforeStep
          return (
            <div
              key={sec.step}
              className="rounded-xl border p-4 flex flex-col justify-between gap-2.5"
              style={{
                backgroundColor: 'var(--nyro-elevated)',
                borderColor: 'var(--nyro-border)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--nyro-text-primary)' }}>
                    {sec.title}
                  </h3>
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJumpToStep?.(sec.step)}
                      className="inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer"
                      style={{ color: 'var(--nyro-primary)' }}
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                <div className="mt-2 space-y-1 text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
                  {sec.lines.map((line, i) => (
                    <p key={i} className="truncate">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div>
        <label
          htmlFor="kyc-notes"
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--nyro-text-primary)' }}
        >
          Additional Reviewer Notes (Optional)
        </label>
        <textarea
          id="kyc-notes"
          rows={2}
          value={formData.notes || ''}
          onChange={(e) => onChange({ notes: e.target.value })}
          placeholder="Optional clarification for the compliance reviewer..."
          className="w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
          style={{
            backgroundColor: 'var(--nyro-surface)',
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
          }}
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={!formData.agreedTerms || isSubmitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          style={{ backgroundColor: 'var(--nyro-success)' }}
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{isSubmitting ? 'Submitting KYC...' : 'Submit Verification'}</span>
        </button>
      </div>
    </form>
  )
}
