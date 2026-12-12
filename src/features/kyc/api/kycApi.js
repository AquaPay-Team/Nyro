import { httpClient, isBackendConfigured } from '../../../core/http/apiClient'
import { KYC_STATUSES, MEDIA_ASSET_TYPES, MEDIA_UPLOAD_STATES } from '../model/kycStatus'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

const KYC_CODE_MESSAGES = Object.freeze({
  PAN_NUMBER_INVALID: 'Invalid PAN format. Enter a valid 10-character PAN (e.g. ABCDE1234F).',
  PAN_INVALID: 'The PAN number is invalid. Please double-check and retry.',
  PAN_CONSENT_REQUIRED: 'Explicit PAN verification consent is required.',
  PAN_NOT_FOUND: 'PAN could not be found in NSDL records. Verify the PAN number and try again.',
  PAN_NAME_MISMATCH: 'The name on your PAN card does not match your verified Aadhaar name.',
  AADHAAR_PREREQUISITE_NOT_COMPLETED:
    'Complete Step 2 (DigiLocker Aadhaar verification) before verifying your PAN.',
  AADHAAR_VERIFIED_NAME_UNAVAILABLE:
    'Verified Aadhaar name is unavailable. Please complete Step 2 Aadhaar verification first.',
  AADHAAR_VERIFIED_NAME_CHANGED:
    'Verified Aadhaar details changed. Please retry PAN verification.',
  PAN_ALREADY_VERIFIED: 'PAN verification is already completed for this application.',
  PAN_DUPLICATE_REFERENCE: 'This PAN verification request was already processed.',
  PAN_VERIFICATION_IN_PROGRESS:
    'A PAN verification attempt is already in progress. Wait a moment and retry.',
  PAN_RATE_LIMITED: 'Too many PAN verification requests. Please wait a minute and try again.',
  PAN_PROVIDER_TIMEOUT: 'NSDL/IDTO PAN verification timed out. Please try again.',
  PAN_PROVIDER_BUSY:
    'IDTO / NSDL PAN verification server is currently busy upstream. Please wait a moment and retry.',
  PAN_PROVIDER_CONFIGURATION_ERROR:
    'PAN verification provider is not configured on the backend server.',
  PAN_PROVIDER_INVALID_RESPONSE:
    'PAN verification provider returned an invalid response. Please try again shortly.',
  PAN_PROVIDER_UNAVAILABLE:
    'Unable to reach the NSDL/IDTO PAN verification service right now. Please try again shortly.',
  SERVICE_UNAVAILABLE:
    'KYC verification service is temporarily unavailable. Check backend server/database status.',
})

/**
 * Centralized error parser mapping backend validation messages, error codes & field errors.
 */
export function parseApiError(err, fallbackMessage = 'Request failed. Please try again.') {
  const responseData = err?.response?.data || err?.data || {}
  const rawErrors = responseData?.errors || {}
  const fieldErrors = {}

  if (rawErrors && typeof rawErrors === 'object') {
    Object.entries(rawErrors).forEach(([key, val]) => {
      if (Array.isArray(val) && val.length > 0) {
        fieldErrors[key] = String(val[0])
      } else if (typeof val === 'string') {
        fieldErrors[key] = val
      }
    })
  }

  const code = String(
    responseData?.code ||
      responseData?.errorCode ||
      err?.serverCode ||
      err?.code ||
      '',
  ).trim()

  const mappedMessage = code && KYC_CODE_MESSAGES[code] ? KYC_CODE_MESSAGES[code] : ''

  const candidateRaw =
    responseData?.message && responseData.message !== err?.message
      ? responseData.message
      : err?.message

  const message =
    mappedMessage || sanitizeErrorMessage(candidateRaw, fallbackMessage)

  return { message, fieldErrors, code }
}

