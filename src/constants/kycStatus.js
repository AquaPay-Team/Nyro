/**
 * KYC Onboarding & Verification Status Policy
 */
export const KYC_STATUSES = Object.freeze({
  NOT_SUBMITTED: 'not_submitted',
  PENDING: 'pending',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  VERIFIED: 'verified',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
})

export const KYC_UNLOCKED_STATUSES = Object.freeze([
  KYC_STATUSES.APPROVED,
  KYC_STATUSES.COMPLETED,
  KYC_STATUSES.VERIFIED,
])

export function normalizeKycStatus(status) {
  if (!status) return KYC_STATUSES.NOT_SUBMITTED
  return String(status).trim().toLowerCase().replace(/[\s-]+/g, '_')
}

export function isKycUnlocked(status) {
  return KYC_UNLOCKED_STATUSES.includes(normalizeKycStatus(status))
}

export function isKycApproved(status) {
  const normalized = normalizeKycStatus(status)
  return normalized === KYC_STATUSES.APPROVED || normalized === KYC_STATUSES.VERIFIED || normalized === KYC_STATUSES.COMPLETED
}

export function isKycRejected(status) {
  return normalizeKycStatus(status) === KYC_STATUSES.REJECTED
}
