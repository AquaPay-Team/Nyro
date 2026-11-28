import { useContext } from 'react'
import { ThemeContext } from '../context/ThemeContext'

const fallbackTheme = {
  isDark: false,
  setIsDark: () => {},
  toggleTheme: () => {},
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    return fallbackTheme
  }
  return ctx
}
