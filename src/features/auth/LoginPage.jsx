import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { authService } from '../../services/auth/authService'

import { sanitizeErrorMessage } from '../../utils/errorHandler'

export default function LoginPage({ onLoginSuccess }) {
  const { loginWithPassword, verifyOtp } = useAuth()
  // Mode: 'password' | 'otp' | 'forgot' | 'forgot-otp'
  const [mode, setMode] = useState('password')

  // Form states
  const [email, setEmail] = useState('KaranGehlot2002@gmail.com')
  const [password, setPassword] = useState('••••••••••••')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [mobileNumber] = useState('9104202120')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // OTP state (6 discrete boxes)
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [otpError, setOtpError] = useState('')
  const [otpSuccess, setOtpSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Countdown timer for resend OTP
  const [countdown, setCountdown] = useState(30)
  const [canResend, setCanResend] = useState(false)

  const otpRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ]

  useEffect(() => {
    if (mode === 'otp' || mode === 'forgot-otp') {
      setOtp(['', '', '', '', '', ''])
      setOtpError('')
      setOtpSuccess(false)
      setCountdown(30)
      setCanResend(false)
      setTimeout(() => {
        otpRefs[0]?.current?.focus()
      }, 80)
    }
  }, [mode])

  useEffect(() => {
    let timer
    if ((mode === 'otp' || mode === 'forgot-otp') && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [mode, countdown])

  const handleOtpChange = (index, value) => {
    const cleanValue = value.replace(/\D/g, '')
    if (!cleanValue && value !== '') return

    const newOtp = [...otp]
    newOtp[index] = cleanValue.slice(-1)
    setOtp(newOtp)
    setOtpError('')

    if (cleanValue && index < 5) {
      otpRefs[index + 1]?.current?.focus()
    }
  }

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        otpRefs[index - 1]?.current?.focus()
        const newOtp = [...otp]
        newOtp[index - 1] = ''
        setOtp(newOtp)
      } else {
        const newOtp = [...otp]
        newOtp[index] = ''
        setOtp(newOtp)
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs[index - 1]?.current?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs[index + 1]?.current?.focus()
    }
  }

  const handleOtpPaste = (e) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pastedData) return

    const newOtp = [...otp]
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i]
    }
    setOtp(newOtp)
    setOtpError('')

    const focusIndex = Math.min(pastedData.length, 5)
    otpRefs[focusIndex]?.current?.focus()
  }

  const handleQuickFillDemoOtp = () => {
    setOtp(['4', '8', '2', '9', '1', '0'])
    setOtpError('')
    otpRefs[5]?.current?.focus()
  }

  const handleResendOtp = async () => {
    if (!canResend) return
    setCountdown(30)
    setCanResend(false)
    setOtp(['', '', '', '', '', ''])
    setOtpError('')
    otpRefs[0]?.current?.focus()
    try {
      await authService.requestOtp({ mobile: mobileNumber })
    } catch {
      // Non-blocking resend feedback
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setOtpError('')
    try {
      const loggedUser = await loginWithPassword({ email, password })
      onLoginSuccess?.(loggedUser)
    } catch (err) {
      setOtpError(sanitizeErrorMessage(err, 'Invalid email or password. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOtpVerify = async (e) => {
    e?.preventDefault()
    const fullOtp = otp.join('')
    if (fullOtp.length < 6) {
      setOtpError('Please enter all 6 digits of your verification code.')
      return
    }

    setIsSubmitting(true)
    setOtpError('')
    try {
      const loggedUser = await verifyOtp({ mobile: mobileNumber, otp: fullOtp })
      setOtpSuccess(true)
      setTimeout(() => {
        onLoginSuccess?.(loggedUser)
      }, 300)
    } catch (err) {
      setOtpError(sanitizeErrorMessage(err, 'Invalid verification code. Please check and try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    if (!email) return
    try {
      await authService.requestOtp({ mobile: mobileNumber, email })
    } catch {
      // Proceed to OTP step
    }
    setMode('forgot-otp')
  }

  const handleResetPasswordConfirm = async (e) => {
    e.preventDefault()
    const fullOtp = otp.join('')
    if (fullOtp.length < 6) {
      setOtpError('Please enter the 6-digit recovery code.')
      return
    }
    if (!newPassword || newPassword !== confirmPassword) {
      setOtpError('Passwords must match and cannot be empty.')
      return
    }
    setIsSubmitting(true)
    try {
      await authService.resetPassword({ mobile: mobileNumber, otp: fullOtp, newPassword })
      setMode('password')
    } catch (err) {
      setOtpError(err?.message || 'Failed to reset password.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isAuthTabMode = mode === 'password' || mode === 'otp'

  return (
    <div className="h-[100dvh] w-full flex flex-col lg:flex-row bg-surface text-inkPrimary overflow-y-auto no-scrollbar lg:overflow-hidden">
      {/* =========================================================================
          LEFT PANEL: Seamless Full-Height Authentication Workspace (46%)
         ========================================================================= */}
      <div className="w-full lg:w-[46%] h-full flex flex-col justify-between px-6 sm:px-12 lg:px-14 xl:px-16 py-6 sm:py-8 bg-surface">
        {/* Top-Left: Full NYRO Technologies Logo Lockup */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg className="w-9 h-9 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
              <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" className="dark:fill-[#4E76E6]" />
              <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-[22px] font-extrabold tracking-[0.05em] text-inkPrimary">
                NYRO
              </span>
              <span className="text-[9px] font-bold tracking-[0.28em] text-[#2E489E] dark:text-[#6A8BFA] mt-1 uppercase">
                Technologies
              </span>
            </div>
          </div>

          <span className="text-[11px] font-semibold text-inkMuted tracking-wide uppercase">
            Retailer Portal
          </span>
        </div>

        {/* Center: Left-Aligned Executive Form */}
        <div className="w-full max-w-[420px] mx-auto my-auto py-4">
          {/* Headings */}
          <div>
            {mode === 'password' && (
              <>
                <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-inkPrimary leading-tight">
                  Sign in to your desk
                </h1>
                <p className="text-xs sm:text-[13.5px] text-inkMuted mt-1.5">
                  Access settlements, Bharat Connect billing, and RuPay UPI rails.
                </p>
              </>
            )}

            {mode === 'otp' && (
              <>
                <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-inkPrimary leading-tight">
                  Verify one-time code
                </h1>
                <p className="text-xs sm:text-[13.5px] text-inkMuted mt-1.5">
                  Enter the 6-digit security code sent to{' '}
                  <span className="font-semibold text-inkPrimary">+91 {mobileNumber}</span>
                </p>
              </>
            )}

            {mode === 'forgot' && (
              <>
                <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-inkPrimary leading-tight">
                  Reset password
                </h1>
                <p className="text-xs sm:text-[13.5px] text-inkMuted mt-1.5">
                  Enter your registered email or mobile to receive a recovery OTP.
                </p>
              </>
            )}

            {mode === 'forgot-otp' && (
              <>
                <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-inkPrimary leading-tight">
                  Set new password
                </h1>
                <p className="text-xs sm:text-[13.5px] text-inkMuted mt-1.5">
                  Confirm the OTP sent to <span className="font-semibold text-inkPrimary">{email}</span>
                </p>
              </>
            )}
          </div>

          {/* 2-Tab Method Switcher (Password | One-Time Code) */}
          {isAuthTabMode && (
            <div className="mt-5 grid grid-cols-2 p-1 rounded-xl bg-subtle border border-borderDefault">
              <button
                type="button"
                onClick={() => setMode('password')}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${mode === 'password'
                  ? 'bg-surface text-inkPrimary shadow-xs'
                  : 'text-inkMuted hover:text-inkPrimary'
                  }`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => setMode('otp')}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${mode === 'otp'
                  ? 'bg-surface text-inkPrimary shadow-xs'
                  : 'text-inkMuted hover:text-inkPrimary'
                  }`}
              >
                One-Time Code (OTP)
              </button>
            </div>
          )}

          {/* MODE 1: PASSWORD LOGIN */}
          {mode === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  Merchant Email or ID
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="merchant@nyro.in"
                  className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-canvas/50 dark:bg-white/[0.03] text-inkPrimary placeholder:text-inkMuted/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E489E]/25 focus:border-[#2E489E] transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-inkSecondary">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-semibold text-[#E6552B] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-borderDefault bg-canvas/50 dark:bg-white/[0.03] text-inkPrimary placeholder:text-inkMuted/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E489E]/25 focus:border-[#2E489E] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-inkMuted hover:text-inkPrimary p-1 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-inkSecondary hover:text-inkPrimary pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-4 rounded border-borderDefault accent-[#0F1E3D]"
                />
                <span>Keep this device trusted for 30 days</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-1 rounded-xl bg-[#0F1E3D] hover:bg-[#192F5E] active:scale-[0.99] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                ) : (
                  <>
                    <span>Sign in</span>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE 2: OTP VALIDATION */}
          {mode === 'otp' && (
            <div className="mt-5 space-y-4">
              <div className={`flex items-center justify-between gap-2 ${otpError ? 'animate-shake' : ''}`}>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={otpRefs[index]}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className={`size-12 sm:size-13 text-center text-xl font-bold font-mono rounded-xl border bg-canvas/50 dark:bg-white/[0.03] transition-all focus:outline-none ${otpError
                      ? 'border-rose-500 text-rose-600 focus:ring-2 focus:ring-rose-500/20'
                      : otpSuccess
                        ? 'border-emerald-500 text-emerald-600 bg-emerald-50/20'
                        : digit
                          ? 'border-[#2E489E] text-[#2E489E] dark:text-[#8BAFF7] ring-1 ring-[#2E489E]/20'
                          : 'border-borderDefault text-inkPrimary focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/20'
                      }`}
                  />
                ))}
              </div>

              {otpError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{otpError}</span>
                </div>
              )}

              {otpSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs flex items-center justify-center gap-2 font-semibold">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>OTP verified! Accessing Retailer Center...</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs">
                {countdown > 0 ? (
                  <span className="text-inkMuted font-medium">
                    Resend in <strong className="text-inkPrimary font-mono">00:{countdown < 10 ? `0${countdown}` : countdown}</strong>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-[#2E489E] dark:text-[#8BAFF7] font-semibold hover:underline cursor-pointer"
                  >
                    Resend OTP
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleQuickFillDemoOtp}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full hover:bg-emerald-500/20 transition-colors cursor-pointer"
                >
                  Auto-fill Demo (482910)
                </button>
              </div>

              <button
                type="button"
                onClick={handleOtpVerify}
                disabled={isSubmitting || otp.join('').length < 6}
                className="w-full h-11 rounded-xl bg-[#0F1E3D] hover:bg-[#192F5E] active:scale-[0.99] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                ) : (
                  'Verify & Sign in'
                )}
              </button>
            </div>
          )}

          {/* MODE 3: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  Registered Email or Mobile
                </label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email or 10-digit mobile"
                  className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-canvas/50 dark:bg-white/[0.03] text-inkPrimary text-sm focus:outline-none focus:ring-2 focus:ring-[#2E489E]/25 focus:border-[#2E489E]"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0F1E3D] hover:bg-[#192F5E] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center"
              >
                Send Recovery OTP
              </button>

              <button
                type="button"
                onClick={() => setMode('password')}
                className="w-full text-center text-xs font-semibold text-inkMuted hover:text-inkPrimary cursor-pointer pt-1"
              >
                ← Back to Sign in
              </button>
            </form>
          )}

          {/* MODE 4: FORGOT PASSWORD RESET */}
          {mode === 'forgot-otp' && (
            <form onSubmit={handleResetPasswordConfirm} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  6-Digit Recovery Code
                </label>
                <div className="flex items-center justify-between gap-1.5">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={otpRefs[index]}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="size-11 text-center text-lg font-bold font-mono rounded-xl border border-borderDefault bg-canvas/50 text-inkPrimary focus:border-[#2E489E] focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              <input
                type="password"
                required
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-canvas/50 text-inkPrimary text-sm focus:outline-none focus:border-[#2E489E]"
              />

              <input
                type="password"
                required
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-canvas/50 text-inkPrimary text-sm focus:outline-none focus:border-[#2E489E]"
              />

              {otpError && (
                <p className="text-xs text-rose-600 font-medium">{otpError}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-xl bg-[#0F1E3D] hover:bg-[#192F5E] text-white font-semibold text-sm shadow-sm transition-all cursor-pointer flex items-center justify-center"
              >
                Update Password &amp; Sign in
              </button>

              <button
                type="button"
                onClick={() => setMode('password')}
                className="w-full text-center text-xs font-semibold text-inkMuted hover:text-inkPrimary cursor-pointer pt-1"
              >
                ← Cancel and return to login
              </button>
            </form>
          )}
        </div>

        {/* Bottom-Left: Minimal Compliance & Support Bar (No Signup) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borderDefault/70 pt-4 text-[11.5px] text-inkMuted">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>256-bit TLS · NPCI Partner</span>
          </span>
          <span>
            Support:{' '}
            <a href="tel:7777978257" className="font-semibold text-[#2E489E] dark:text-[#8BAFF7] hover:underline">
              7777978257
            </a>
          </span>
        </div>
      </div>

      {/* =========================================================================
          RIGHT PANEL: Seamless Architectural NYRO Brand Canvas (54%)
         ========================================================================= */}
      <div className="hidden lg:flex w-[54%] h-full bg-[#091328] text-white relative overflow-hidden flex-col justify-between p-10 xl:p-14">
        {/* Oversized Geometric Folded 'N' Watermark Inspired by NYRO Logo */}
        <svg
          className="absolute -right-16 -bottom-16 w-[460px] h-[460px] opacity-[0.07] pointer-events-none"
          viewBox="0 0 36 36"
          fill="none"
        >
          <rect x="4" y="4" width="7.5" height="28" fill="#FFFFFF" />
          <rect x="24.5" y="4" width="7.5" height="28" fill="#FFFFFF" />
          <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
          <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#4E76E6" />
        </svg>

        {/* Ambient Radial Glows */}
        <div className="absolute -top-24 -right-20 size-96 rounded-full bg-[#2E489E]/35 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 -left-20 size-80 rounded-full bg-[#E6552B]/15 blur-3xl pointer-events-none" />

        {/* Top Bar: Clean Tagline */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-blue-200/80">
            <span className="w-6 h-0.5 bg-[#E6552B]" />
            <span>NYRO Payment Infrastructure</span>
          </div>
          <span className="text-xs font-mono text-blue-200/60">v2.4 · Bharat Connect</span>
        </div>

        {/* Center Editorial Content */}
        <div className="relative z-10 max-w-lg my-auto">
          <h2 className="text-3xl xl:text-[38px] font-extrabold tracking-tight leading-[1.15] text-white">
            Built for high-velocity retail counters.
          </h2>
          <p className="text-sm text-blue-100/75 mt-3 leading-relaxed">
            Manage utility bill collections, instant UPI liquidity loads, and real-time partner commissions from a single unified ledger.
          </p>

          {/* 3 Clean Feature Rows */}
          <div className="mt-8 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="size-9 rounded-xl bg-[#2E489E]/30 border border-[#4E76E6]/30 flex items-center justify-center shrink-0 text-[#8BAFF7]">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">T+0 Instant Commission Accrual</h3>
                <p className="text-xs text-blue-100/65 mt-0.5">
                  Every settled Bharat Connect bill credits directly to your operating wallet.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="size-9 rounded-xl bg-[#E6552B]/20 border border-[#E6552B]/30 flex items-center justify-center shrink-0 text-[#FF8A65]">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="3" y="6" width="18" height="13" rx="2" />
                  <path d="M3 10h18M7 15h3" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">RuPay UPI &amp; Settlement Rails</h3>
                <p className="text-xs text-blue-100/65 mt-0.5">
                  Fast, verified liquidity loading with live UTR tracking and audit history.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="size-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center shrink-0 text-emerald-300">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Two-Factor OTP Security</h3>
                <p className="text-xs text-blue-100/65 mt-0.5">
                  Sign in with password or instant 6-digit SMS verification on trusted devices.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-blue-200/70">
          <div className="flex items-center gap-4 font-semibold">
            <span>NPCI Assured</span>
            <span className="text-white/25">·</span>
            <span>Bharat Connect</span>
            <span className="text-white/25">·</span>
            <span>RuPay UPI</span>
          </div>
          <span>50,000+ Active Merchants</span>
        </div>
      </div>
    </div>
  )
}
