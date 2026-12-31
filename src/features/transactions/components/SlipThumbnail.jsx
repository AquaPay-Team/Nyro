import React, { useEffect, useState } from 'react'

/**
 * Renders the Slip thumbnail (real image with automatic URL fallback, or QR / receipt / No Slip).
 */
export default function SlipThumbnail({ slipType = 'none', slipLabel = '', slipUrl = '', onPreview }) {
  const [imgSrc, setImgSrc] = useState(slipUrl || '')
  const [triedAlternate, setTriedAlternate] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgSrc(slipUrl || '')
    setTriedAlternate(false)
    setImgFailed(false)
  }, [slipUrl])

  if (!slipUrl && (!slipType || slipType === 'none')) {
    return <span className="text-[11px] font-medium text-inkSecondary">No Slip</span>
  }

  const handleImageError = () => {
    if (!triedAlternate && imgSrc) {
      setTriedAlternate(true)
      if (imgSrc.includes('/public/storage/')) {
        setImgSrc(imgSrc.replace('/public/storage/', '/public/'))
        return
      }
      if (imgSrc.includes('/public/')) {
        setImgSrc(imgSrc.replace('/public/', '/storage/app/public/'))
        return
      }
    }
    setImgFailed(true)
  }

  const isPdfUrl = (url) => /\.pdf(\?.*)?$/i.test(String(url || '').trim())

  const renderGraphic = () => {
    if (imgSrc && isPdfUrl(imgSrc)) {
      return (
        <div className="w-full h-full bg-rose-50 dark:bg-rose-950/30 flex flex-col items-center justify-center text-rose-600 dark:text-rose-300">
          <span className="text-[10px] font-bold">PDF</span>
        </div>
      )
    }

    if (imgSrc && !imgFailed) {
      return (
        <img
          src={imgSrc}
          alt={slipLabel || 'Payment slip'}
          onError={handleImageError}
          className="w-full h-full object-cover block"
        />
      )
    }

    if (slipType === 'image' && imgFailed) {
      return (
        <div className="w-full h-full bg-subtle flex flex-col items-center justify-center p-1 text-inkMuted">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
          <span className="text-[7px] font-semibold mt-0.5">Slip</span>
        </div>
      )
    }

    if (slipType === 'qr') {
      return (
        <div className="w-full h-full bg-white flex flex-col items-center justify-center p-1">
          <svg viewBox="0 0 29 29" className="w-7 h-7 text-slate-900" fill="currentColor">
            {/* Top-left finder */}
            <path d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1 1h3v3H3V3z" />
            {/* Top-right finder */}
            <path d="M21 1h7v7h-7V1zm1 1v5h5V2h-5zm1 1h3v3h-3V3z" />
            {/* Bottom-left finder */}
            <path d="M1 21h7v7H1v-7zm1 1v5h5v-5H2zm1 1h3v3H3v-3z" />
            {/* Matrix pattern */}
            <rect x="10" y="2" width="2" height="2" />
            <rect x="14" y="1" width="3" height="2" />
            <rect x="11" y="6" width="2" height="3" />
            <rect x="15" y="5" width="4" height="2" />
            <rect x="2" y="10" width="3" height="2" />
            <rect x="7" y="11" width="4" height="2" />
            <rect x="13" y="10" width="3" height="3" />
            <rect x="18" y="10" width="2" height="4" />
            <rect x="22" y="11" width="4" height="2" />
            <rect x="3" y="14" width="2" height="4" />
            <rect x="8" y="15" width="3" height="2" />
            <rect x="13" y="15" width="4" height="2" />
            <rect x="21" y="15" width="3" height="3" />
            <rect x="26" y="14" width="2" height="4" />
            <rect x="10" y="20" width="2" height="3" />
            <rect x="14" y="19" width="3" height="2" />
            <rect x="19" y="20" width="4" height="2" />
            <rect x="25" y="20" width="2" height="3" />
            <rect x="11" y="25" width="3" height="2" />
            <rect x="16" y="23" width="3" height="4" />
            <rect x="21" y="24" width="5" height="3" />
          </svg>
          {slipLabel && (
            <span className="text-[5.5px] font-extrabold tracking-tight text-slate-800 leading-none mt-0.5 uppercase">
              {slipLabel}
            </span>
          )}
        </div>
      )
    }

    if (slipType === 'pos') {
      return (
        <div className="w-full h-full bg-gradient-to-br from-sky-50 to-indigo-100 flex flex-col items-center justify-center p-1">
          <div className="w-4 h-6 rounded-[3px] bg-slate-800 border border-slate-600 flex flex-col items-center p-0.5 shadow-2xs">
            <div className="w-full h-2.5 bg-sky-400 rounded-[1px]" />
            <div className="grid grid-cols-3 gap-[1px] mt-0.5 w-full">
              <span className="h-[2px] bg-slate-400 rounded-full" />
              <span className="h-[2px] bg-slate-400 rounded-full" />
              <span className="h-[2px] bg-slate-400 rounded-full" />
            </div>
          </div>
        </div>
      )
    }

    if (slipType === 'bank') {
      return (
        <div className="w-full h-full bg-white flex flex-col justify-between p-1">
          <div className="h-1.5 w-full bg-sky-600 rounded-t-[1px]" />
          <div className="space-y-0.5 px-0.5">
            <div className="h-1 w-4/5 bg-slate-400 rounded-full" />
            <div className="h-1 w-full bg-slate-300 rounded-full" />
            <div className="h-1 w-3/4 bg-slate-300 rounded-full" />
          </div>
          <div className="h-1.5 w-full bg-sky-700 rounded-b-[1px]" />
        </div>
      )
    }

    if (slipType === 'dark') {
      return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center p-1.5 text-center">
          <div className="w-3 h-3 rounded-full bg-blue-500/80 mb-1" />
          <div className="h-1 w-6 bg-slate-400 rounded-full mb-0.5" />
          <div className="h-1 w-4 bg-emerald-400 rounded-full" />
        </div>
      )
    }

    if (slipType === 'brand') {
      return (
        <div className="w-full h-full bg-white flex items-center justify-center p-1">
          <div className="flex items-center gap-0.5">
            <span className="w-2 h-2 rounded-xs bg-emerald-500 rotate-45 inline-block" />
            <span className="text-[7px] font-black tracking-tighter text-slate-800">NIXA</span>
          </div>
        </div>
      )
    }

    if (slipType === 'photo') {
      return (
        <div className="w-full h-full bg-gradient-to-br from-amber-900 via-teal-800 to-slate-900 flex items-center justify-center p-1">
          <div className="w-5 h-5 rounded-full bg-amber-200/80 border border-white/40 flex items-center justify-center text-[9px]">
            🖼️
          </div>
        </div>
      )
    }

    // Default receipt slip
    return (
      <div className="w-full h-full bg-gradient-to-b from-amber-900/20 to-slate-50 flex flex-col justify-center p-1.5 space-y-1">
        <div className="h-1 w-full bg-slate-400/70 rounded-full" />
        <div className="h-1 w-4/5 bg-slate-300 rounded-full" />
        <div className="h-1 w-full bg-slate-400/60 rounded-full" />
        <div className="h-1 w-3/5 bg-emerald-500/60 rounded-full" />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onPreview?.()}
      title="View uploaded slip"
      className="w-11 h-11 rounded-md border border-borderDefault overflow-hidden shadow-2xs hover:ring-2 hover:ring-brand/40 transition-all cursor-pointer bg-white shrink-0"
    >
      {renderGraphic()}
    </button>
  )
}
