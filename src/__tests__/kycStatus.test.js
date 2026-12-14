import { describe, it, expect } from 'vitest'
import {
  KYC_STATUSES,
  isKycUnlocked,
  isKycApproved,
  isKycRejected,
} from '../constants/kycStatus'

describe('KYC status policy', () => {
  it('unlocks dashboard routes strictly after Admin KYC approval', () => {
    expect(isKycUnlocked(KYC_STATUSES.APPROVED)).toBe(true)
    expect(isKycUnlocked(KYC_STATUSES.COMPLETED)).toBe(true)
    expect(isKycUnlocked(KYC_STATUSES.VERIFIED)).toBe(true)
  })

  it('keeps dashboard locked while verification is pending, submitted, under review, or rejected', () => {
    expect(isKycUnlocked(KYC_STATUSES.NOT_SUBMITTED)).toBe(false)
    expect(isKycUnlocked(KYC_STATUSES.PENDING)).toBe(false)
    expect(isKycUnlocked(KYC_STATUSES.SUBMITTED)).toBe(false)
    expect(isKycUnlocked('under-review')).toBe(false)
    expect(isKycUnlocked(KYC_STATUSES.REJECTED)).toBe(false)
    expect(isKycUnlocked(null)).toBe(false)
  })

  it('distinguishes final approved and rejected states cleanly', () => {
    expect(isKycApproved(KYC_STATUSES.APPROVED)).toBe(true)
    expect(isKycApproved(KYC_STATUSES.SUBMITTED)).toBe(false)
    expect(isKycRejected(KYC_STATUSES.REJECTED)).toBe(true)
    expect(isKycRejected(KYC_STATUSES.PENDING)).toBe(false)
  })
})
