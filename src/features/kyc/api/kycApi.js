import { httpClient } from '../../../core/http/apiClient'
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

export const kycApi = {
  async getStatus() {
    const res = await httpClient.get('/kyc/status')
    return res?.data || res
  },

  async saveBasicDetails(payload) {
    const res = await httpClient.put('/kyc/basic-details', {
      businessType: payload.businessType,
      shopAddress: payload.shopAddress,
    })
    return res?.data || res
  },

  async requestStep1Otp() {
    const res = await httpClient.post('/kyc/basic-details/request-otp')
    return res?.data || res
  },

  async verifyStep1Otp(payload) {
    const cleanOtp = String(payload?.otp || '').trim()
    const res = await httpClient.post('/kyc/basic-details/verify-otp', {
      otp: cleanOtp,
    })
    return res?.data || res
  },

  async initiateAadhaarSession() {
    const res = await httpClient.post('/kyc/digilocker/aadhaar/initiate', {
      consent: true,
    })
    return res?.data || res
  },

  async getAadhaarStatus(params = {}) {
    const sid = typeof params?.sessionId === 'string' ? params.sessionId.trim() : ''
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sid)
    const res = await httpClient.get(
      '/kyc/digilocker/aadhaar/status',
      isUuid ? { params: { sessionId: sid } } : undefined,
    )
    return res?.data || res
  },

  async resetAadhaarSession() {
    const res = await httpClient.post('/kyc/digilocker/aadhaar/reset')
    return res?.data || res
  },

  async verifyPan({ panNumber, consent = true }) {
    const res = await httpClient.post(
      '/kyc/pan/verify',
      { panNumber, consent },
      { timeout: 180000 },
    )
    return res?.data || res
  },

  async saveBankDetails({ ifscCode, accountNumber }) {
    const res = await httpClient.put('/kyc/bank-details', { ifscCode, accountNumber })
    return res?.data || res
  },

  async uploadMedia({ file, assetType, onUploadProgress }) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('assetType', assetType)
    const res = await httpClient.post('/kyc/media/upload', formData, {
      timeout: 180000,
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    })
    return res?.data || res
  },

  async getMediaStatus() {
    try {
      const res = await httpClient.get('/kyc/media/status')
      return res?.data || res
    } catch (err) {
      if (err?.status === 404) {
        return { media: {} }
      }
      throw err
    }
  },

  async restartMedia() {
    const res = await httpClient.post('/kyc/media/restart')
    return res?.data || res
  },

  async getAgreement() {
    const res = await httpClient.get('/kyc/agreement')
    return res?.data || res
  },

  async acceptAgreement({ accepted = true, agreementCode, agreementVersion }) {
    const res = await httpClient.post('/kyc/agreement/accept', {
      accepted,
      agreementCode,
      agreementVersion,
    })
    return res?.data || res
  },

  async submitKyc({ confirm = true, notes = '' }) {
    const res = await httpClient.post('/kyc/submit', { confirm, notes })
    return res?.data || res
  },
}
