import { useContext } from 'react'
import { ToastContext } from '../context/ToastContext'

const fallbackToast = {
  toast: { show: false, message: '' },
  showToast: () => {},
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    return fallbackToast
  }
  return ctx
}
