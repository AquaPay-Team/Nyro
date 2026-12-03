import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { tokenStorage, setUnauthorizedCallback, isBackendConfigured } from '../http/apiClient'
import { authService } from '../../services/auth/authService'

export const AuthContext = createContext(null)

const DEFAULT_DEV_USER = {
  id: '132',
  name: 'Demo Partner',
  role: ROLES.MD,
  email: 'demo.partner@example.test',
  phone: '9000000000',
  dob: '1995-01-01',
  shop: 'Demo Merchant Point #132',
  street: '100 Demo Commercial Street',
  city: 'Jaipur',
  state: 'Rajasthan',
  pincode: '302001',
  pan: 'DEMOP0000D',
  aadhaar: '000000000000',
  kycPercent: 100,
  dailyLimit: 500000,
  kyc: {
    status: KYC_STATUSES.APPROVED,
    rejectionReason: '',
  },
}

const FOCUS_SYNC_THROTTLE_MS = 15000

export function AuthProvider({ children }) {
  const backendEnabled = isBackendConfigured()

  const [user, setUser] = useState(() => {
    const stored = tokenStorage.getUser()
    if (backendEnabled) {
      return tokenStorage.getToken() && stored ? stored : null
    }
    if (stored) return stored
    if (import.meta.env.DEV) {
      return DEFAULT_DEV_USER
    }
    return null
  })

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (backendEnabled) {
      return Boolean(tokenStorage.getToken() && tokenStorage.getUser())
    }
    return Boolean(tokenStorage.getToken()) || Boolean(import.meta.env.DEV && (tokenStorage.getUser() || DEFAULT_DEV_USER))
  })

  const lastVerifyRef = useRef(0)

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setIsAuthenticated(false)
  }, [])

  const verifySession = useCallback(async (force = false) => {
    const token = tokenStorage.getToken()
    if (!token || !isBackendConfigured()) return null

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
          (backendEnabled
            ? KYC_STATUSES.NOT_SUBMITTED
            : import.meta.env.DEV
              ? KYC_STATUSES.APPROVED
              : KYC_STATUSES.NOT_SUBMITTED)
      ),
    [backendEnabled, user?.kyc?.status, user?.kyc_status, user?.kycStatus]
  )
  const kycVerified = useMemo(
    () => isAdminRole(currentRole) || isKycUnlocked(kycStatus),
    [currentRole, kycStatus]
  )
  const permissions = useMemo(() => resolvePermissionsForUser(user), [user])

  const login = useCallback(({ token, user: loggedUser, rememberMe = true }) => {
    if (loggedUser && !isRecognizedRole(loggedUser)) {
      clearSession()
      return
    }
    tokenStorage.setPersistence(rememberMe)
    if (token) tokenStorage.setToken(token)
    if (loggedUser) tokenStorage.setUser(loggedUser)
    setUser(loggedUser || null)
    setIsAuthenticated(Boolean(token || loggedUser))
  }, [clearSession])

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
  login: () => {},
  loginWithPassword: async () => null,
  verifyOtp: async () => null,
  logout: async () => {},
  clearSession: () => {},
  verifySession: async () => null,
  updateUser: () => {},
  updateKycStatus: () => {},
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    return fallbackAuthContext
  }
  return context
}
