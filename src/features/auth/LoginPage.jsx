import { useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '../../hooks/useAuth'
import { useTenant } from '../../tenants/TenantProvider'
import { isAdminRole, isNormalUserRole } from '../../constants/roles'
import { authService } from '../../services/auth/authService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import LoginOtpModal from './components/LoginOtpModal'

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, 'Enter a valid email or merchant ID.'),
  password: z
    .string()
    .min(1, 'Enter your password.'),
})

export default function LoginPage({ onLoginSuccess, initialMode = 'credentials' }) {
  const { login, verifyOtp } = useAuth()
  const { tenant } = useTenant()
  const [searchParams] = useSearchParams()
  const sessionExpired = searchParams.get('session') === 'expired'

  // Mode: 'credentials' | 'forgot' | 'forgot-otp'
  const [mode, setMode] = useState(initialMode)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  })

  const identifierValue = watch('identifier')

  // Credential & recovery states
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Modal OTP state triggered after submitting credentials
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const pendingAuthRef = useRef(null)

  // Recovery OTP state for forgot-password flow
  const [recoveryOtp, setRecoveryOtp] = useState(['', '', '', '', '', ''])
  const recoveryRefs = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ]

  const handleCredentialsSubmit = async ({ identifier, password }) => {
    setFormError('')
    setOtpError('')
    setIsSubmitting(true)
    try {
      const verifiedSession = await authService.authenticateWithMe({
        identifier,
        password,
      })

      if (
        !verifiedSession?.user ||
        (!isAdminRole(verifiedSession.user) && !isNormalUserRole(verifiedSession.user))
      ) {
        setFormError('Access Denied: Unrecognized account role.')
        return
      }

      if (!verifiedSession?.requiresOtp) {
        login({ token: verifiedSession.token, user: verifiedSession.user, rememberMe })
        pendingAuthRef.current = null
        onLoginSuccess?.(verifiedSession.user)
        return
      }

      pendingAuthRef.current = {
        ...verifiedSession,
        password,
        mobile: verifiedSession?.user?.phone || identifier.trim(),
      }
      if (!verifiedSession?.otpAlreadySent) {
        await authService.requestOtp({
          mobile: verifiedSession.user?.phone || '',
          email: identifier.trim(),
        })
      }
      setIsOtpModalOpen(true)
    } catch (err) {
      setFormError(
        sanitizeErrorMessage(err, 'Invalid credentials. Please check and try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendLoginOtp = async () => {
    try {
      const pending = pendingAuthRef.current
      if (pending?.otpAlreadySent) {
        await authService.authenticateWithMe({
          identifier: pending?.mobile || String(identifierValue || '').trim(),
          password: pending?.password,
        })
        return
      }
      await authService.requestOtp({
        mobile: pending?.user?.phone || '',
        email: String(identifierValue || '').trim(),
      })
    } catch {
      // Non-blocking resend
    }
  }

  const handleVerifyLoginOtp = async (fullOtp) => {
    setIsSubmitting(true)
    setOtpError('')
    try {
      const pending = pendingAuthRef.current
      let finalToken = pending?.token
      let finalUser = pending?.user

      const otpPayload = {
        mobile: pending?.mobile || finalUser?.phone || '',
        otp: fullOtp,
        ...(pending?.password ? { password: pending.password } : {}),
      }
      const otpRes = await verifyOtp(otpPayload)
      if (otpRes?.user) {
        finalUser = otpRes.user
      } else if (otpRes && !finalUser) {
        finalUser = otpRes
      }
      if (otpRes?.token || otpRes?.accessToken) {
        finalToken = otpRes.accessToken || otpRes.token
      }

      if (!finalUser || (!isAdminRole(finalUser) && !isNormalUserRole(finalUser))) {
        setOtpError('Access Denied: Unrecognized account role.')
        return
      }

      login({ token: finalToken, user: finalUser, rememberMe })
      pendingAuthRef.current = null
      setIsOtpModalOpen(false)
      onLoginSuccess?.(finalUser)
    } catch (err) {
      setOtpError(
        sanitizeErrorMessage(err, 'Invalid verification code. Please check and try again.')
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    const cleanTarget = String(identifierValue || '').trim()
    if (!cleanTarget) return
    setFormError('')
    setIsSubmitting(true)
    setOtpError('')
    const isTenDigitMobile = /^\d{10}$/.test(cleanTarget)
    try {
      if (isTenDigitMobile) {
        await authService.forgotPassword({ identifier: cleanTarget })
      } else {
        await authService.requestOtp({ email: cleanTarget })
      }
      setRecoveryOtp(['', '', '', '', '', ''])
      setMode('forgot-otp')
    } catch (err) {
      setFormError(sanitizeErrorMessage(err, 'Failed to send recovery OTP.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRecoveryOtpChange = (index, value) => {
    const clean = value.replace(/\D/g, '')
    if (!clean && value !== '') return
    const next = [...recoveryOtp]
    next[index] = clean.slice(-1)
    setRecoveryOtp(next)
    setOtpError('')
    if (clean && index < 5) {
      recoveryRefs[index + 1]?.current?.focus()
    }
  }

  const handleRecoveryOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !recoveryOtp[index] && index > 0) {
      recoveryRefs[index - 1]?.current?.focus()
    }
  }

  const handleResetPasswordConfirm = async (e) => {
    e.preventDefault()
    const fullOtp = recoveryOtp.join('')
    if (fullOtp.length < 6) {
      setOtpError('Please enter the 6-digit recovery code.')
      return
    }
    if (!newPassword || newPassword.length < 8) {
      setOtpError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setOtpError('Passwords must match.')
      return
    }
    const cleanTarget = String(identifierValue || '').trim()
    const isTenDigitMobile = /^\d{10}$/.test(cleanTarget)
    setIsSubmitting(true)
    setOtpError('')
    try {
      await authService.resetPassword({
        mobile: isTenDigitMobile ? cleanTarget : undefined,
        token: !isTenDigitMobile ? cleanTarget : undefined,
        otp: fullOtp,
        newPassword,
      })
      setNewPassword('')
      setConfirmPassword('')
      setMode('credentials')
    } catch (err) {
      setOtpError(sanitizeErrorMessage(err, 'Failed to reset password.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const highlights = [
    {
      num: '01',
      title: 'Instant Payout Rails',
      subtitle: 'IMPS, NEFT & RTGS batch clearing',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="7" y1="17" x2="17" y2="7" />
          <polyline points="7 7 17 7 17 17" />
        </svg>
      ),
    },
    {
      num: '02',
      title: 'Automated T+1 Settlements',
      subtitle: 'Zero-latency ledger reconciliation',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
          <path d="M16 16h5v5" />
        </svg>
      ),
    },
    {
      num: '03',
      title: 'Bharat Connect & Utility Suite',
      subtitle: 'NPCI-compliant biller rails',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      ),
    },
  ]

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-full flex flex-col lg:flex-row bg-surface text-inkPrimary lg:overflow-hidden">
      {/* =========================================================================
          LEFT PANEL: Clean White Authentication Form (48%)
         ========================================================================= */}
      <div className="w-full lg:w-[48%] flex-1 flex flex-col justify-between px-6 sm:px-12 lg:px-14 xl:px-16 py-6 sm:py-8 bg-surface">
        {/* Top Brand Lockup */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
              <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" className="dark:fill-[#4E76E6]" />
              <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-[20px] font-extrabold tracking-[0.05em] text-[#0F1E3D] dark:text-white">
                NYRO
              </span>
              <span className="text-[8.5px] font-bold tracking-[0.28em] text-[#2E489E] dark:text-[#6A8BFA] mt-1 uppercase">
                Technologies
              </span>
            </div>
          </div>

          <span className="text-[11px] font-semibold text-inkMuted tracking-[0.14em] uppercase">
            Retailer Portal
          </span>
        </div>

        {/* Center Form */}
        <div className="w-full max-w-[380px] mx-auto my-auto py-8">
          <div>
            {mode === 'credentials' && (
              <>
                <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-inkPrimary leading-tight">
                  Sign in to your desk
                </h1>
                <p className="text-[13px] text-inkMuted mt-1.5">
                  Enter your credentials to receive a one-time password.
                </p>
              </>
            )}

            {mode === 'forgot' && (
              <>
                <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-inkPrimary leading-tight">
                  Reset password
                </h1>
                <p className="text-[13px] text-inkMuted mt-1.5">
                  Enter your registered email or mobile to receive a recovery OTP.
                </p>
              </>
            )}

            {mode === 'forgot-otp' && (
              <>
                <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-inkPrimary leading-tight">
                  Set new password
                </h1>
                <p className="text-[13px] text-inkMuted mt-1.5">
                  Confirm the OTP sent to <span className="font-semibold text-inkPrimary">{identifierValue}</span>
                </p>
              </>
            )}
          </div>

          {sessionExpired && mode === 'credentials' && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              Your session has expired. Please sign in again.
            </div>
          )}

          {/* MODE 1: CREDENTIAL LOGIN -> OPENS OTP POPUP */}
          {mode === 'credentials' && (
            <form onSubmit={handleSubmit(handleCredentialsSubmit)} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-semibold text-inkSecondary mb-1.5"
                >
                  Mobile Number / Merchant ID
                </label>
                <div className="relative">
                  <svg
                    className="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <input
                    id="login-identifier"
                    type="text"
                    {...register('identifier')}
                    placeholder="merchant@nyro.in"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-borderDefault bg-surface dark:bg-white/[0.03] text-inkPrimary placeholder:text-inkMuted/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#243C88]/20 focus:border-[#243C88] transition-all"
                  />
                </div>
                {errors.identifier && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-inkSecondary"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-semibold text-[#243C88] dark:text-[#8BAFF7] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <svg
                    className="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    placeholder="Enter password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-borderDefault bg-surface dark:bg-white/[0.03] text-inkPrimary placeholder:text-inkMuted/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#243C88]/20 focus:border-[#243C88] transition-all"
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
                {errors.password && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-inkSecondary hover:text-inkPrimary">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-4 rounded border-borderDefault accent-[#0F1E3D]"
                />
                <span>Remember Me</span>
              </label>

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-1 rounded-full bg-[#091328] hover:bg-[#142547] dark:bg-[#243C88] dark:hover:bg-[#1E3A8A] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <span>{isSubmitting ? 'Sending OTP...' : 'Sign in'}</span>
                {!isSubmitting && (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                )}
              </button>
            </form>
          )}

          {/* MODE 2: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  Registered Email or Mobile
                </label>
                <input
                  type="text"
                  required
                  value={identifierValue || ''}
                  onChange={(e) => setValue('identifier', e.target.value)}
                  placeholder="Enter email or 10-digit mobile"
                  className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface dark:bg-white/[0.03] text-inkPrimary text-sm focus:outline-none focus:ring-2 focus:ring-[#243C88]/25 focus:border-[#243C88]"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#091328] hover:bg-[#142547] dark:bg-[#243C88] dark:hover:bg-[#1E3A8A] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center"
              >
                Send Recovery OTP
              </button>

              <button
                type="button"
                onClick={() => setMode('credentials')}
                className="w-full text-center text-xs font-semibold text-inkMuted hover:text-inkPrimary cursor-pointer pt-1"
              >
                ← Back to Sign in
              </button>
            </form>
          )}

          {/* MODE 3: FORGOT PASSWORD RESET */}
          {mode === 'forgot-otp' && (
            <form onSubmit={handleResetPasswordConfirm} className="mt-6 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  6-Digit Recovery Code
                </label>
                <div className="flex items-center justify-between gap-1.5">
                  {recoveryOtp.map((digit, index) => (
                    <input
                      key={index}
                      ref={recoveryRefs[index]}
                      type="text"
                      inputMode="numeric"
                      aria-label={`Recovery OTP digit ${index + 1}`}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleRecoveryOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleRecoveryOtpKeyDown(index, e)}
                      className="size-11 text-center text-lg font-bold font-mono rounded-xl border border-borderDefault bg-surface text-inkPrimary focus:border-[#243C88] focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              <input
                type="password"
                aria-label="New Password"
                required
                minLength={8}
                placeholder="New Password (min 8 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-inkPrimary text-sm focus:outline-none focus:border-[#243C88]"
              />

              <input
                type="password"
                aria-label="Confirm New Password"
                required
                minLength={8}
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-borderDefault bg-surface text-inkPrimary text-sm focus:outline-none focus:border-[#243C88]"
              />

              {otpError && (
                <p className="text-xs text-rose-600 font-medium">{otpError}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-full bg-[#091328] hover:bg-[#142547] dark:bg-[#243C88] dark:hover:bg-[#1E3A8A] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center"
              >
                Update Password &amp; Sign in
              </button>

              <button
                type="button"
                onClick={() => setMode('credentials')}
                className="w-full text-center text-xs font-semibold text-inkMuted hover:text-inkPrimary cursor-pointer pt-1"
              >
                ← Cancel and return to login
              </button>
            </form>
          )}
        </div>

        {/* Bottom Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borderDefault/70 pt-4 text-[11.5px] text-inkMuted">
          <span className="inline-flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            <span>NYRO Technologies</span>
          </span>
          <span>
            Support:{' '}
            <a href="tel:7777978257" className="font-semibold text-[#243C88] dark:text-[#8BAFF7] hover:underline">
              7777978257
            </a>
          </span>
        </div>
      </div>

      {/* =========================================================================
          RIGHT PANEL: Subtle Grid Canvas + NYRO Ribbon + Big 'N' Watermark (52%)
         ========================================================================= */}
      <div
        className="hidden lg:flex w-[52%] h-full relative overflow-hidden bg-[#F7F9FC] dark:bg-[#0B162C] border-l border-borderDefault text-inkPrimary flex-col justify-between p-12 xl:p-16"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15, 30, 61, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 30, 61, 0.035) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      >
        {/* Top-Right Geometric NYRO Diagonal Stripes */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-72 h-72"
          viewBox="0 0 280 280"
          fill="none"
        >
          <polygon points="88,0 132,0 280,148 280,192" fill="#E3EAF8" className="dark:fill-white/5" />
          <polygon points="132,0 182,0 280,98 280,148" fill="#0F1E3D" />
          <polygon points="182,0 224,0 280,56 280,98" fill="#243C88" />
          <polygon points="224,0 280,0 280,56" fill="#E6552B" />
        </svg>

        {/* Bottom-Left Subtle Geometric Corner Accent */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-44 h-44"
          viewBox="0 0 180 180"
          fill="none"
        >
          <polygon points="0,85 95,180 0,180" fill="#E3EAF8" fillOpacity="0.6" className="dark:fill-white/5" />
        </svg>

        {/* Big Geometric NYRO 'N' Background Watermark */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-[380px] h-[380px] xl:w-[450px] xl:h-[450px] opacity-[0.11] dark:opacity-[0.15]"
          viewBox="0 0 36 36"
          fill="none"
        >
          <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-white" />
          <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-white" />
          <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
          <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" className="dark:fill-[#6A8BFA]" />
          <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
        </svg>

        {/* Top Label */}
        {/* <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-surface/90 dark:bg-white/5 border border-borderDefault px-3.5 py-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase text-inkSecondary shadow-2xs">
            <span className="size-1.5 rounded-full bg-[#E6552B]" />
            <span>Merchant Desk · India</span>
          </div>
        </div> */}

        {/* Center Content */}
        <div className="relative z-10 max-w-md my-auto space-y-6">
          <div className="flex items-center gap-1.5">
            <span className="h-[2px] w-8 bg-[#0F1E3D] dark:bg-white" />
            <span className="h-[2px] w-2.5 bg-[#E6552B]" />
          </div>

          <div className="space-y-2.5">
            <h2 className="text-[32px] font-extrabold tracking-tight leading-[1.16] text-[#0F1E3D] dark:text-white">
              Simple, secure merchant banking.
            </h2>
            <p className="text-[13.5px] text-inkMuted leading-relaxed">
              Manage payouts, T+1 settlements, utility billing, and ledger reports in one unified workspace.
            </p>
          </div>

          {/* 3 Clean Numbered Rows */}
          <div className="divide-y divide-borderDefault/80 border-t border-b border-borderDefault/80">
            {highlights.map((item) => (
              <div
                key={item.num}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="text-[11px] font-bold font-mono text-[#E6552B] shrink-0">
                    {item.num}
                  </span>
                  <span className="h-4 w-px bg-borderDefault shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-[13.5px] font-bold text-[#0F1E3D] dark:text-white leading-snug truncate">
                      {item.title}
                    </h3>
                    <p className="text-[12px] text-inkMuted truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="size-8 rounded-lg bg-surface dark:bg-white/5 border border-borderDefault flex items-center justify-center text-inkSecondary shrink-0">
                  {item.icon}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* OTP Verification Modal Popup */}
      <LoginOtpModal
        isOpen={isOtpModalOpen}
        email={identifierValue}
        mobileNumber={pendingAuthRef.current?.user?.phone || ''}
        isSubmitting={isSubmitting}
        error={otpError}
        onClearError={() => setOtpError('')}
        onClose={() => setIsOtpModalOpen(false)}
        onResend={handleResendLoginOtp}
        onVerify={handleVerifyLoginOtp}
      />
    </div>
  )
}