function shouldUseOfflineFallback(err) {
  if (isBackendConfigured()) return false
  if (import.meta.env.DEV && (!err?.status || err.status === 404 || err.code === 'ERR_NETWORK')) {
    return true
  }
  return false
}

// In-memory dev/demo KYC session store (never persisted to localStorage)
let mockKycCase = {
  hasCase: false,
  status: KYC_STATUSES.NOT_SUBMITTED,
  completedSteps: [],
  currentStep: 1,
  isRestartFlow: false,
  rejectionReason: '',
  referenceId: 'NYRO-KYC-2026-0132',
  formData: {
    fullName: '',
    phone: '',
    email: '',
    businessType: 'Sole Proprietorship',
    shopAddress: '',
    aadhaarVerified: false,
    aadhaarVerifiedName: '',
    aadhaarSessionId: '',
    panNumber: '',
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
  },
  media: {
    [MEDIA_ASSET_TYPES.SELFIE]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
    [MEDIA_ASSET_TYPES.CONSENT_VIDEO]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
    [MEDIA_ASSET_TYPES.SHOP_IMAGE]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
  },
}

const markMockStepComplete = (stepNum) => {
  mockKycCase.hasCase = true
  if (!mockKycCase.completedSteps.includes(stepNum)) {
    mockKycCase.completedSteps = [...mockKycCase.completedSteps, stepNum].sort((a, b) => a - b)
  }
  if (mockKycCase.status === KYC_STATUSES.NOT_SUBMITTED) {
    mockKycCase.status = KYC_STATUSES.PENDING
  }
  mockKycCase.currentStep = Math.min(stepNum + 1, 7)
}

export function resetMockKycCase(overrides = {}) {
  mockKycCase = {
    ...mockKycCase,
    hasCase: false,
    status: KYC_STATUSES.NOT_SUBMITTED,
    completedSteps: [],
    currentStep: 1,
    isRestartFlow: false,
    rejectionReason: '',
    ...overrides,
  }
}

