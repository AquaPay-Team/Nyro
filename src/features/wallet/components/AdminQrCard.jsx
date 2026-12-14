import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import adminQrImage from '../../../assets/admin-upi-qr.jpg'
import { ADMIN_UPI_CONFIG } from '../rupayLoadStore'

/**
 * Displays Admin's official UPI QR code for manual Rupay UPI load payments.
 */
export default function AdminQrCard({ compact = false }) {
  const [copied, setCopied] = useState(false)

  const handleCopyUpi = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(ADMIN_UPI_CONFIG.upiId)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div>
      {/* Header Badge */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <span className="text-sm sm:text-base font-black tracking-wider text-white flex items-center gap-1.5">
          BHIM <span className="text-emerald-400 font-extrabold">UPI</span>
        </span>
        <span className="text-[11px] font-bold text-white/70 tracking-wider uppercase">
          Admin QR · Accepted Here
        </span>
      </div>

      {/* White QR Plate */}
      <div
        className={`mt-5 bg-white text-slate-900 rounded-2xl shadow-2xl text-center ${
          compact ? 'p-4' : 'p-5 sm:p-6'
        }`}
      >
        <h3 className="text-[15px] sm:text-[16px] font-black text-slate-800">Scan and Pay</h3>
        <p className="text-[13px] sm:text-[14px] font-bold text-slate-900 mt-1">
          {ADMIN_UPI_CONFIG.payeeName}
        </p>

        <div className="mt-1 inline-flex items-center gap-1.5 justify-center">
          <span className="text-[12px] sm:text-[13px] font-bold text-blue-600">
            {ADMIN_UPI_CONFIG.upiId}
          </span>
          <button
            type="button"
            onClick={handleCopyUpi}
            aria-label="Copy Admin UPI ID"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Admin Google Pay QR Code Image */}
        <div className="my-4 flex justify-center">
          <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-sm inline-block">
            <img
              src={adminQrImage}
              alt={`Admin UPI QR Code for ${ADMIN_UPI_CONFIG.payeeName} (${ADMIN_UPI_CONFIG.upiId})`}
              className={`${
                compact ? 'w-44 h-44' : 'w-52 h-52 sm:w-56 sm:h-56'
              } object-contain rounded-lg`}
            />
          </div>
        </div>

        <p className="text-[12px] font-bold text-slate-800">
          Scan &amp; Pay with any BHIM UPI App, then upload slip screenshot
        </p>

        {/* Supported UPI Apps Badges */}
        <div className="flex items-center justify-center gap-1.5 mt-3 pt-3 border-t border-slate-100 flex-wrap">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">PhonePe</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">Google Pay</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">Paytm</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">WhatsApp</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">BHIM</span>
        </div>
      </div>
    </div>
  )
}
