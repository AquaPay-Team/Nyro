import {
  KYC_STATUSES,
  MEDIA_ASSET_TYPES,
  MEDIA_UPLOAD_STATES,
  normalizeKycStatus,
} from '../model/kycStatus'

export const TOTAL_KYC_STEPS = 7

/**
 * Normalizes media upload response into per-asset status objects.
 */
export function currentMediaState(payload) {
  const source = payload?.media || payload?.assets || payload || {}
  const assets = [
    MEDIA_ASSET_TYPES.SELFIE,
    MEDIA_ASSET_TYPES.CONSENT_VIDEO,
    MEDIA_ASSET_TYPES.SHOP_IMAGE,
  ]

  return assets.reduce((acc, assetKey) => {
    const raw = source?.[assetKey]
    if (!raw) {
      acc[assetKey] = { status: MEDIA_UPLOAD_STATES.IDLE, fileName: '', url: '', error: '' }
    } else if (typeof raw === 'string') {
      acc[assetKey] = {
        status: raw === 'uploaded' ? MEDIA_UPLOAD_STATES.UPLOADED : MEDIA_UPLOAD_STATES.IDLE,
        fileName: raw === 'uploaded' ? `${assetKey}.uploaded` : '',
        url: '',
        error: '',
      }
    } else {
      const uploaded =
        raw.uploaded === true ||
        raw.status === MEDIA_UPLOAD_STATES.UPLOADED ||
        Boolean(raw.url || raw.fileUrl || raw.path)
      acc[assetKey] = {
        status: uploaded
          ? MEDIA_UPLOAD_STATES.UPLOADED
          : raw.status || MEDIA_UPLOAD_STATES.IDLE,
        fileName: raw.fileName || raw.name || (uploaded ? `${assetKey}` : ''),
        url: raw.url || raw.fileUrl || '',
        error: raw.error || '',
      }
    }
    return acc
  }, {})
}

/**
 * Single source of truth state interpreter driven purely by backend GET /kyc/status payload.
 */
export function interpretKycStatus(payload) {
  const data = payload?.data || payload || {}

  if (data.hasCase === false) {
    return {
      hasCase: false,
      status: KYC_STATUSES.NOT_SUBMITTED,
      view: 'wizard',
      currentStep: 1,
      completedSteps: [],
      lockedBeforeStep: 1,
      rejectionReason: '',
      referenceId: '',
    }
  }

  const status = normalizeKycStatus(data.status || data.kycStatus || KYC_STATUSES.PENDING)

  const rawCompleted = Array.isArray(data.completedSteps)
    ? data.completedSteps.map(Number).filter((n) => n >= 1 && n <= TOTAL_KYC_STEPS)
    : []

  const stepFlags = data.steps || {}
  const derivedCompleted = [...new Set(rawCompleted)]
  if (derivedCompleted.length === 0) {
    for (let s = 1; s <= TOTAL_KYC_STEPS; s++) {
      if (stepFlags[`step${s}`] === true || stepFlags[String(s)] === true) {
        derivedCompleted.push(s)
      }
    }
  }
  derivedCompleted.sort((a, b) => a - b)

  if (status === KYC_STATUSES.REJECTED) {
    return {
      hasCase: true,
      status,
      view: 'rejected',
      currentStep: 5,
      completedSteps: [1, 2, 3, 4],
      lockedBeforeStep: 5,
      rejectionReason:
        data.rejectionReason ||
        data.remarks ||
        'Uploaded verification media did not pass compliance review. Please restart from Step 5.',
      referenceId: data.referenceId || data.caseId || '',
    }
  }

  if (status === KYC_STATUSES.SUBMITTED || status === KYC_STATUSES.UNDER_REVIEW) {
    return {
      hasCase: true,
      status,
      view: 'submitted',
      currentStep: 7,
      completedSteps: [1, 2, 3, 4, 5, 6, 7],
      lockedBeforeStep: 1,
      rejectionReason: '',
      referenceId: data.referenceId || data.caseId || 'NYRO-KYC-2026-0132',
    }
  }

  if (
    status === KYC_STATUSES.APPROVED ||
    status === KYC_STATUSES.COMPLETED ||
    status === KYC_STATUSES.VERIFIED
  ) {
    return {
      hasCase: true,
      status,
      view: 'approved',
      currentStep: 7,
      completedSteps: [1, 2, 3, 4, 5, 6, 7],
      lockedBeforeStep: 1,
      rejectionReason: '',
      referenceId: data.referenceId || data.caseId || 'NYRO-KYC-2026-0132',
    }
  }

  // Pending wizard: jump to first incomplete step in [1..7]
  let firstIncomplete = 1
  for (let s = 1; s <= TOTAL_KYC_STEPS; s++) {
    if (!derivedCompleted.includes(s)) {
      firstIncomplete = s
      break
    }
    if (s === TOTAL_KYC_STEPS) {
      firstIncomplete = TOTAL_KYC_STEPS
    }
  }

  const explicitStep = Number(data.currentStep)
  const resolvedStep =
    explicitStep >= 1 && explicitStep <= TOTAL_KYC_STEPS ? explicitStep : firstIncomplete

  return {
    hasCase: true,
    status,
    view: 'wizard',
    currentStep: resolvedStep,
    completedSteps: derivedCompleted,
    lockedBeforeStep: data.isRestartFlow ? 5 : 1,
    rejectionReason: '',
    referenceId: data.referenceId || data.caseId || '',
  }
}
