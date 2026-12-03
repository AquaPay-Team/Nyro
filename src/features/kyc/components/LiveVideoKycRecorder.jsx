import { useState, useRef, useEffect } from 'react'
import { Camera, CircleStop, RotateCcw, Upload, Video } from 'lucide-react'

/**
 * In-browser WebRTC MediaRecorder for Step 5 live consent video capture.
 */
export default function LiveVideoKycRecorder({ applicantName, onCaptureComplete }) {
  const videoRef = useRef(null)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])

  const [recorderState, setRecorderState] = useState('idle') // 'idle' | 'ready' | 'recording' | 'preview'
  const [seconds, setSeconds] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [capturedFile, setCapturedFile] = useState(null)
  const [cameraError, setCameraError] = useState('')

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      stopTracks()
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    if (recorderState !== 'recording') return
    const timer = setInterval(() => {
      setSeconds((s) => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [recorderState])

  const startCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setCameraError('Camera recording is unavailable in this browser. Please upload a video file instead.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setRecorderState('ready')
    } catch {
      setCameraError('Camera or microphone permission was denied. You can upload a consent video file instead.')
    }
  }

  const startRecording = () => {
    if (!streamRef.current) return
    chunksRef.current = []
    setSeconds(0)
    const recorder = new MediaRecorder(streamRef.current)
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data)
      }
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      const file = new File([blob], `consent-video-${Date.now()}.webm`, {
        type: 'video/webm',
      })
      const url = URL.createObjectURL(blob)
      setCapturedFile(file)
      setPreviewUrl(url)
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

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl('')
    setCapturedFile(null)
    setSeconds(0)
    setRecorderState('idle')
  }

  const handleUseRecording = () => {
    if (capturedFile) {
      onCaptureComplete?.(capturedFile)
    }
  }

  return (
    <div
      className="rounded-xl border p-4 space-y-3"
      style={{
        backgroundColor: 'var(--nyro-elevated)',
        borderColor: 'var(--nyro-border)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4" style={{ color: 'var(--nyro-accent)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
            Live Consent Video Recorder
          </span>
        </div>
        {recorderState === 'recording' && (
          <span className="text-xs font-mono font-bold tabular-nums" style={{ color: 'var(--nyro-danger)' }}>
            REC 00:{seconds < 10 ? `0${seconds}` : seconds}
          </span>
        )}
      </div>

      <p className="text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
        Read clearly on camera: &ldquo;My name is{' '}
        <strong style={{ color: 'var(--nyro-text-primary)' }}>
          {applicantName || 'Applicant'}
        </strong>
        , and I consent to complete NYRO merchant KYC verification.&rdquo;
      </p>

      {(recorderState === 'ready' || recorderState === 'recording') && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full max-h-56 rounded-xl bg-black object-cover"
        />
      )}

      {recorderState === 'preview' && previewUrl && (
        <video
          src={previewUrl}
          controls
          playsInline
          className="w-full max-h-56 rounded-xl bg-black object-cover"
        />
      )}

      {cameraError && (
        <p className="text-xs font-medium" style={{ color: 'var(--nyro-danger)' }}>
          {cameraError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {recorderState === 'idle' && (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--nyro-primary)' }}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Open Camera &amp; Mic</span>
          </button>
        )}

        {recorderState === 'ready' && (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--nyro-danger)' }}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Start Recording</span>
          </button>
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
            <button
              type="button"
              onClick={handleUseRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--nyro-success)' }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Captured Video</span>
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{
                borderColor: 'var(--nyro-border)',
                color: 'var(--nyro-text-primary)',
                backgroundColor: 'var(--nyro-surface)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
