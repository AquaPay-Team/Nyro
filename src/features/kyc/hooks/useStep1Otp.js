import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { kycApi, parseApiError } from '../api/kycApi'

const OTP_RESEND_SECONDS = 60

/**
 * Manages Step 1 6-digit OTP request, 60s countdown timer, and verification.
 */
export function useStep1Otp() {
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [countdown, setCountdown] = useState(OTP_RESEND_SECONDS)
  const [canResend, setCanResend] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true)
      return
    }
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [countdown])

  const requestOtp = useCallback(async ({ phone, email }) => {
    setIsRequesting(true)
    setError('')
    try {
      await kycApi.requestStep1Otp({ phone, email })
      setOtp(['', '', '', '', '', ''])
      setCountdown(OTP_RESEND_SECONDS)
      setCanResend(false)
      toast.success('Verification OTP sent to your mobile number.')
      return true
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to send OTP.')
      setError(message)
      toast.error(message)
      return false
    } finally {
      setIsRequesting(false)
    }
  }, [])

  const verifyOtp = useCallback(
    async ({ phone, email }) => {
      const code = otp.join('')
      if (code.length !== 6) {
        setError('Please enter all 6 digits of your verification OTP.')
        return false
      }
      setIsVerifying(true)
      setError('')
      try {
        await kycApi.verifyStep1Otp({ phone, email, otp: code })
        toast.success('Contact details verified successfully.')
        return true
      } catch (err) {
        const { message } = parseApiError(err, 'Invalid verification code.')
        setError(message)
        toast.error(message)
        return false
      } finally {
        setIsVerifying(false)
      }
    },
    [otp]
  )

  return {
    otp,
    setOtp,
    countdown,
    canResend,
    isRequesting,
    isVerifying,
    error,
    setError,
    requestOtp,
    verifyOtp,
  }
}
