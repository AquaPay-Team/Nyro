import { useContext } from 'react'
import { AuthContext, useAuth as coreUseAuth } from '../core/auth/AuthProvider'

/**
 * Re-export useAuth from unified AuthProvider with safe fallback
 */
export function useAuth() {
  return coreUseAuth()
}
