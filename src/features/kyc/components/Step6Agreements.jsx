import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, FileText, Loader2 } from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'

/**
 * Step 6: Merchant Agreements & Consents (manages its own Prev / Next footer).
 */
export default function Step6Agreements({
  formData,
  onChange,
  onPrev,
  onNext,
  onStepComplete,
}) {
  const [agreement, setAgreement] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAccepting, setIsAccepting] = useState(false)

  useEffect(() => {
    let active = true
    kycApi
      .getAgreement()
      .then((res) => {
        if (active) {
          setAgreement(res)
          if (res?.agreementCode || res?.agreementVersion) {
            onChange({
              agreementCode: res.agreementCode || 'NYRO-MERCHANT-MSA',
              agreementVersion: res.agreementVersion || '2026.1',
            })
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const allChecked =
    Boolean(formData.agreedTerms) &&
    Boolean(formData.agreedDataProcessing) &&
    Boolean(formData.agreedCreditCheck)

  const handleAcceptAndContinue = async () => {
    if (!allChecked) {
      toast.error('Please accept all 3 compliance consents before continuing.')
      return
    }
    setIsAccepting(true)
    try {
      await kycApi.acceptAgreement({
        accepted: true,
        agreementCode: formData.agreementCode || agreement?.agreementCode || 'NYRO-MERCHANT-MSA',
        agreementVersion: formData.agreementVersion || agreement?.agreementVersion || '2026.1',
      })
      onStepComplete?.(6, true)
      toast.success('Merchant agreement accepted.')
      onNext?.()
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to record agreement acceptance.')
      toast.error(message)
    } finally {
      setIsAccepting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 6: Agreements &amp; Regulatory Consent
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Review and accept NYRO merchant onboarding terms ({formData.agreementCode} · v{formData.agreementVersion}).
        </p>
      </div>

      {isLoading ? (
        <div className="py-6 flex items-center gap-2 text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading merchant agreement...</span>
        </div>
      ) : (
        <div
          className="rounded-xl border p-4 text-xs leading-relaxed space-y-2"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-muted)',
          }}
        >
          <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
            <FileText className="w-4 h-4" style={{ color: 'var(--nyro-accent)' }} />
            <span>{agreement?.title || 'NYRO Merchant Onboarding & RBI Compliance Agreement'}</span>
          </div>
          <p>{agreement?.content}</p>
        </div>
      )}

      <div className="space-y-3">
        {[
          {
            key: 'agreedTerms',
            label: 'I accept the Master Merchant Service Agreement (Terms & Conditions).',
          },
          {
            key: 'agreedDataProcessing',
            label: 'I authorize KYC data processing (Aadhaar, PAN, Bank & Media verification).',
          },
          {
            key: 'agreedCreditCheck',
            label: 'I consent to regulatory & risk compliance checks required under RBI Master Directions.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer text-xs"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: formData[item.key] ? 'var(--nyro-primary)' : 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(formData[item.key])}
              onChange={(e) => onChange({ [item.key]: e.target.checked })}
              className="mt-0.5 size-4 accent-[var(--nyro-primary)]"
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>

      {/* Step 6 Internal Footer */}
      <div
        className="flex items-center justify-between pt-4 border-t"
        style={{ borderColor: 'var(--nyro-border)' }}
      >
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
          style={{
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
            backgroundColor: 'var(--nyro-surface)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          disabled={!allChecked || isAccepting}
          onClick={handleAcceptAndContinue}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--nyro-primary)' }}
        >
          {isAccepting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{isAccepting ? 'Saving Consent...' : 'Accept & Review'}</span>
          {!isAccepting && <ArrowRight className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
