import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  Lock,
  Store,
  UploadCloud,
  Video,
} from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'
import { MEDIA_ASSET_TYPES, MEDIA_UPLOAD_STATES } from '../model/kycStatus'
import { currentMediaState } from '../utils/kycFlow'
import LiveVideoKycRecorder from './LiveVideoKycRecorder'

const ASSET_CARDS = [
  {
    key: MEDIA_ASSET_TYPES.SELFIE,
    title: '1. Signatory Photo (Selfie)',
    description: 'Clear passport-style photo or selfie of the authorized merchant.',
    accept: 'image/*',
    icon: Camera,
  },
  {
    key: MEDIA_ASSET_TYPES.CONSENT_VIDEO,
    title: '2. Consent Video Clip',
    description: 'Upload a short consent clip or record live using the recorder below.',
    accept: 'video/*',
    icon: Video,
  },
  {
    key: MEDIA_ASSET_TYPES.SHOP_IMAGE,
    title: '3. Commercial Premise Photo',
    description: 'Exterior/interior photo of your shop or merchant desk counter.',
    accept: 'image/*',
    icon: Store,
  },
]

/**
 * Step 5: Media Uploads & Live Video KYC (manages its own Prev / Next footer).
 */
export default function Step5MediaUploads({
  applicantName,
  lockedBeforeStep = 1,
  onPrev,
  onNext,
  onStepComplete,
}) {
  const [mediaMap, setMediaMap] = useState(() => currentMediaState({}))
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)

  useEffect(() => {
    let active = true
    kycApi
      .getMediaStatus()
      .then((res) => {
        if (active) {
          setMediaMap(currentMediaState(res))
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingStatus(false)
      })
    return () => {
      active = false
    }
  }, [])

  const uploadSingleAsset = async (assetType, file) => {
    if (!file) return
    setMediaMap((prev) => ({
      ...prev,
      [assetType]: {
        status: MEDIA_UPLOAD_STATES.UPLOADING,
        fileName: file.name,
        url: '',
        error: '',
      },
    }))

    try {
      const res = await kycApi.uploadMedia({ file, assetType })
      setMediaMap((prev) => {
        const next = {
          ...prev,
          [assetType]: {
            status: MEDIA_UPLOAD_STATES.UPLOADED,
            fileName: res?.fileName || file.name,
            url: res?.url || '',
            error: '',
          },
        }
        const allUploaded = Object.values(next).every(
          (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED
        )
        if (allUploaded) {
          onStepComplete?.(5, false)
        }
        return next
      })
      toast.success(`${assetType.replace('_', ' ')} uploaded successfully.`)
    } catch (err) {
      const { message } = parseApiError(err, 'Upload failed. Please retry.')
      setMediaMap((prev) => ({
        ...prev,
        [assetType]: {
          ...prev[assetType],
          status: MEDIA_UPLOAD_STATES.FAILED,
          error: message,
        },
      }))
      toast.error(message)
    }
  }

  const allUploaded = Object.values(mediaMap).every(
    (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED
  )
  const selfieUploaded =
    mediaMap[MEDIA_ASSET_TYPES.SELFIE]?.status === MEDIA_UPLOAD_STATES.UPLOADED
  const videoUploaded =
    mediaMap[MEDIA_ASSET_TYPES.CONSENT_VIDEO]?.status === MEDIA_UPLOAD_STATES.UPLOADED

  return (
    <div className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 5: Media Uploads &amp; Live Video KYC
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Complete in sequence: 1. Upload Selfie → 2. Record Live Video KYC → 3. Upload Shop Photo.
        </p>
      </div>

      {isLoadingStatus ? (
        <div className="py-6 flex items-center gap-2 text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Restoring uploaded media status...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {ASSET_CARDS.map((card) => {
            const Icon = card.icon
            const assetState = mediaMap[card.key] || { status: MEDIA_UPLOAD_STATES.IDLE }
            const isUploading = assetState.status === MEDIA_UPLOAD_STATES.UPLOADING
            const isUploaded = assetState.status === MEDIA_UPLOAD_STATES.UPLOADED
            const isFailed = assetState.status === MEDIA_UPLOAD_STATES.FAILED
            const isCardLocked =
              (card.key === MEDIA_ASSET_TYPES.CONSENT_VIDEO && !selfieUploaded && !isUploaded) ||
              (card.key === MEDIA_ASSET_TYPES.SHOP_IMAGE && !videoUploaded && !isUploaded)
            const lockHint =
              card.key === MEDIA_ASSET_TYPES.CONSENT_VIDEO
                ? 'Upload your Selfie above first to open the Live Video KYC camera.'
                : 'Complete your Live Video KYC above first to unlock Shop Photo upload.'

            return (
              <div
                key={card.key}
                className={`rounded-2xl border p-4 space-y-3 transition-opacity ${
                  isCardLocked ? 'opacity-65' : ''
                }`}
                style={{
                  backgroundColor: 'var(--nyro-surface)',
                  borderColor: isUploaded
                    ? 'var(--nyro-success)'
                    : isFailed
                      ? 'var(--nyro-danger)'
                      : 'var(--nyro-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--nyro-elevated)',
                        color: isUploaded ? 'var(--nyro-success)' : 'var(--nyro-primary)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
                        {card.title}
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
                        {isCardLocked ? lockHint : card.description}
                      </p>
                      {assetState.fileName && (
                        <p className="text-[11px] mt-1 font-medium" style={{ color: 'var(--nyro-accent)' }}>
                          File: {assetState.fileName}
                        </p>
                      )}
                      {isFailed && assetState.error && (
                        <p className="text-[11px] mt-1 flex items-center gap-1" style={{ color: 'var(--nyro-danger)' }}>
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{assetState.error}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isUploaded && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: 'var(--nyro-success)' }}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Uploaded</span>
                      </span>
                    )}

                    {isCardLocked ? (
                      <span
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-not-allowed"
                        style={{
                          borderColor: 'var(--nyro-border)',
                          backgroundColor: 'var(--nyro-elevated)',
                          color: 'var(--nyro-text-muted)',
                        }}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </span>
                    ) : (
                      <label
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                        style={{
                          borderColor: 'var(--nyro-border)',
                          backgroundColor: 'var(--nyro-elevated)',
                          color: 'var(--nyro-text-primary)',
                        }}
                      >
                        {isUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isUploading ? 'Uploading...' : isUploaded ? 'Replace File' : 'Upload File'}
                        </span>
                        <input
                          type="file"
                          accept={card.accept}
                          disabled={isUploading || isCardLocked}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) uploadSingleAsset(card.key, file)
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {card.key === MEDIA_ASSET_TYPES.CONSENT_VIDEO && !isCardLocked && (
                  <LiveVideoKycRecorder
                    applicantName={applicantName}
                    onCaptureComplete={(file) => uploadSingleAsset(MEDIA_ASSET_TYPES.CONSENT_VIDEO, file)}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Step 5 Internal Footer */}
      <div
        className="flex items-center justify-between pt-4 border-t"
        style={{ borderColor: 'var(--nyro-border)' }}
      >
        <button
          type="button"
          disabled={4 < lockedBeforeStep}
          onClick={onPrev}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
            backgroundColor: 'var(--nyro-surface)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          disabled={!allUploaded}
          onClick={() => {
            onStepComplete?.(5, true)
            onNext?.()
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: 'var(--nyro-primary)' }}
        >
          <span>Continue to Step 6</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
