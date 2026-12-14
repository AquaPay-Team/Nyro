import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useAuth } from '../../../hooks/useAuth'
import { kycApi, parseApiError } from '../api/kycApi'
import { KYC_STATUSES } from '../model/kycStatus'
import { interpretKycStatus } from '../utils/kycFlow'

const buildDefaultFormData = (user = {}) => ({
  fullName: user?.name || '',
  phone: user?.phone || user?.mobile || '',
  email: user?.email || '',
  businessType: user?.businessType || 'Sole Proprietorship',
  shopAddress: user?.street
    ? `${user.street}${user.city ? `, ${user.city}` : ''}`
    : user?.address || '',
  aadhaarVerified: false,
  aadhaarVerifiedName: '',
  aadhaarMasked: '',
  aadhaarSessionId: '',
  panNumber: user?.pan || '',
  panVerified: false,
  panVerifiedName: '',
  panMasked: '',
  panMatched: true,
  accountNumber: '',
  confirmAccountNumber: '',
  ifscCode: '',
  bankName: '',
  agreedTerms: false,
  agreedDataProcessing: false,
  agreedCreditCheck: false,
  agreementCode: 'NYRO-MERCHANT-MSA',
  agreementVersion: '2026.1',
  notes: '',
})

/**
 * Backend-driven KYC lifecycle orchestrator hook.
 * Hydrates exclusively from GET /kyc/status (no localStorage KYC persistence).
 */
export function useKycStatusFlow() {
  const { user, kycStatus: authKycStatus, updateKycStatus } = useAuth()

  const [isHydrating, setIsHydrating] = useState(true)
  const [view, setView] = useState('wizard') // 'wizard' | 'submitted' | 'approved' | 'rejected'
  const [status, setStatus] = useState(KYC_STATUSES.NOT_SUBMITTED)
  const [currentStep, setCurrentStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState([])
  const [isRestartFlow, setIsRestartFlow] = useState(false)
  const [lockedBeforeStep, setLockedBeforeStep] = useState(1)
  const [rejectionReason, setRejectionReason] = useState('')
  const [referenceId, setReferenceId] = useState('')
  const [formData, setFormData] = useState(() => buildDefaultFormData(user))

  const hydrateFromBackend = useCallback(async () => {
    setIsHydrating(true)
    try {
      const payload = await kycApi.getStatus(authKycStatus)
      const interpreted = interpretKycStatus(payload)

      setView(interpreted.view)
      setStatus(interpreted.status)
      setCurrentStep(interpreted.currentStep)
      setCompletedSteps(interpreted.completedSteps)
      setLockedBeforeStep(interpreted.lockedBeforeStep)
      setIsRestartFlow(interpreted.lockedBeforeStep >= 5)
      setRejectionReason(interpreted.rejectionReason)
      setReferenceId(interpreted.referenceId)

      const backendForm = payload?.formData || payload?.details || {}
      const populatedBackendForm = Object.fromEntries(
        Object.entries(backendForm).filter(([, val]) => val !== '' && val !== null && val !== undefined)
      )
      const aadhaarVerifiedName =
        payload?.aadhaar?.verifiedName || populatedBackendForm.aadhaarVerifiedName || ''
      const aadhaarMasked =
        payload?.aadhaar?.maskedIdentifier || populatedBackendForm.aadhaarMasked || ''
      const panVerifiedName =
        payload?.pan?.verifiedName || populatedBackendForm.panVerifiedName || ''
      const panMasked =
        payload?.pan?.maskedIdentifier || populatedBackendForm.panMasked || ''

      setFormData((prev) => {
        const merged = {
          ...buildDefaultFormData(user),
          ...prev,
          ...populatedBackendForm,
          ...(aadhaarVerifiedName
            ? {
                aadhaarVerified: true,
                aadhaarVerifiedName,
                ...(!/\bsynthetic\b|aquapay\s+person/i.test(aadhaarVerifiedName)
                  ? { fullName: aadhaarVerifiedName }
                  : {}),
              }
            : {}),
          ...(aadhaarMasked ? { aadhaarMasked } : {}),
          ...(panMasked || panVerifiedName
            ? {
                panVerified: true,
                panMatched: true,
                ...(panMasked ? { panMasked } : {}),
                ...(panVerifiedName ? { panVerifiedName } : {}),
              }
            : {}),
        }
        return merged
      })
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to load KYC verification status.')
      toast.error(message)
    } finally {
      setIsHydrating(false)
    }
  }, [authKycStatus, user])

  useEffect(() => {
    hydrateFromBackend()
  }, [hydrateFromBackend])

  const updateFormFields = useCallback((patch) => {
    setFormData((prev) => ({ ...prev, ...patch }))
  }, [])

  const markStepCompleted = useCallback((stepNum, advanceToNext = true) => {
    setCompletedSteps((prev) => {
      if (prev.includes(stepNum)) return prev
      return [...prev, stepNum].sort((a, b) => a - b)
    })
    if (advanceToNext) {
      setCurrentStep((prev) => Math.max(prev, Math.min(stepNum + 1, 7)))
    }
  }, [])

  const goToStep = useCallback(
    (stepNum) => {
      if (stepNum < lockedBeforeStep) {
        toast.info(`Steps 1–${lockedBeforeStep - 1} are already verified and locked.`)
        return
      }
      if (stepNum < 1 || stepNum > 7) return
      const allPrevCompleted =
        stepNum === 1 ||
        Array.from({ length: stepNum - 1 }, (_, i) => i + 1).every((s) =>
          completedSteps.includes(s),
        )
      if (!allPrevCompleted && !completedSteps.includes(stepNum)) {
        toast.error('Please complete the previous verification step first.')
        return
      }
      setCurrentStep(stepNum)
    },
    [completedSteps, lockedBeforeStep]
  )

  const restartRejectedKyc = useCallback(async () => {
    try {
      await kycApi.restartMedia()
      setIsRestartFlow(true)
      setLockedBeforeStep(5)
      setView('wizard')
      setStatus(KYC_STATUSES.PENDING)
      setCompletedSteps([1, 2, 3, 4])
      setCurrentStep(5)
      setRejectionReason('')
      updateFormFields({
        agreedTerms: false,
        agreedDataProcessing: false,
        agreedCreditCheck: false,
      })
      toast.success('KYC restarted from Step 5. Steps 1–4 remain verified.')
    } catch (err) {
      const { message } = parseApiError(err, 'Failed to restart verification.')
      toast.error(message)
    }
  }, [updateFormFields])

  const markSubmitted = useCallback(
    (refId) => {
      setStatus(KYC_STATUSES.UNDER_REVIEW)
      setView('submitted')
      setReferenceId(refId || 'NYRO-KYC-2026-0132')
      setCompletedSteps([1, 2, 3, 4, 5, 6, 7])
      updateKycStatus(KYC_STATUSES.UNDER_REVIEW, '')
    },
    [updateKycStatus]
  )

  return {
    isHydrating,
    view,
    status,
    currentStep,
    completedSteps,
    isRestartFlow,
    lockedBeforeStep,
    rejectionReason,
    referenceId,
    formData,
    setCurrentStep,
    updateFormFields,
    markStepCompleted,
    goToStep,
    refreshStatus: hydrateFromBackend,
    restartRejectedKyc,
    markSubmitted,
  }
}
