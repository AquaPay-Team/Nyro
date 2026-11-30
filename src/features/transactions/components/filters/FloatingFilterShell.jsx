import React, { useEffect, useRef } from 'react'

export default function FloatingFilterShell({
  isOpen,
  onClose,
  children,
  width = 'w-[320px] sm:w-[380px]',
}) {
  const popoverRef = useRef(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        onClose?.()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  // Close on Escape key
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
    <div
      ref={popoverRef}
      className={`absolute right-0 top-11 sm:top-12 z-40 ${width} bg-surface rounded-2xl border border-borderDefault shadow-2xl p-4 sm:p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150`}
    >
      {children}
    </div>
  )
}
