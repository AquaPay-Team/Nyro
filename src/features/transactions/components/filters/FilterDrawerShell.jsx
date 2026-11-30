import React, { useEffect, useRef } from 'react'

export default function FilterDrawerShell({
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-[360px] sm:max-w-[400px]',
}) {
  const drawerRef = useRef(null)

  // Close when pressing Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        onClose?.()
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel on Right */}
      <div
        ref={drawerRef}
        className={`fixed inset-y-0 right-0 w-full ${maxWidth} bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-50 animate-in slide-in-from-right duration-250 border-l border-slate-200 dark:border-slate-800`}
      >
        {children}
      </div>
    </div>
  )
}
