import { describe, it, expect } from 'vitest'
import { interpretKycStatus, currentMediaState } from '../features/kyc/utils/kycFlow'
import { KYC_STATUSES, MEDIA_ASSET_TYPES, MEDIA_UPLOAD_STATES } from '../features/kyc/model/kycStatus'

describe('interpretKycStatus & currentMediaState', () => {
  it('starts at Step 1 wizard when hasCase is false', () => {
    const res = interpretKycStatus({ hasCase: false })
    expect(res.view).toBe('wizard')
    expect(res.currentStep).toBe(1)
    expect(res.completedSteps).toEqual([])
    expect(res.lockedBeforeStep).toBe(1)
  })

  it('routes pending status to the first incomplete step in [1..7]', () => {
    const res = interpretKycStatus({
      hasCase: true,
      status: KYC_STATUSES.PENDING,
      completedSteps: [1, 2, 3],
    })
    expect(res.view).toBe('wizard')
    expect(res.currentStep).toBe(4)
    expect(res.completedSteps).toEqual([1, 2, 3])
  })

  it('maps rejected status to rejected view with Steps 1-4 locked', () => {
    const res = interpretKycStatus({
      hasCase: true,
      status: KYC_STATUSES.REJECTED,
      rejectionReason: 'Blurred shop photo',
    })
    expect(res.view).toBe('rejected')
    expect(res.currentStep).toBe(5)
    expect(res.lockedBeforeStep).toBe(5)
    expect(res.rejectionReason).toBe('Blurred shop photo')
  })

  it('maps submitted, under_review, and approved statuses cleanly', () => {
    expect(
      interpretKycStatus({ hasCase: true, status: KYC_STATUSES.SUBMITTED }).view
    ).toBe('submitted')
    expect(
      interpretKycStatus({ hasCase: true, status: KYC_STATUSES.UNDER_REVIEW }).view
    ).toBe('submitted')
    expect(
      interpretKycStatus({ hasCase: true, status: KYC_STATUSES.APPROVED }).view
    ).toBe('approved')
  })

  it('normalizes media upload statuses via currentMediaState', () => {
    const media = currentMediaState({
      media: {
        selfie: { uploaded: true, fileName: 'selfie.png' },
        consent_video: { status: 'failed', error: 'Too large' },
      },
    })
    expect(media[MEDIA_ASSET_TYPES.SELFIE].status).toBe(MEDIA_UPLOAD_STATES.UPLOADED)
    expect(media[MEDIA_ASSET_TYPES.CONSENT_VIDEO].status).toBe(MEDIA_UPLOAD_STATES.FAILED)
    expect(media[MEDIA_ASSET_TYPES.SHOP_IMAGE].status).toBe(MEDIA_UPLOAD_STATES.IDLE)
  })
})
