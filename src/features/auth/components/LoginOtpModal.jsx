import { useState, useRef, useEffect } from 'react'
import { isBackendConfigured } from '../../../core/http/apiClient'

/**
 * 6-digit OTP verification popup displayed after entering login credentials.
 */
export default function LoginOtpModal({
  isOpen,
  email,
  mobileNumber,
  isSubmitting,
  error,
  onClearError,
  onClose,
  onResend,
  onVerify,
}) {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [localError, setLocalError] = useState('')
  const [countdown, setCountdown] = useState(30)
  const [canResend, setCanResend] = useState(false)

  const inputRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ]

  useEffect(() => {
    if (!isOpen) {
      setOtp(['', '', '', '', '', ''])
      setLocalError('')
      setCountdown(30)
      setCanResend(false)
      return undefined
    }
    const timer = setTimeout(() => {
      inputRefs[0]?.current?.focus()
    }, 80)
    return () => clearTimeout(timer)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || countdown <= 0) return
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isOpen, countdown])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen) return null

  const displayError = localError || error

  const handleDigitChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '')
    if (!clean && rawValue !== '') return

    const next = [...otp]
    next[index] = clean.slice(-1)
    setOtp(next)
    setLocalError('')
    onClearError?.()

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
    setLocalError('')
    onClearError?.()
    inputRefs[Math.min(pasted.length, 5)]?.current?.focus()
  }

  const handleResendClick = () => {
    if (!canResend) return
    setCountdown(30)
    setCanResend(false)
    setOtp(['', '', '', '', '', ''])
    setLocalError('')
    onClearError?.()
    inputRefs[0]?.current?.focus()
    onResend?.()
  }

  const handleQuickFill = () => {
    setOtp(['4', '8', '2', '9', '1', '0'])
    setLocalError('')
    onClearError?.()
    inputRefs[5]?.current?.focus()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const code = otp.join('')
    if (code.length < 6) {
      setLocalError('Please enter all 6 digits of your verification code.')
      return
    }
    setLocalError('')
    onVerify?.(code)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091328]/70 backdrop-blur-[2px] p-4"
      onClick={() => !isSubmitting && onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-otp-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-borderSubtle">
          <div>
            <h2
              id="login-otp-modal-title"
              className="text-[18px] font-bold text-inkPrimary leading-snug"
            >
              Verify One-Time Password
            </h2>
            <p className="text-[12.5px] text-inkMuted mt-1">
              Enter the 6-digit code sent to{' '}
              <span className="font-semibold text-inkPrimary">
                {email || `+91 ${mobileNumber}`}
              </span>
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close OTP window"
            className="text-inkMuted hover:text-inkPrimary p-1.5 rounded-lg hover:bg-subtle transition-colors cursor-pointer disabled:opacity-50"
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

        {/* OTP Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={inputRefs[index]}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                aria-label={`OTP digit ${index + 1}`}
                className={`size-11 sm:size-12 text-center text-lg font-bold font-mono rounded-xl border bg-canvas/50 dark:bg-white/[0.03] transition-all focus:outline-none ${
                  displayError
                    ? 'border-rose-500 text-rose-600 focus:ring-2 focus:ring-rose-500/20'
                    : digit
                      ? 'border-[#243C88] text-[#243C88] dark:text-[#8BAFF7] ring-1 ring-[#243C88]/20'
                      : 'border-borderDefault text-inkPrimary focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/20'
                }`}
              />
            ))}
          </div>

          {displayError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {displayError}
            </p>
          )}

          <div className="flex items-center justify-between text-xs pt-0.5">
            {countdown > 0 ? (
              <span className="text-inkMuted font-medium">
                Resend in{' '}
                <strong className="text-inkPrimary font-mono">
                  00:{countdown < 10 ? `0${countdown}` : countdown}
                </strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendClick}
                className="text-[#243C88] dark:text-[#8BAFF7] font-semibold hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
            )}

            {import.meta.env.DEV && !isBackendConfigured() && (
              <button
                type="button"
                onClick={handleQuickFill}
                className="text-xs font-semibold text-[#243C88] dark:text-[#8BAFF7] hover:underline cursor-pointer"
              >
                Use Demo OTP (482910)
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || otp.join('').length < 6}
              className="py-2.5 px-4 rounded-xl text-white text-[13px] font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 btn-brand"
            >
              {isSubmitting && (
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
              )}
              <span>{isSubmitting ? 'Verifying...' : 'Verify & Sign in'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