export const kycApi = {
  async getStatus(seedStatus) {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.get('/kyc/status')
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }

    // Sync offline demo rejection/submission status if user status was toggled in Dev Simulator
    if (seedStatus === KYC_STATUSES.REJECTED && mockKycCase.status !== KYC_STATUSES.REJECTED) {
      return {
        ...mockKycCase,
        hasCase: true,
        status: KYC_STATUSES.REJECTED,
        rejectionReason:
          mockKycCase.rejectionReason ||
          'Aadhaar/Premise photo was blurred during review. Please restart from Step 5.',
      }
    }
    if (
      (seedStatus === KYC_STATUSES.SUBMITTED || seedStatus === KYC_STATUSES.UNDER_REVIEW) &&
      !mockKycCase.hasCase
    ) {
      return {
        ...mockKycCase,
        hasCase: true,
        status: seedStatus,
        completedSteps: [1, 2, 3, 4, 5, 6, 7],
      }
    }
    if (seedStatus === KYC_STATUSES.NOT_SUBMITTED && mockKycCase.status === KYC_STATUSES.REJECTED) {
      resetMockKycCase()
    }

    return {
      ...mockKycCase,
      formData: { ...mockKycCase.formData },
      media: { ...mockKycCase.media },
    }
  },

  async saveBasicDetails(payload) {
    if (isBackendConfigured()) {
      const res = await httpClient.put('/kyc/basic-details', {
        businessType: payload.businessType,
        shopAddress: payload.shopAddress,
      })
      return res?.data || res
    }
    mockKycCase.hasCase = true
    mockKycCase.status = KYC_STATUSES.PENDING
    mockKycCase.formData = { ...mockKycCase.formData, ...payload }
    return { success: true, basicDetails: payload }
  },

  async requestStep1Otp() {
    if (isBackendConfigured()) {
      const res = await httpClient.post('/kyc/basic-details/request-otp')
      return res?.data || res
    }
    return { success: true, expiresIn: 60, demoOtp: '482910' }
  },

  async verifyStep1Otp(payload) {
    const cleanOtp = String(payload?.otp || '').trim()
    if (isBackendConfigured()) {
      const res = await httpClient.post('/kyc/basic-details/verify-otp', {
        otp: cleanOtp,
      })
      return res?.data || res
    }
    if (!cleanOtp || cleanOtp !== '482910') {
      const invalidErr = new Error('Invalid verification code. Please check and try again.')
      invalidErr.status = 422
      invalidErr.code = 'INVALID_OTP'
      throw invalidErr
    }
    markMockStepComplete(1)
    return { verified: true, stepCompleted: 1 }
  },

  async initiateAadhaarSession() {
    if (isBackendConfigured()) {
      const res = await httpClient.post('/kyc/digilocker/aadhaar/initiate', {
        consent: true,
      })
      return res?.data || res
    }
    const sessionId = `DL-${Date.now()}`
    mockKycCase.formData.aadhaarSessionId = sessionId
    return {
      sessionId,
      redirectUrl: '',
      status: 'initiated',
    }
  },

  async getAadhaarStatus(params = {}) {
    if (isBackendConfigured()) {
      const sid = typeof params?.sessionId === 'string' ? params.sessionId.trim() : ''
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sid)
      const res = await httpClient.get(
        '/kyc/digilocker/aadhaar/status',
        isUuid ? { params: { sessionId: sid } } : undefined,
      )
      return res?.data || res
    }
    const verifiedName = mockKycCase.formData.fullName || 'Karan Gehlot'
    mockKycCase.formData.aadhaarVerified = true
    mockKycCase.formData.aadhaarVerifiedName = verifiedName
    markMockStepComplete(2)
    return {
      verified: true,
      status: 'verified',
      aadhaarData: {
        name: verifiedName,
        maskedAadhaar: 'XXXX-XXXX-1098',
      },
    }
  },

  async resetAadhaarSession() {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.post('/kyc/digilocker/aadhaar/reset')
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    mockKycCase.formData.aadhaarSessionId = ''
    mockKycCase.formData.aadhaarVerified = false
    mockKycCase.formData.aadhaarVerifiedName = ''
    mockKycCase.completedSteps = mockKycCase.completedSteps.filter((s) => s !== 2)
    return { reset: true }
  },

  async verifyPan({ panNumber, consent = true }) {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.post(
          '/kyc/pan/verify',
          { panNumber, consent },
          { timeout: 180000 }
        )
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    const cleanPan = String(panNumber || '').trim().toUpperCase()
    const verifiedName =
      mockKycCase.formData.aadhaarVerifiedName ||
      mockKycCase.formData.fullName ||
      'Karan Gehlot'
    const maskedPan = `••••••${cleanPan.slice(-4)}`
    mockKycCase.formData = {
      ...mockKycCase.formData,
      panNumber: cleanPan,
      panVerified: true,
      panVerifiedName: verifiedName,
      panMasked: maskedPan,
      panMatched: true,
    }
    markMockStepComplete(3)
    return {
      verified: true,
      matched: true,
      verifiedName,
      maskedPan,
    }
  },

  async saveBankDetails({ ifscCode, accountNumber }) {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.put('/kyc/bank-details', { ifscCode, accountNumber })
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    const cleanIfsc = String(ifscCode || '').trim().toUpperCase()
    const bankLookup = {
      SBIN: 'State Bank of India',
      HDFC: 'HDFC Bank',
      ICIC: 'ICICI Bank',
      KKBK: 'Kotak Mahindra Bank',
      UTIB: 'Axis Bank',
    }
    const bankName = bankLookup[cleanIfsc.slice(0, 4)] || 'NYRO Partner Clearing Bank'
    mockKycCase.formData = {
      ...mockKycCase.formData,
      ifscCode: cleanIfsc,
      accountNumber,
      confirmAccountNumber: accountNumber,
      bankName,
    }
    markMockStepComplete(4)
    return { saved: true, bankName, ifscCode: cleanIfsc, accountNumber }
  },

  async uploadMedia({ file, assetType, onUploadProgress }) {
    if (isBackendConfigured()) {
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('assetType', assetType)
        const res = await httpClient.post('/kyc/media/upload', formData, {
          timeout: 180000,
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress,
        })
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    const fileName = file?.name || `${assetType}-${Date.now()}.webm`
    mockKycCase.media = {
      ...mockKycCase.media,
      [assetType]: {
        status: MEDIA_UPLOAD_STATES.UPLOADED,
        fileName,
        url: '',
      },
    }
    const allUploaded = Object.values(mockKycCase.media).every(
      (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED
    )
    if (allUploaded) {
      markMockStepComplete(5)
    }
    return {
      assetType,
      status: MEDIA_UPLOAD_STATES.UPLOADED,
      fileName,
    }
  },

  async getMediaStatus() {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.get('/kyc/media/status')
        return res?.data || res
      } catch (err) {
        if (err?.status === 404) {
          return { media: {} }
        }
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    return { media: { ...mockKycCase.media } }
  },

  async restartMedia() {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.post('/kyc/media/restart')
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    mockKycCase.status = KYC_STATUSES.PENDING
    mockKycCase.isRestartFlow = true
    mockKycCase.currentStep = 5
    mockKycCase.completedSteps = [1, 2, 3, 4]
    mockKycCase.media = {
      [MEDIA_ASSET_TYPES.SELFIE]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
      [MEDIA_ASSET_TYPES.CONSENT_VIDEO]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
      [MEDIA_ASSET_TYPES.SHOP_IMAGE]: { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '' },
    }
    mockKycCase.formData.agreedTerms = false
    mockKycCase.formData.agreedDataProcessing = false
    mockKycCase.formData.agreedCreditCheck = false
    return {
      status: KYC_STATUSES.PENDING,
      currentStep: 5,
      isRestartFlow: true,
    }
  },

  async getAgreement() {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.get('/kyc/agreement')
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    return {
      agreementCode: 'NYRO-MERCHANT-MSA',
      agreementVersion: '2026.1',
      title: 'NYRO Merchant Onboarding & RBI Compliance Agreement',
      content:
        'By proceeding, you authorize NYRO Technologies Pvt Ltd and its banking/NPCI sponsor partners to verify your Aadhaar, PAN, settlement bank account, and commercial premises in accordance with RBI Master Directions on Know Your Customer (KYC) and Payment Aggregator guidelines.',
    }
  },

  async acceptAgreement({ accepted = true, agreementCode, agreementVersion }) {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.post('/kyc/agreement/accept', {
          accepted,
          agreementCode,
          agreementVersion,
        })
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    mockKycCase.formData = {
      ...mockKycCase.formData,
      agreedTerms: true,
      agreedDataProcessing: true,
      agreedCreditCheck: true,
      agreementCode: agreementCode || 'NYRO-MERCHANT-MSA',
      agreementVersion: agreementVersion || '2026.1',
    }
    markMockStepComplete(6)
    return { accepted: true, stepCompleted: 6 }
  },

  async submitKyc({ confirm = true, notes = '' }) {
    if (isBackendConfigured()) {
      try {
        const res = await httpClient.post('/kyc/submit', { confirm, notes })
        return res?.data || res
      } catch (err) {
        if (!shouldUseOfflineFallback(err)) throw err
      }
    }
    mockKycCase.hasCase = true
    mockKycCase.status = KYC_STATUSES.UNDER_REVIEW
    mockKycCase.completedSteps = [1, 2, 3, 4, 5, 6, 7]
    mockKycCase.formData.notes = notes
    return {
      status: KYC_STATUSES.UNDER_REVIEW,
      referenceId: mockKycCase.referenceId,
    }
  },
}
