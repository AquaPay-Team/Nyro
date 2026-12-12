import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, CreditCard, Loader2 } from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'
import { resolveActualPersonName } from '../utils/consentScripts'

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/

/**
 * Step 3: PAN Verification with regex check, live NSDL check (180s), & Aadhaar name-match check.
 */
export default function Step3PanVerification({ formData, onChange, onStepComplete }) {
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')
  const expectedAadhaarName = resolveActualPersonName(formData.aadhaarVerifiedName, formData.fullName)

  const handleVerifyPan = async (e) => {
    e.preventDefault()
    const cleanPan = String(formData.panNumber || '').trim().toUpperCase()
    if (!PAN_REGEX.test(cleanPan)) {
      setError('Enter a valid 10-character PAN (e.g. ABCDE1234F).')
      return
    }

    setError('')
    setIsVerifying(true)
    try {
      const res = await kycApi.verifyPan({ panNumber: cleanPan, consent: true })
      const verifiedName = res?.verifiedName || expectedAadhaarName || 'Verified Applicant'
      const maskedPan = res?.maskedPan || res?.maskedIdentifier || `••••••${cleanPan.slice(-4)}`
      const nameMatchesAadhaar = res?.matched !== false

      onChange({
        panNumber: cleanPan,
        panVerified: Boolean(res?.verified !== false && nameMatchesAadhaar),
        panVerifiedName: verifiedName,
        panMasked: maskedPan,
        panMatched: nameMatchesAadhaar,
      })

      if (!nameMatchesAadhaar) {
        const msg = `PAN name mismatch: PAN registered to "${verifiedName}" does not match Aadhaar name "${expectedAadhaarName}".`
        setError(msg)
        toast.error(msg)
        return
      }

      toast.success(`PAN verified & matched with Aadhaar (${maskedPan}).`)
      onStepComplete?.(3, false)
    } catch (err) {
      const { message, code } = parseApiError(err, 'PAN verification failed.')
      if (code === 'PAN_ALREADY_VERIFIED') {
        try {
          const statusRes = await kycApi.getStatus()
          const panInfo = statusRes?.pan || statusRes?.data?.pan || {}
          onChange({
            panNumber: cleanPan,
            panVerified: true,
            panVerifiedName: panInfo.verifiedName || expectedAadhaarName,
            panMasked: panInfo.maskedIdentifier || `••••••${cleanPan.slice(-4)}`,
            panMatched: true,
          })
          onStepComplete?.(3, false)
          toast.success('PAN verification restored from your KYC record.')
          return
        } catch {
          // Fall through to normal error display if status fetch fails
        }
      }
      const displayMessage = code && code !== 'ERR_BAD_REQUEST' && code !== 'ERR_BAD_RESPONSE'
        ? `${message} [${code}]`
        : message
      setError(displayMessage)
      toast.error(message)
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <form onSubmit={handleVerifyPan} className="space-y-5 max-w-xl">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 3: PAN Verification
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Verify your 10-character Permanent Account Number and match against your Aadhaar identity.
        </p>
      </div>

      {expectedAadhaarName && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-muted)',
          }}
        >
          <span>Verified Aadhaar Name to match:</span>
          <strong style={{ color: 'var(--nyro-text-primary)' }}>{expectedAadhaarName}</strong>
        </div>
      )}

      <div>
        <label
          htmlFor="kyc-panNumber"
          className="block text-xs font-semibold mb-1.5"
          style={{ color: 'var(--nyro-text-primary)' }}
        >
          PAN Number
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <CreditCard
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--nyro-text-muted)' }}
            />
            <input
              id="kyc-panNumber"
              type="text"
              maxLength={10}
              value={formData.panNumber || ''}
              onChange={(e) => {
                onChange({
                  panNumber: e.target.value.toUpperCase(),
                  panVerified: false,
                })
                setError('')
              }}
              placeholder="ABCDE1234F"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)]"
              style={{
                backgroundColor: 'var(--nyro-surface)',
                borderColor: error ? 'var(--nyro-danger)' : 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--nyro-primary)' }}
          >
            {isVerifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isVerifying ? 'Verifying PAN...' : 'Verify PAN'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
          style={{
            borderColor: 'var(--nyro-danger)',
            color: 'var(--nyro-danger)',
            backgroundColor: 'var(--nyro-elevated)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {formData.panVerified && formData.panMatched && (
        <div
          className="rounded-xl border p-4 flex items-center gap-3"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-success)',
          }}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--nyro-success)' }} />
          <div className="text-xs">
            <div className="font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
              PAN Verified &amp; Name Matched ({formData.panMasked})
            </div>
            <div className="mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
              Registered Name: <strong style={{ color: 'var(--nyro-text-primary)' }}>{formData.panVerifiedName}</strong>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}
