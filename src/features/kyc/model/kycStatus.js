export {
  KYC_STATUSES,
  KYC_UNLOCKED_STATUSES,
  normalizeKycStatus,
  isKycUnlocked,
  isKycApproved,
  isKycRejected,
} from '../../../constants/kycStatus'

export const MEDIA_ASSET_TYPES = Object.freeze({
  SELFIE: 'selfie',
  CONSENT_VIDEO: 'consent_video',
  SHOP_IMAGE: 'shop_image',
})

export const MEDIA_UPLOAD_STATES = Object.freeze({
  IDLE: 'idle',
  UPLOADING: 'uploading',
  UPLOADED: 'uploaded',
  FAILED: 'failed',
})
