import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QueryClientContext } from '@tanstack/react-query'
import {
  ROLES,
  normalizeRole,
  getRoleMeta,
  isAdminRole,
  isRecognizedRole,
  canManageDownline,
  canManageRole,
  resolvePermissionsForUser,
} from '../../constants/roles'
import { KYC_STATUSES, isKycUnlocked, normalizeKycStatus } from '../../constants/kycStatus'
import { tokenStorage, setUnauthorizedCallback } from '../http/apiClient'
import { authService } from '../../services/auth/authService'
import { digiPhoneDashboardService } from '../../services/dashboard/digiPhoneDashboardService'

export const AuthContext = createContext(null)

const FOCUS_SYNC_THROTTLE_MS = 15000

export function AuthProvider({ children }) {
  const queryClient = useContext(QueryClientContext)
  const [user, setUser] = useState(() => {
    const stored = tokenStorage.getUser()
    return tokenStorage.getToken() && stored ? stored : null
  })

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(tokenStorage.getToken() && tokenStorage.getUser())
  })

  const lastVerifyRef = useRef(0)

  const clearQueryCache = useCallback(() => {
    queryClient?.clear()
    lastVerifyRef.current = 0
  }, [queryClient])

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    clearQueryCache()
    setUser(null)
    setIsAuthenticated(false)
  }, [clearQueryCache])

  const verifySession = useCallback(async (force = false) => {
    const token = tokenStorage.getToken()
    if (!token) return null

    const storedUser = tokenStorage.getUser()
    if (
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/user/invoice')
    ) {
      return storedUser
    }
    if (authService.isDigiPhoneAuthEnabled?.() || storedUser?.authProvider === 'digiphonepay') {
      if (import.meta.env.MODE === 'test' || !digiPhoneDashboardService.hasCredentials()) {
        return storedUser
      }
      const now = Date.now()
      if (!force && now - lastVerifyRef.current < FOCUS_SYNC_THROTTLE_MS) {
        return storedUser
      }
      lastVerifyRef.current = now
      try {
        const freshProfile = await digiPhoneDashboardService.getProfile()
        if (freshProfile && freshProfile.name) {
          setUser(freshProfile)
          setIsAuthenticated(true)
          return freshProfile
        }
      } catch {
        // Retain stored user when background profile fetch fails
      }
      return storedUser
    }

    const now = Date.now()
    if (!force && now - lastVerifyRef.current < FOCUS_SYNC_THROTTLE_MS) {
      return null
    }
    lastVerifyRef.current = now

    try {
      const freshUser = await authService.getMe()
      if (freshUser) {
        setUser(freshUser)
        setIsAuthenticated(true)
      }
      return freshUser
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    setUnauthorizedCallback(() => {
      clearSession()
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.assign('/login?session=expired')
      }
    })
    return () => setUnauthorizedCallback(null)
  }, [clearSession])

  useEffect(() => {
    verifySession(true)
    const onFocus = () => {
      verifySession(false)
    }
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        verifySession(false)
      }
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [verifySession])

  const currentRole = useMemo(() => {
    if (!user || !isRecognizedRole(user)) return null
    return normalizeRole(user?.role_slug ?? user?.role ?? user?.role_id ?? user?.roleId)
  }, [user])
  const roleMeta = useMemo(() => getRoleMeta(currentRole || ROLES.RT), [currentRole])
  const kycStatus = useMemo(
    () =>
      normalizeKycStatus(
        user?.kyc?.status ||
        user?.kyc_status ||
        user?.kycStatus ||
        KYC_STATUSES.NOT_SUBMITTED
      ),
    [user?.kyc?.status, user?.kyc_status, user?.kycStatus]
  )
  const kycVerified = useMemo(
    () =>
      isAdminRole(currentRole) ||
      user?.authProvider === 'digiphonepay' ||
      isKycUnlocked(kycStatus),
    [currentRole, user?.authProvider, kycStatus]
  )
  const permissions = useMemo(() => resolvePermissionsForUser(user), [user])

  const login = useCallback(({ token, user: loggedUser, rememberMe = true }) => {
    if (loggedUser && !isRecognizedRole(loggedUser)) {
      clearSession()
      return
    }
    clearQueryCache()
    tokenStorage.setPersistence(rememberMe)
    if (token) tokenStorage.setToken(token)
    if (loggedUser) tokenStorage.setUser(loggedUser)
    setUser(loggedUser || null)
    setIsAuthenticated(Boolean(token || loggedUser))
  }, [clearSession, clearQueryCache])

  const loginWithPassword = useCallback(async ({ email, password }) => {
    const data = await authService.loginWithPassword({ email, password })
    const loggedUser = data?.user || data
    clearQueryCache()
    setUser(loggedUser)
    setIsAuthenticated(true)
    return loggedUser
  }, [clearQueryCache])

  const verifyOtp = useCallback(async ({ mobile, password, otp }) => {
    const payload = { mobile, otp, ...(password ? { password } : {}) }
    const data = await authService.verifyOtp(payload)
    const loggedUser = data?.user || data
    clearQueryCache()
    setUser(loggedUser)
    setIsAuthenticated(true)
    if (
      import.meta.env.MODE !== 'test' &&
      loggedUser?.authProvider === 'digiphonepay' &&
      digiPhoneDashboardService.hasCredentials()
    ) {
      digiPhoneDashboardService
        .getProfile()
        .then((freshProfile) => {
          if (freshProfile && freshProfile.name) {
            setUser(freshProfile)
          }
        })
        .catch(() => {})
    }
    return data?.token || data?.accessToken ? { ...data, user: loggedUser } : loggedUser
  }, [clearQueryCache])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      clearSession()
    }
  }, [clearSession])

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => {
      const merged = typeof nextUser === 'function' ? nextUser(prev) : { ...prev, ...nextUser }
      tokenStorage.setUser(merged)
      return merged
    })
  }, [])

  const updateKycStatus = useCallback(
    (status, rejectionReason = '') => {
      updateUser((prev) => ({
        ...prev,
        kyc: {
          ...(prev?.kyc || {}),
          status,
          rejectionReason,
        },
      }))
    },
    [updateUser]
  )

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
      roleMeta,
      isAdmin: isAdminRole(currentRole),
      canManageDownline: canManageDownline(currentRole),
      kycStatus,
      isKycUnlocked: kycVerified,
      isAuthenticated,
      permissions,
      hasPermission,
      hasRole,
      canManageRole: (targetRole) => canManageRole(currentRole, targetRole),
      login,
      loginWithPassword,
      verifyOtp,
      logout,
      clearSession,
      verifySession,
      updateUser,
      updateKycStatus,
    }),
    [
      user,
      currentRole,
      roleMeta,
      kycStatus,
      kycVerified,
      isAuthenticated,
      permissions,
      hasPermission,
      hasRole,
      login,
      loginWithPassword,
      verifyOtp,
      logout,
      clearSession,
      verifySession,
      updateUser,
      updateKycStatus,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

const fallbackAuthContext = {
  user: null,
  role: ROLES.RT,
  roleMeta: getRoleMeta(ROLES.RT),
  isAdmin: false,
  canManageDownline: false,
  kycStatus: KYC_STATUSES.NOT_SUBMITTED,
  isKycUnlocked: false,
  isAuthenticated: false,
  permissions: [],
  hasPermission: () => false,
  hasRole: () => false,
  canManageRole: () => false,
  login: () => { },
  loginWithPassword: async () => null,
  verifyOtp: async () => null,
  logout: async () => { },
  clearSession: () => { },
  verifySession: async () => null,
  updateUser: () => { },
  updateKycStatus: () => { },
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    return fallbackAuthContext
  }
  return context
}
