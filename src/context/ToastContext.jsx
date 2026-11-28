import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'

export const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState({ show: false, message: '' })
  const timerRef = useRef(null)

  const showToast = useCallback((message) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    setToast({ show: true, message })
    timerRef.current = setTimeout(() => {
      setToast({ show: false, message: '' })
    }, 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const value = useMemo(() => ({ toast, showToast }), [toast, showToast])

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}
