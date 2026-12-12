import { useState, useRef, useEffect, useMemo } from 'react'
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  CircleStop,
  FileVideo,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Upload,
  UploadCloud,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { MEDIA_UPLOAD_STATES } from '../model/kycStatus'
import { buildConsentScripts } from '../utils/consentScripts'

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
])
const MAX_VIDEO_BYTES = 20 * 1024 * 1024

function formatDuration(totalSeconds) {
  const safe = Number.isFinite(totalSeconds) && totalSeconds >= 0 ? Math.floor(totalSeconds) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins < 10 ? `0${mins}` : mins}:${secs < 10 ? `0${secs}` : secs}`
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function resolveRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: 'video/webm', ext: 'webm' }
  }
  const candidates = [
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ]
  return candidates.find((c) => MediaRecorder.isTypeSupported(c.mimeType)) || { mimeType: 'video/webm', ext: 'webm' }
}

/**
 * Step 5 Consent Video Media Player:
 * - Shows personalized English / Hindi / Gujarati Consent Script with read-aloud option & confirmation checkbox
 * - Supports live WebRTC recording (with teleprompter) OR uploading/dropping a pre-recorded video
 * - Includes interactive HTML5 video playback controls before and after upload.
 */
export default function LiveVideoKycRecorder({
  applicantName,
  aadhaarMasked,
  panNumber,
  panMasked,
  uploadedMedia,
  onCaptureComplete,
}) {
  const liveVideoRef = useRef(null)
  const playbackVideoRef = useRef(null)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const fileInputRef = useRef(null)

  const [inputMode, setInputMode] = useState('record') // 'record' | 'upload'
  const [selectedLang, setSelectedLang] = useState('en')
  const [recorderState, setRecorderState] = useState('idle') // 'idle' | 'ready' | 'recording' | 'preview'
  const [seconds, setSeconds] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [consentConfirmed, setConsentConfirmed] = useState(false)
  const [consentWarning, setConsentWarning] = useState(false)
  const [mediaError, setMediaError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  // Playback media player state
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const { scripts } = useMemo(
    () => buildConsentScripts({ applicantName, aadhaarMasked, panNumber, panMasked }),
    [applicantName, aadhaarMasked, panNumber, panMasked],
  )
  const activeScript = scripts.find((s) => s.id === selectedLang) || scripts[0]

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      stopTracks()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    if ((recorderState === 'ready' || recorderState === 'recording') && liveVideoRef.current && streamRef.current) {
      liveVideoRef.current.srcObject = streamRef.current
    }
  }, [recorderState])

  useEffect(() => {
    if (recorderState !== 'recording') return
    const timer = setInterval(() => {
      setSeconds((s) => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [recorderState])

  const isUploading = uploadedMedia?.status === MEDIA_UPLOAD_STATES.UPLOADING
  const isUploaded = uploadedMedia?.status === MEDIA_UPLOAD_STATES.UPLOADED
  const activeVideoUrl = previewUrl || uploadedMedia?.url || ''
  const prevStatusRef = useRef(uploadedMedia?.status)

  useEffect(() => {
    const prev = prevStatusRef.current
    prevStatusRef.current = uploadedMedia?.status
    if (prev !== MEDIA_UPLOAD_STATES.UPLOADED && uploadedMedia?.status === MEDIA_UPLOAD_STATES.UPLOADED) {
      setSelectedFile(null)
      setPreviewUrl('')
      setRecorderState('idle')
    }
  }, [uploadedMedia?.status])

  const toggleSpeakConsent = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(activeScript.text)
    utterance.lang = activeScript.lang
    utterance.rate = 0.95
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    setIsSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const startCamera = async () => {
    setMediaError('')
    setInputMode('record')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaError('Live camera recording is unavailable in this browser. Switch to Upload Video to choose a video file.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      setRecorderState('ready')
    } catch {
      setMediaError('Camera or microphone permission was denied. You can switch to Upload Video instead.')
    }
  }

  const startRecording = () => {
    if (!streamRef.current) return
    setMediaError('')
    chunksRef.current = []
    setSeconds(0)
    const { mimeType, ext } = resolveRecorderMimeType()
    const baseMime = mimeType.split(';')[0]
    const recorder = new MediaRecorder(streamRef.current, { mimeType })
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data)
      }
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: baseMime })
      const file = new File([blob], `consent-video-${Date.now()}.${ext}`, { type: baseMime })
      const url = URL.createObjectURL(blob)
      setSelectedFile(file)
      setPreviewUrl(url)
      setCurrentTime(0)
      setDuration(0)
      setIsPlaying(false)
      setRecorderState('preview')
      stopTracks()
    }
    recorderRef.current = recorder
    recorder.start()
    setRecorderState('recording')
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }

  const loadSelectedVideoFile = (file) => {
    if (!file) return
    setMediaError('')
    const normalizedType = String(file.type || '').toLowerCase()
    const hasVideoExt = /\.(mp4|mov|webm|m4v)$/i.test(file.name || '')
    if (normalizedType && !ALLOWED_VIDEO_TYPES.has(normalizedType) && !hasVideoExt) {
      setMediaError('Unsupported video format. Please upload an MP4, MOV, or WEBM video file.')
      return
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setMediaError('Video file exceeds the 20 MB limit. Please record or choose a shorter clip.')
      return
    }

    stopTracks()
    const url = URL.createObjectURL(file)
    setInputMode('upload')
    setSelectedFile(file)
    setPreviewUrl(url)
    setCurrentTime(0)
    setDuration(0)
    setIsPlaying(false)
    setRecorderState('preview')
  }

  const handleRetakeOrReset = () => {
    stopTracks()
    setPreviewUrl('')
    setSelectedFile(null)
    setSeconds(0)
    setCurrentTime(0)
    setDuration(0)
    setIsPlaying(false)
    setMediaError('')
    setRecorderState('idle')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleUploadSelectedVideo = () => {
    if (!consentConfirmed) {
      setConsentWarning(true)
      setMediaError('Please confirm that you have read the Consent Script before uploading your video.')
      return
    }
    if (!selectedFile || isUploading) return
    setConsentWarning(false)
    setMediaError('')
    onCaptureComplete?.(selectedFile)
  }

  const togglePlayPause = () => {
    const videoEl = playbackVideoRef.current
    if (!videoEl) return
    if (videoEl.paused || videoEl.ended) {
      videoEl.play().catch(() => {})
    } else {
      videoEl.pause()
    }
  }

  const toggleMute = () => {
    const videoEl = playbackVideoRef.current
    if (!videoEl) return
    videoEl.muted = !videoEl.muted
    setIsMuted(videoEl.muted)
  }

  const handleSeek = (e) => {
    const videoEl = playbackVideoRef.current
    const targetTime = Number(e.target.value)
    if (!videoEl || !Number.isFinite(targetTime)) return
    videoEl.currentTime = targetTime
    setCurrentTime(targetTime)
  }

  const showPlaybackPlayer =
    (recorderState === 'preview' && Boolean(activeVideoUrl)) ||
    (recorderState === 'idle' && isUploaded && Boolean(activeVideoUrl))

  const showLiveViewport = recorderState === 'ready' || recorderState === 'recording'
  const showUploadedNoLocalPreview = recorderState === 'idle' && isUploaded && !activeVideoUrl
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  return (
    <div
      className="rounded-xl border p-4 space-y-4"
      style={{
        backgroundColor: 'var(--nyro-elevated)',
        borderColor: 'var(--nyro-border)',
      }}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4" style={{ color: 'var(--nyro-accent)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
            Consent Video Media Player
          </span>
        </div>

        <div className="flex items-center gap-2">
          {recorderState === 'recording' ? (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold tabular-nums text-white"
              style={{ backgroundColor: 'var(--nyro-danger)' }}
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              REC {formatDuration(seconds)}
            </span>
          ) : (
            <div
              className="inline-flex rounded-lg border p-0.5 text-[11px] font-semibold"
              style={{
                borderColor: 'var(--nyro-border)',
                backgroundColor: 'var(--nyro-surface)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setInputMode('record')
                  setMediaError('')
                }}
                disabled={isUploading || showLiveViewport}
                className="px-2.5 py-1 rounded-md cursor-pointer transition-colors disabled:opacity-60"
                style={{
                  backgroundColor: inputMode === 'record' ? 'var(--nyro-primary)' : 'transparent',
                  color: inputMode === 'record' ? '#ffffff' : 'var(--nyro-text-muted)',
                }}
              >
                Record Live
              </button>
              <button
                type="button"
                onClick={() => {
                  stopTracks()
                  if (showLiveViewport) setRecorderState('idle')
                  setInputMode('upload')
                  setMediaError('')
                }}
                disabled={isUploading}
                className="px-2.5 py-1 rounded-md cursor-pointer transition-colors disabled:opacity-60"
                style={{
                  backgroundColor: inputMode === 'upload' ? 'var(--nyro-primary)' : 'transparent',
                  color: inputMode === 'upload' ? '#ffffff' : 'var(--nyro-text-muted)',
                }}
              >
                Upload Video
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Consent Script Teleprompter & Checkbox */}
      <div
        className="rounded-xl border p-3.5 space-y-2.5 transition-colors"
        style={{
          backgroundColor: 'var(--nyro-surface)',
          borderColor: consentWarning && !consentConfirmed
            ? 'var(--nyro-danger)'
            : consentConfirmed
              ? 'var(--nyro-success)'
              : 'var(--nyro-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldCheck
              className="w-4 h-4 shrink-0"
              style={{ color: consentConfirmed ? 'var(--nyro-success)' : 'var(--nyro-primary)' }}
            />
            <span className="text-xs font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
              User Consent Script — Read Aloud on Camera
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {scripts.map((langOption) => (
              <button
                key={langOption.id}
                type="button"
                onClick={() => setSelectedLang(langOption.id)}
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer"
                style={{
                  borderColor: selectedLang === langOption.id ? 'var(--nyro-primary)' : 'var(--nyro-border)',
                  backgroundColor: selectedLang === langOption.id ? 'var(--nyro-primary)' : 'var(--nyro-elevated)',
                  color: selectedLang === langOption.id ? '#ffffff' : 'var(--nyro-text-muted)',
                }}
              >
                {langOption.shortLabel}
              </button>
            ))}

            {canSpeak && (
              <button
                type="button"
                onClick={toggleSpeakConsent}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer"
                style={{
                  borderColor: 'var(--nyro-border)',
                  backgroundColor: 'var(--nyro-elevated)',
                  color: 'var(--nyro-text-primary)',
                }}
              >
                <Volume2 className="w-3 h-3" />
                <span>{isSpeaking ? 'Stop Audio' : 'Voice Prompt'}</span>
              </button>
            )}
          </div>
        </div>

        <blockquote
          className="rounded-lg border px-3 py-2.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--nyro-elevated)',
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
          }}
        >
          {activeScript.parts.map((part, idx) =>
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
        </blockquote>

        <label
          className="flex items-start gap-2.5 pt-0.5 cursor-pointer text-xs select-none"
          style={{ color: 'var(--nyro-text-primary)' }}
        >
          <input
            type="checkbox"
            checked={consentConfirmed}
            onChange={(e) => {
              setConsentConfirmed(e.target.checked)
              if (e.target.checked) {
                setConsentWarning(false)
                setMediaError('')
              }
            }}
            className="mt-0.5 size-4 accent-[var(--nyro-primary)] cursor-pointer"
          />
          <span>
            I have read the consent script above aloud and confirm my video states it clearly.
          </span>
        </label>
      </div>

      {/* Media Player Frame */}
      <div
        className="rounded-xl overflow-hidden border"
        style={{
          borderColor: isDragging ? 'var(--nyro-primary)' : 'var(--nyro-border)',
          backgroundColor: '#0b1220',
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!isUploading) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (isUploading) return
          const droppedFile = e.dataTransfer?.files?.[0]
          if (droppedFile) loadSelectedVideoFile(droppedFile)
        }}
      >
        {showLiveViewport ? (
          <div className="relative bg-black">
            <video
              ref={liveVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full aspect-video max-h-72 object-cover -scale-x-100"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent px-4 py-3 text-white">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-sky-300 mb-0.5">
                Read aloud on camera ({activeScript.shortLabel}):
              </p>
              <p className="text-xs leading-snug font-medium">&ldquo;{activeScript.text}&rdquo;</p>
            </div>
          </div>
        ) : showPlaybackPlayer ? (
          <div>
            <div className="relative bg-black">
              <video
                ref={playbackVideoRef}
                src={activeVideoUrl}
                playsInline
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onLoadedMetadata={(e) => {
                  const vidDuration = e.currentTarget.duration
                  if (Number.isFinite(vidDuration)) setDuration(vidDuration)
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="w-full aspect-video max-h-72 object-contain bg-black"
              />
            </div>

            <div className="px-3.5 py-2.5 bg-slate-900 text-slate-100 flex flex-wrap items-center gap-3 border-t border-slate-800">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Pause consent video' : 'Play consent video'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <span className="text-[11px] font-mono tabular-nums text-slate-300 shrink-0">
                {formatDuration(currentTime)} / {formatDuration(duration || seconds)}
              </span>

              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : Math.max(seconds, 1)}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Seek video timeline"
                className="flex-1 min-w-24 accent-sky-400 cursor-pointer"
              />

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute consent video' : 'Mute consent video'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                <FileVideo className="w-3.5 h-3.5 text-sky-400" />
                <span className="truncate max-w-36">{selectedFile?.name || uploadedMedia?.fileName || 'consent-video'}</span>
                {selectedFile?.size ? <span className="text-slate-400">({formatBytes(selectedFile.size)})</span> : null}
              </div>
            </div>
          </div>
        ) : showUploadedNoLocalPreview ? (
          <div className="px-5 py-8 text-center text-slate-100 space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
            <p className="text-sm font-semibold">Consent Video Uploaded</p>
            <p className="text-xs text-slate-300">
              {uploadedMedia?.fileName || 'consent_video'} is saved for compliance review. You can re-record or upload a replacement below.
            </p>
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-slate-100 space-y-3">
            <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto">
              {inputMode === 'upload' ? (
                <UploadCloud className="w-5 h-5 text-sky-400" />
              ) : (
                <Camera className="w-5 h-5 text-sky-400" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-white">
                {inputMode === 'upload'
                  ? 'Drop your consent video here or browse a file'
                  : 'Ready to record your KYC consent video'}
              </p>
              <p className="text-[11px] text-slate-300 max-w-md mx-auto">
                {inputMode === 'upload'
                  ? 'Select a video where you read the consent script aloud clearly (MP4, MOV, or WEBM, max 20 MB).'
                  : 'Open your camera and microphone, then read the User Consent Script displayed above.'}
              </p>
            </div>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,video/*"
        aria-label="Choose consent video file"
        disabled={isUploading}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) loadSelectedVideoFile(file)
        }}
        className="hidden"
      />

      {mediaError && (
        <p className="text-xs font-medium flex items-center gap-1.5" style={{ color: 'var(--nyro-danger)' }}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{mediaError}</span>
        </p>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {recorderState === 'idle' && (
            <>
              {inputMode === 'record' ? (
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--nyro-primary)' }}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isUploaded ? 'Re-record with Camera' : 'Open Camera & Mic'}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{
                  borderColor: 'var(--nyro-border)',
                  backgroundColor: inputMode === 'upload' ? 'var(--nyro-primary)' : 'var(--nyro-surface)',
                  color: inputMode === 'upload' ? '#ffffff' : 'var(--nyro-text-primary)',
                }}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{isUploaded ? 'Replace Video File' : 'Choose Video File'}</span>
              </button>
            </>
          )}

          {recorderState === 'ready' && (
            <>
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--nyro-danger)' }}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Start Recording</span>
              </button>
              <button
                type="button"
                onClick={handleRetakeOrReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: 'var(--nyro-border)',
                  color: 'var(--nyro-text-primary)',
                  backgroundColor: 'var(--nyro-surface)',
                }}
              >
                <span>Cancel</span>
              </button>
            </>
          )}

          {recorderState === 'recording' && (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--nyro-danger)' }}
            >
              <CircleStop className="w-3.5 h-3.5" />
              <span>Stop Recording</span>
            </button>
          )}

          {recorderState === 'preview' && (
            <>
              {!isUploaded || selectedFile ? (
                <button
                  type="button"
                  onClick={handleUploadSelectedVideo}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: isUploaded ? 'var(--nyro-primary)' : 'var(--nyro-success)',
                  }}
                >
                  {isUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isUploading
                      ? 'Uploading Video...'
                      : isUploaded
                        ? 'Re-upload Consent Video'
                        : 'Upload Consent Video'}
                  </span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleRetakeOrReset}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{
                  borderColor: 'var(--nyro-border)',
                  color: 'var(--nyro-text-primary)',
                  backgroundColor: 'var(--nyro-surface)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake / Clear</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{
                  borderColor: 'var(--nyro-border)',
                  color: 'var(--nyro-text-primary)',
                  backgroundColor: 'var(--nyro-surface)',
                }}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Choose Another Video</span>
              </button>
            </>
          )}
        </div>

        {isUploaded && (
          <span
            className="inline-flex items-center gap-1 text-xs font-semibold"
            style={{ color: 'var(--nyro-success)' }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Consent video ready</span>
          </span>
        )}
      </div>
    </div>
  )
}
