import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react'
import { ROLES, normalizeRole, canManageRole } from '../../config/roles'
import { tokenStorage, setUnauthorizedCallback } from '../http/apiClient'
import { authService } from '../../services/auth/authService'
import { resolvePermissionsForUser } from '../../constants/roles'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = tokenStorage.getUser()
    if (stored) return stored
    if (import.meta.env.DEV) {
      return {
        id: '132',
        name: 'Karan Gehlot',
        role: ROLES.ADMIN,
        email: 'KaranGehlot2002@gmail.com',
        phone: '9104202120',
        dob: '2002-05-15',
        shop: 'NYRO Pay Point #132',
        street: 'Station Road, Opp. Axis Bank',
        city: 'Jodhpur',
        state: 'Rajasthan',
        pincode: '342001',
        pan: 'ABCDE1234F',
        aadhaar: '987654321098',
        kycPercent: 100,
        dailyLimit: 500000,
      }
    }
    return null
  })

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(tokenStorage.getToken()) || Boolean(import.meta.env.DEV)
  })

  useEffect(() => {
    setUnauthorizedCallback(() => {
      setUser(null)
      setIsAuthenticated(false)
    })
    return () => setUnauthorizedCallback(null)
  }, [])

  const currentRole = useMemo(() => normalizeRole(user?.role), [user?.role])
  const permissions = useMemo(() => resolvePermissionsForUser(user), [user])

  const loginWithPassword = useCallback(async ({ email, password }) => {
    const data = await authService.loginWithPassword({ email, password })
    const loggedUser = data?.user || data
    setUser(loggedUser)
    setIsAuthenticated(true)
    return loggedUser
  }, [])

  const verifyOtp = useCallback(async ({ mobile, otp }) => {
    const data = await authService.verifyOtp({ mobile, otp })
    const loggedUser = data?.user || data
    setUser(loggedUser)
    setIsAuthenticated(true)
    return loggedUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      tokenStorage.clear()
      setUser(null)
      setIsAuthenticated(false)
    }
  }, [])

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => {
      const merged = typeof nextUser === 'function' ? nextUser(prev) : { ...prev, ...nextUser }
      tokenStorage.setUser(merged)
      return merged
    })
  }, [])

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!currentRole) return false
      const list = (Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]).map(normalizeRole)
      return list.includes(currentRole)
    },
    [currentRole]
  )

  const hasPermission = useCallback(
    (permission) => {
      if (!permission) return true
      return permissions.includes(permission)
    },
    [permissions]
  )

  const value = useMemo(
    () => ({
      user,
      role: currentRole,
      isAuthenticated,
      permissions,
      hasPermission,
      hasRole,
      canManageRole: (targetRole) => canManageRole(currentRole, targetRole),
      loginWithPassword,
      verifyOtp,
      logout,
      updateUser,
    }),
    [user, currentRole, isAuthenticated, permissions, hasPermission, hasRole, loginWithPassword, verifyOtp, logout, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

const fallbackAuthContext = {
  user: null,
  role: ROLES.USER,
  isAuthenticated: false,
  permissions: [],
  hasPermission: () => false,
  hasRole: () => false,
  canManageRole: () => false,
  loginWithPassword: async () => null,
  verifyOtp: async () => null,
  logout: async () => {},
  updateUser: () => {},
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    return fallbackAuthContext
  }
  return context
}
