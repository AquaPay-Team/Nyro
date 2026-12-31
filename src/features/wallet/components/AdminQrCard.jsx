import { useEffect, useState } from 'react'
import { walletService } from '../../../services/wallet/walletService'

/**
 * Displays the live RuPay UPI QR fetched from the provider API.
 * Shows a blank QR frame when no QR is returned or if the fetch fails.
 */
export default function AdminQrCard({ compact = false, onStatusChange }) {
  const [qrUrl, setQrUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadQr() {
      try {
        const res = await walletService.getRupayQr()
        const liveUrl = res?.qr_image || res?.data?.qr_image || ''
        if (!cancelled) {
          setQrUrl(liveUrl || '')
          onStatusChange?.(Boolean(liveUrl))
        }
      } catch {
        if (!cancelled) {
          setQrUrl('')
          onStatusChange?.(false)
        }
      }
    }
    loadQr()
    return () => {
      cancelled = true
    }
  }, [onStatusChange])

  const handleDownloadQr = () => {
    if (!qrUrl) return
    const link = document.createElement('a')
    link.href = qrUrl
    link.download = 'nyro-rupay-upi-qr.png'
    link.target = '_blank'
    link.rel = 'noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-sm flex flex-col items-center gap-5">
      {/* Corner-bracketed Live QR Frame (blank if no QR fetched) */}
      <div className="relative p-3.5 rounded-2xl bg-white border border-borderSubtle shadow-[0_2px_12px_rgba(15,30,61,0.04)] flex items-center justify-center w-full max-w-[340px] aspect-square">
        <span className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#243C88] rounded-tl-md" />
        <span className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#243C88] rounded-tr-md" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#243C88] rounded-bl-md" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#243C88] rounded-br-md" />
        {qrUrl ? (
          <img
            src={qrUrl}
            alt="RuPay UPI QR Code"
            onError={() => {
              setQrUrl('')
              onStatusChange?.(false)
            }}
            className={`w-full h-full object-contain block rounded-lg ${
              compact ? 'max-h-[240px]' : 'max-h-[308px]'
            }`}
          />
        ) : null}
      </div>

      {/* Download QR Button */}
      <button
        type="button"
        onClick={handleDownloadQr}
        disabled={!qrUrl}
        className="w-full h-10 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-4 h-4 text-inkSecondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Download QR</span>
      </button>

      {/* Divider */}
      <div className="w-full border-t border-borderSubtle" />

      {/* 3-Step Guide */}
      <div className="grid grid-cols-3 gap-2 w-full text-center">
        {[
          { step: '1', label: 'Scan & Pay' },
          { step: '2', label: 'Copy 12-digit UTR' },
          { step: '3', label: 'Upload Slip' },
        ].map((item) => (
          <div key={item.step} className="flex flex-col items-center gap-1.5">
            <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200/70 dark:border-blue-800/50 text-[11px] font-bold text-[#243C88] dark:text-blue-300 flex items-center justify-center">
              {item.step}
            </span>
            <span className="text-[11px] font-medium text-inkSecondary leading-tight">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
