import React, { useState, useRef, useEffect } from 'react'

export default function ReportActionDropdown({ tx, onCheckStatus, onOpenInvoice }) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-7 h-7 rounded flex items-center justify-center text-inkSecondary hover:text-inkPrimary hover:bg-subtle border border-transparent hover:border-borderDefault transition-colors cursor-pointer"
        title="Actions"
      >
        {/* 3 Horizontal lines hamburger icon */}
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-40 bg-surface border border-borderDefault rounded-xl shadow-lg z-50 py-1 animate-in fade-in zoom-in-95 duration-100">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onCheckStatus?.(tx)
            }}
            className="w-full px-3.5 py-2 text-left text-xs font-medium text-inkPrimary hover:bg-subtle flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            {/* Status Refresh Icon */}
            <svg className="w-3.5 h-3.5 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            <span>Check Status</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onOpenInvoice?.(tx)
            }}
            className="w-full px-3.5 py-2 text-left text-xs font-medium text-inkPrimary hover:bg-subtle flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            {/* Invoice / Receipt Document Icon */}
            <svg className="w-3.5 h-3.5 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <span>Invoice</span>
          </button>
        </div>
      )}
    </div>
  )
}
