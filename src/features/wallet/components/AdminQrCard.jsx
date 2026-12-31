import { useEffect, useState } from 'react'
import { walletService } from '../../../services/wallet/walletService'

/**
 * Displays the live RuPay UPI QR fetched from the provider API.
 * Shows a blank panel when no QR is returned or if the fetch fails.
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

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#f4f6fa] dark:bg-slate-900 rounded-2xl overflow-hidden border border-borderDefault shadow-xs min-h-[260px]">
      {qrUrl ? (
        <img
          src={qrUrl}
          alt="RuPay UPI QR Code"
          onError={() => {
            setQrUrl('')
            onStatusChange?.(false)
          }}
          className={`w-full h-auto object-contain block ${
            compact ? 'max-h-[480px]' : 'max-h-[620px]'
          }`}
        />
      ) : null}
    </div>
  )
}
