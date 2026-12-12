import { useState, useEffect, useRef, useMemo } from 'react'
import { toast } from 'sonner'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  FileText,
  Lightbulb,
  Loader2,
  Mic,
  Store,
  UploadCloud,
  UserCheck,
  Video,
  Volume2,
} from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'
import { MEDIA_ASSET_TYPES, MEDIA_UPLOAD_STATES } from '../model/kycStatus'
import { currentMediaState } from '../utils/kycFlow'
import { buildConsentScripts, resolveActualPersonName } from '../utils/consentScripts'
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
    description: 'Read the consent script aloud and record live or upload a video in the media player below.',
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

const VIDEO_CUE_ITEMS = [
  { label: 'Well-lit area', icon: Lightbulb, iconColor: '#f59e0b' },
  { label: 'Face visible', icon: UserCheck, iconColor: '#0284c7' },
  { label: 'Speak clearly', icon: Mic, iconColor: '#059669' },
  { label: 'Show ID to camera', icon: CreditCard, iconColor: '#4f46e5' },
]

/**
 * Step 5: Upload Documents (AquaPay-style 2-tab layout: 1. Consent Scripts | 2. Upload Files).
 */
export default function Step5MediaUploads({
  formData = {},
  actualName = '',
  applicantName,
  lockedBeforeStep = 1,
  onPrev,
  onNext,
  onStepComplete,
}) {
  const [activeTab, setActiveTab] = useState('scripts') // 'scripts' | 'upload'
  const [mediaMap, setMediaMap] = useState(() => currentMediaState({}))
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const [speakingScriptId, setSpeakingScriptId] = useState(null)
  const localObjectUrlsRef = useRef({})

  const effectiveName = resolveActualPersonName(
    formData?.aadhaarVerifiedName,
    formData?.fullName,
    actualName,
    applicantName,
  )
  const effectiveAadhaar = formData?.aadhaarMasked || ''
  const effectivePan = formData?.panNumber || ''
  const effectivePanMasked = formData?.panMasked || ''

  const { scripts } = useMemo(
    () =>
      buildConsentScripts({
        applicantName: effectiveName,
        aadhaarMasked: effectiveAadhaar,
        panNumber: effectivePan,
        panMasked: effectivePanMasked,
      }),
    [effectiveName, effectiveAadhaar, effectivePan, effectivePanMasked],
  )

  useEffect(() => {
    let active = true
    kycApi
      .getMediaStatus()
      .then((res) => {
        if (!active) return
        const restored = currentMediaState(res)
        setMediaMap(restored)
        const hasAnyUploaded = Object.values(restored).some(
          (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED,
        )
        if (hasAnyUploaded) {
          setActiveTab('upload')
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
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const handleToggleVoicePrompt = (script) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    if (speakingScriptId === script.id) {
      window.speechSynthesis.cancel()
      setSpeakingScriptId(null)
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(script.text)
    utterance.lang = script.lang
    utterance.rate = 0.95
    utterance.onend = () => setSpeakingScriptId(null)
    utterance.onerror = () => setSpeakingScriptId(null)
    setSpeakingScriptId(script.id)
    window.speechSynthesis.speak(utterance)
  }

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
        const allDone = Object.values(next).every(
          (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED,
        )
        if (allDone) {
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
    (item) => item.status === MEDIA_UPLOAD_STATES.UPLOADED,
  )
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  return (
    <div className="space-y-5">
      {/* Header matching AquaPay Upload Documents */}
      <div>
        <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--nyro-text-primary)' }}>
          Upload Documents
        </h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--nyro-text-muted)' }}>
          Upload your media &amp; business documents to verify your profile
        </p>
      </div>

      {/* Horizontal Sub-Tabs: 1. Consent Scripts | 2. Upload Files */}
      <div className="flex items-center gap-6 border-b" style={{ borderColor: 'var(--nyro-border)' }}>
        <button
          type="button"
          onClick={() => setActiveTab('scripts')}
          className="inline-flex items-center gap-2 pb-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors"
          style={{
            borderColor: activeTab === 'scripts' ? '#0284c7' : 'transparent',
            color: activeTab === 'scripts' ? '#0284c7' : 'var(--nyro-text-muted)',
          }}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>1. Consent Scripts</span>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
            style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}
          >
            Read Aloud
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className="inline-flex items-center gap-2 pb-2.5 text-xs font-bold border-b-2 cursor-pointer transition-colors"
          style={{
            borderColor: activeTab === 'upload' ? '#0284c7' : 'transparent',
            color: activeTab === 'upload' ? '#0284c7' : 'var(--nyro-text-muted)',
          }}
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>2. Upload Files</span>
          <span
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: allUploaded ? 'var(--nyro-success)' : '#10b981',
            }}
          />
        </button>
      </div>

      {isLoadingStatus ? (
        <div className="py-6 flex items-center gap-2 text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Restoring uploaded media status...</span>
        </div>
      ) : activeTab === 'scripts' ? (
        <div className="space-y-4">
          {/* 4 Recording Tips Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {VIDEO_CUE_ITEMS.map((item) => {
              const CueIcon = item.icon
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{
                    borderColor: 'var(--nyro-border)',
                    backgroundColor: 'var(--nyro-elevated)',
                    color: 'var(--nyro-text-primary)',
                  }}
                >
                  <CueIcon className="w-3.5 h-3.5" style={{ color: item.iconColor }} />
                  <span>{item.label}</span>
                </span>
              )
            })}
          </div>

          {/* Multilingual Consent Script Cards (English, Hindi, Gujarati) */}
          <div className="space-y-4">
            {scripts.map((script) => (
              <div
                key={script.id}
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--nyro-surface)',
                  borderColor: 'var(--nyro-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                      style={script.badgeStyle}
                    >
                      {script.code}
                    </span>
                    <span
                      className="text-xs font-bold tracking-wide"
                      style={{ color: 'var(--nyro-text-primary)' }}
                    >
                      {script.header}
                    </span>
                  </div>

                  {canSpeak && (
                    <button
                      type="button"
                      onClick={() => handleToggleVoicePrompt(script)}
                      className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer hover:opacity-80"
                      style={{ color: '#0284c7' }}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingScriptId === script.id ? 'Stop Voice' : 'Voice Prompt'}</span>
                    </button>
                  )}
                </div>

                <div
                  className="rounded-xl border p-4 text-xs sm:text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--nyro-elevated)',
                    borderColor: 'var(--nyro-border)',
                    color: 'var(--nyro-text-primary)',
                  }}
                >
                  {script.parts.map((part, idx) =>
                    typeof part === 'string' ? (
                      <span key={idx}>{part}</span>
                    ) : (
                      <span
                        key={idx}
                        className="font-bold underline decoration-sky-500 underline-offset-2 text-sky-700 dark:text-sky-300"
                      >
                        {part.highlight}
                      </span>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer shadow-xs hover:opacity-95"
              style={{ backgroundColor: '#0f172a' }}
            >
              <span>Proceed to Upload Documents</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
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
                    applicantName={effectiveName}
                    aadhaarMasked={effectiveAadhaar}
                    panNumber={effectivePan}
                    panMasked={effectivePanMasked}
                    uploadedMedia={assetState}
                    onCaptureComplete={(file) => uploadSingleAsset(MEDIA_ASSET_TYPES.CONSENT_VIDEO, file)}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Step 5 Footer */}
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
          <span>Previous Step</span>
        </button>

        <button
          type="button"
          disabled={!allUploaded}
          onClick={() => {
            onStepComplete?.(5, true)
            onNext?.()
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#0ea5e9' }}
        >
          <span>Continue to Step 6</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
