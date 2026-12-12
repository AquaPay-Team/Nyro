import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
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
    accept: 'image/jpeg,image/png,image/webp,image/*',
    icon: Camera,
  },
  {
    key: MEDIA_ASSET_TYPES.CONSENT_VIDEO,
    title: '2. Consent Video Clip',
    description: 'Read the user consent declaration aloud and record live or upload a video in the media player below.',
    accept: 'video/*',
    icon: Video,
  },
  {
    key: MEDIA_ASSET_TYPES.SHOP_IMAGE,
    title: '3. Commercial Premise Photo',
    description: 'Exterior/interior photo of your shop or merchant desk counter.',
    accept: 'image/jpeg,image/png,image/webp,image/*',
    icon: Store,
  },
]

/**
 * Step 5: Media Uploads & Live Video KYC (manages its own Prev / Next footer).
 */
export default function Step5MediaUploads({
  applicantName,
  businessType,
  lockedBeforeStep = 1,
  onPrev,
  onNext,
  onStepComplete,
}) {
  const [mediaMap, setMediaMap] = useState(() => currentMediaState({}))
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const localObjectUrlsRef = useRef({})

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

  useEffect(() => {
    const urlsMap = localObjectUrlsRef.current
    return () => {
      Object.values(urlsMap).forEach((url) => {
        if (url) URL.revokeObjectURL(url)
      })
    }
  }, [])

  const uploadSingleAsset = async (assetType, file) => {
    if (!file) return

    let nextLocalUrl = ''
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      if (localObjectUrlsRef.current[assetType]) {
        URL.revokeObjectURL(localObjectUrlsRef.current[assetType])
      }
      nextLocalUrl = URL.createObjectURL(file)
      localObjectUrlsRef.current[assetType] = nextLocalUrl
    }

    setMediaMap((prev) => ({
      ...prev,
      [assetType]: {
        status: MEDIA_UPLOAD_STATES.UPLOADING,
        fileName: file.name,
        url: nextLocalUrl || prev[assetType]?.url || '',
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
            url: nextLocalUrl || res?.url || prev[assetType]?.url || '',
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

  return (
    <div className="space-y-5">
      <div className="border-b pb-3" style={{ borderColor: 'var(--nyro-border)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          Step 5: Media Uploads &amp; Live Video KYC
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Upload all 3 required verification media items: 1. Selfie → 2. Consent Video → 3. Shop Photo.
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
            const isConsentVideoCard = card.key === MEDIA_ASSET_TYPES.CONSENT_VIDEO

            return (
              <div
                key={card.key}
                className="rounded-2xl border p-4 space-y-3 transition-opacity"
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
                        {card.description}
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
                    {!isConsentVideoCard && isUploaded && assetState.url && (
                      <img
                        src={assetState.url}
                        alt={card.title}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                        className="w-12 h-12 rounded-lg object-cover border"
                        style={{ borderColor: 'var(--nyro-border)' }}
                      />
                    )}

                    {isUploaded && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: 'var(--nyro-success)' }}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Uploaded</span>
                      </span>
                    )}

                    {!isConsentVideoCard ? (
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
                          disabled={isUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            if (file) uploadSingleAsset(card.key, file)
                          }}
                          className="hidden"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>

                {isConsentVideoCard && (
                  <LiveVideoKycRecorder
                    applicantName={applicantName}
                    businessType={businessType}
                    uploadedMedia={assetState}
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
