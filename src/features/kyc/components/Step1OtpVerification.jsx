import { useRef, useEffect } from 'react'
import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react'
import { isBackendConfigured } from '../../../core/http/apiClient'

/**
 * Step 1 (Phase B): 6-Digit OTP Verification View with 60s countdown & keyboard support.
 */
export default function Step1OtpVerification({
  phone,
  email,
  otp,
  setOtp,
  countdown,
  canResend,
  isVerifying,
  error,
  setError,
  onResend,
  onBack,
  onVerify,
}) {
  const inputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ]

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRefs[0]?.current?.focus()
    }, 60)
    return () => clearTimeout(timer)
  }, [])

  const handleChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '')
    if (!clean && rawValue !== '') return
    const next = [...otp]
    next[index] = clean.slice(-1)
    setOtp(next)
    setError('')
    if (clean && index < 5) {
      inputRefs[index + 1]?.current?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        const next = [...otp]
        next[index - 1] = ''
        setOtp(next)
        inputRefs[index - 1]?.current?.focus()
      } else {
        const next = [...otp]
        next[index] = ''
        setOtp(next)
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs[index - 1]?.current?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs[index + 1]?.current?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const next = ['', '', '', '', '', '']
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i]
    }
    setOtp(next)
    setError('')
    inputRefs[Math.min(pasted.length, 5)]?.current?.focus()
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onVerify?.()
      }}
      className="space-y-5 max-w-md"
    >
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Verify Contact Details (OTP)
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Enter the 6-digit verification code sent to{' '}
          <strong className="tabular-nums" style={{ color: 'var(--nyro-text-primary)' }}>
            +91 {phone}
          </strong>{' '}
          ({email})
        </p>
      </div>

      <div className="flex items-center justify-between gap-2">
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={inputRefs[index]}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            aria-label={`KYC OTP digit ${index + 1}`}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className="w-11 h-12 sm:w-12 sm:h-13 text-center text-lg font-bold font-mono rounded-xl border focus:outline-none focus:ring-2 focus:ring-[var(--nyro-primary)] tabular-nums"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: error
                ? 'var(--nyro-danger)'
                : digit
                  ? 'var(--nyro-primary)'
                  : 'var(--nyro-border)',
              color: 'var(--nyro-text-primary)',
            }}
          />
        ))}
      </div>

      {error && (
        <p className="text-xs font-medium" style={{ color: 'var(--nyro-danger)' }}>
          {error}
        </p>
      )}

      <div className="flex items-center justify-between text-xs">
        {canResend ? (
          <button
            type="button"
            onClick={onResend}
            className="inline-flex items-center gap-1.5 font-semibold cursor-pointer hover:underline"
            style={{ color: 'var(--nyro-primary)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Resend OTP</span>
          </button>
        ) : (
          <span className="tabular-nums" style={{ color: 'var(--nyro-text-muted)' }}>
            Resend available in <strong>{countdown}s</strong>
          </span>
        )}

        {import.meta.env.DEV && !isBackendConfigured() && (
          <button
            type="button"
            onClick={() => {
              setOtp(['4', '8', '2', '9', '1', '0'])
              setError('')
            }}
            className="font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--nyro-primary)' }}
          >
            Fill Demo OTP (482910)
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
          style={{
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
            backgroundColor: 'var(--nyro-surface)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Edit Details</span>
        </button>

        <button
          type="submit"
          disabled={isVerifying || otp.join('').length < 6}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--nyro-primary)' }}
        >
          {isVerifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{isVerifying ? 'Verifying...' : 'Verify & Continue to Step 2'}</span>
        </button>
      </div>
    </form>
  )
}
