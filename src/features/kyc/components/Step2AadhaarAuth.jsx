import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, ExternalLink, Loader2, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react'
import { useAadhaarSession } from '../hooks/useAadhaarSession'
import { isSafeUrl } from '../../../utils/formatters'
import { isSyntheticPlaceholderName, resolveActualPersonName } from '../utils/consentScripts'

/**
 * Step 2: DigiLocker Aadhaar Authentication.
 */
export default function Step2AadhaarAuth({ formData, onChange, onStepComplete }) {
  const [consent, setConsent] = useState(Boolean(formData.aadhaarVerified))
  const aadhaar = useAadhaarSession({
    initialVerified: Boolean(formData.aadhaarVerified),
    initialName: formData.aadhaarVerifiedName || '',
    initialSessionId: formData.aadhaarSessionId || '',
  })

  const applyVerifiedResult = useCallback(
    (result) => {
      if (!result?.verified) return
      const hasRealAadhaarName = Boolean(result.name && !isSyntheticPlaceholderName(result.name))
      const resolvedName = resolveActualPersonName(result.name, formData.fullName)
      onChange({
        aadhaarVerified: true,
        aadhaarVerifiedName: hasRealAadhaarName ? result.name : resolvedName,
        aadhaarMasked: result.maskedAadhaar || formData.aadhaarMasked || '',
        ...(hasRealAadhaarName ? { fullName: result.name } : {}),
      })
      onStepComplete?.(2, false)
    },
    [formData.aadhaarMasked, formData.fullName, onChange, onStepComplete],
  )

  const handleLaunch = async () => {
    if (!consent) return
    const res = await aadhaar.initiate({ consent: true })
    if (res?.sessionId) {
      onChange({ aadhaarSessionId: res.sessionId })
    }
  }

  const handleCheckStatus = async () => {
    const result = await aadhaar.checkStatus()
    applyVerifiedResult(result)
  }

  useEffect(() => {
    if (formData.aadhaarVerified || aadhaar.status === 'verified') return undefined

    let active = true
    const syncStatusSilently = async () => {
      const result = await aadhaar.checkStatus({ silent: true })
      if (active && result?.verified) {
        applyVerifiedResult(result)
      }
    }

    const onFocus = () => {
      syncStatusSilently()
    }
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncStatusSilently()
      }
    }
    const onMessage = (event) => {
      if (event?.data?.type === 'DIGILOCKER_COMPLETED') {
        syncStatusSilently()
      }
    }

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('message', onMessage)

    const pollTimer =
      aadhaar.status === 'initiated' ? window.setInterval(syncStatusSilently, 3000) : null

    return () => {
      active = false
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('message', onMessage)
      if (pollTimer) {
        window.clearInterval(pollTimer)
      }
    }
  }, [aadhaar.checkStatus, aadhaar.status, applyVerifiedResult, formData.aadhaarVerified])

  const handleReset = async () => {
    await aadhaar.reset()
    onChange({
      aadhaarVerified: false,
      aadhaarVerifiedName: '',
      aadhaarSessionId: '',
    })
  }

  return (
    <div className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 2: Aadhaar Authentication (DigiLocker)
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Verify your Aadhaar identity securely through UIDAI-authorized DigiLocker session.
        </p>
      </div>

      {aadhaar.status === 'verified' || formData.aadhaarVerified ? (
        <div
          className="rounded-2xl border p-5 space-y-3"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-success)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0" style={{ color: 'var(--nyro-success)' }} />
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
                  Aadhaar Identity Verified
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
                  Verified Aadhaar Name (synced to your KYC application):{' '}
                  <strong style={{ color: 'var(--nyro-text-primary)' }}>
                    {resolveActualPersonName(
                      formData.aadhaarVerifiedName,
                      aadhaar.verifiedName,
                      formData.fullName,
                    )}
                  </strong>
                </p>
                {formData.aadhaarMasked && (
                  <p className="text-[11px] mt-0.5 font-mono" style={{ color: 'var(--nyro-text-muted)' }}>
                    Aadhaar Number: {formData.aadhaarMasked}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{
                borderColor: 'var(--nyro-border)',
                color: 'var(--nyro-text-muted)',
                backgroundColor: 'var(--nyro-surface)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Session</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label
            className="flex items-start gap-3 p-4 rounded-xl border cursor-pointer text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--nyro-elevated)',
              borderColor: 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          >
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-4 accent-[var(--nyro-primary)]"
            />
            <span>
              I give my explicit consent to authenticate my Aadhaar details via DigiLocker for NYRO merchant KYC verification in compliance with UIDAI &amp; RBI norms.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!consent || aadhaar.isInitiating}
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--nyro-primary)' }}
            >
              {aadhaar.isInitiating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ExternalLink className="w-4 h-4" />
              )}
              <span>
                {aadhaar.status === 'initiated' && aadhaar.redirectUrl
                  ? 'Re-open DigiLocker'
                  : 'Initiate DigiLocker Aadhaar'}
              </span>
            </button>

            {aadhaar.redirectUrl && isSafeUrl(aadhaar.redirectUrl, { allowRelative: false }) && (
              <a
                href={aadhaar.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold hover:underline"
                style={{
                  borderColor: 'var(--nyro-primary)',
                  color: 'var(--nyro-primary)',
                  backgroundColor: 'var(--nyro-surface)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open DigiLocker Link</span>
              </a>
            )}

            {aadhaar.status === 'initiated' || aadhaar.status === 'checking' || aadhaar.status === 'failed' ? (
              <>
                <button
                  type="button"
                  disabled={aadhaar.status === 'checking'}
                  onClick={handleCheckStatus}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{
                    borderColor: 'var(--nyro-accent)',
                    color: 'var(--nyro-accent)',
                    backgroundColor: 'var(--nyro-surface)',
                  }}
                >
                  {aadhaar.status === 'checking' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>Check Verification Status</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{
                    borderColor: 'var(--nyro-border)',
                    color: 'var(--nyro-text-muted)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </>
            ) : null}
          </div>

          {aadhaar.sessionId && (
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--nyro-text-muted)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--nyro-accent)' }} />
              <span>
                Session Active: <strong className="font-mono">{aadhaar.sessionId}</strong> — click Check Verification Status once DigiLocker finishes.
              </span>
            </p>
          )}

          {aadhaar.error && (
            <p className="text-xs font-medium" style={{ color: 'var(--nyro-danger)' }}>
              {aadhaar.error}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
