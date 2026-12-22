import { useState, useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { isBackendConfigured } from '../../../core/http/apiClient'
import { kycApi, parseApiError } from '../api/kycApi'

/**
 * Manages Step 2 DigiLocker Aadhaar authentication session lifecycle.
 */
export function useAadhaarSession({ initialVerified = false, initialName = '', initialSessionId = '' } = {}) {
  const [sessionId, setSessionId] = useState(initialSessionId)
  const [redirectUrl, setRedirectUrl] = useState('')
  const [status, setStatus] = useState(initialVerified ? 'verified' : 'idle') // 'idle' | 'initiated' | 'checking' | 'verified' | 'failed'
  const [verifiedName, setVerifiedName] = useState(initialName)
  const [error, setError] = useState('')
  const [isInitiating, setIsInitiating] = useState(false)
  const checkingRef = useRef(false)

  const checkStatus = useCallback(async ({ silent = false } = {}) => {
    if (checkingRef.current) return { verified: false, skipped: true }
    checkingRef.current = true
    if (!silent) {
      setStatus('checking')
      setError('')
    }
    try {
      const res = await kycApi.getAadhaarStatus({ sessionId })
      const normalizedStatus = String(res?.status || '').toLowerCase()
      if (res?.verified === true || normalizedStatus === 'verified') {
        let name =
          res?.aadhaarData?.name ||
          res?.aadhaar?.verifiedName ||
          res?.verifiedName ||
          res?.name ||
          ''
        let maskedAadhaar =
          res?.aadhaarData?.maskedAadhaar ||
          res?.aadhaar?.maskedIdentifier ||
          res?.maskedIdentifier ||
          ''

        if (!name || !maskedAadhaar) {
          try {
            const kycStatusPayload = await kycApi.getStatus()
            const aadhaarInfo = kycStatusPayload?.aadhaar || kycStatusPayload?.data?.aadhaar || {}
            name = name || aadhaarInfo?.verifiedName || kycStatusPayload?.formData?.fullName || ''
            maskedAadhaar = maskedAadhaar || aadhaarInfo?.maskedIdentifier || ''
          } catch {
            // Fall back to existing values if /kyc/status cannot be queried
          }
        }

        const resolvedName = name || 'Verified Merchant'
        setVerifiedName(resolvedName)
        setStatus('verified')
        setError('')
        toast.success('Aadhaar verified via DigiLocker.')
        return { verified: true, name: resolvedName, maskedAadhaar, data: res }
      }

      if (normalizedStatus === 'failed') {
        setStatus('failed')
        setError('Aadhaar verification failed or expired. Please wait for expiry or try again.')
        return { verified: false }
      }

      if (!silent) {
        setStatus('initiated')
        toast.info('DigiLocker authentication is still pending completion.')
      }
      return { verified: false }
    } catch (err) {
      if (silent) {
        return { verified: false }
      }
      const { message } = parseApiError(err, 'Failed to check DigiLocker status.')
      setError(message)
      setStatus('failed')
      toast.error(message)
      return { verified: false }
    } finally {
      checkingRef.current = false
    }
  }, [sessionId])

  const initiate = useCallback(async ({ consent = true } = {}) => {
    if (redirectUrl && status === 'initiated') {
      window.open(redirectUrl, '_blank', 'noopener,noreferrer')
      return { sessionId, authorizationUrl: redirectUrl, redirectUrl }
    }

    // Open popup synchronously on click when backend is active so browser popup blockers don't block it
    const preOpenedTab =
      isBackendConfigured() && typeof window !== 'undefined' && typeof window.open === 'function'
        ? window.open('about:blank', '_blank')
        : null
    if (preOpenedTab) {
      preOpenedTab.opener = null
    }

    setIsInitiating(true)
    setError('')
    try {
      const res = await kycApi.initiateAadhaarSession({ consent })
      const authUrl =
        res?.authorizationUrl || res?.redirectUrl || res?.url || res?.data?.authorizationUrl || ''
      setSessionId(res?.sessionId || `DL-${Date.now()}`)
      setRedirectUrl(authUrl)
      setStatus('initiated')

      if (authUrl) {
        if (preOpenedTab && !preOpenedTab.closed) {
          preOpenedTab.location.replace(authUrl)
        } else {
          window.open(authUrl, '_blank', 'noopener,noreferrer')
        }
        toast.success('DigiLocker opened. Complete authentication and click Check Verification Status.')
      } else {
        if (preOpenedTab && !preOpenedTab.closed) {
          preOpenedTab.close()
        }
        toast.success('DigiLocker session initiated. Complete authentication and check status.')
      }

      return { ...res, authorizationUrl: authUrl, redirectUrl: authUrl }
    } catch (err) {
      if (preOpenedTab && !preOpenedTab.closed) {
        preOpenedTab.close()
      }
      const { message } = parseApiError(err, 'Failed to start DigiLocker Aadhaar session.')
      if (/already in progress/i.test(message)) {
        setStatus('initiated')
        setError(
          'An active DigiLocker session is already pending in the backend (up to 10 min TTL). Complete verification in the DigiLocker tab if open, then click Check Verification Status.',
        )
        toast.info(message)
        return null
      }
      setError(message)
      setStatus('failed')
      toast.error(message)
      return null
    } finally {
      setIsInitiating(false)
    }
  }, [redirectUrl, sessionId, status])

  const reset = useCallback(async () => {
    setError('')
    try {
      await kycApi.resetAadhaarSession()
      setSessionId('')
      setRedirectUrl('')
      setVerifiedName('')
      setStatus('idle')
      toast.info('DigiLocker session reset.')
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to reset DigiLocker session.')
      toast.error(message)
    }
  }, [])

  return {
    sessionId,
    redirectUrl,
    status,
    verifiedName,
    error,
    isInitiating,
    initiate,
    checkStatus,
    reset,
  }
}
