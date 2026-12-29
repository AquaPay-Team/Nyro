import { apiClient, tokenStorage, isBackendConfigured } from '../../core/http/apiClient'
import { isAdminRole, isNormalUserRole } from '../../constants/roles'
import { digiPhoneAuthService } from './digiPhoneAuthService'

export function isDigiPhoneAuthEnabled() {
  const modeOverride = String(import.meta.env.VITE_AUTH_MODE || '').trim().toLowerCase()
  if (modeOverride === 'digiphonepay') return true
  if (modeOverride === 'backend') return false
  return import.meta.env.MODE !== 'test'
}

/**
 * Auth Service
 * Uses DigiPhonePay /auth/login directly (RT role, zero backend /api hits) when
 * enabled, while preserving the backend apiClient auth flow when VITE_AUTH_MODE=backend.
 */
export const authService = {
  isDigiPhoneAuthEnabled,

  async authenticateWithMe({ identifier, mobile, password }) {
    const cleanId = String(mobile || identifier || '').trim()

    if (isDigiPhoneAuthEnabled()) {
      return digiPhoneAuthService.sendLoginOtp({ mobile: cleanId, password })
    }

    const loginRes = await apiClient.post('/auth/login', {
      identifier: cleanId,
      password,
    })
    const loginData = loginRes?.data || loginRes
    const accessToken = loginData?.accessToken || loginData?.token

    if (!accessToken) {
      throw new Error('Authentication failed: Missing access token.')
    }

    const meRes = await apiClient.get('/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const meData = meRes?.data || meRes
    const meUser = meData?.user || meData || loginData?.user

    if (!meUser || (!isAdminRole(meUser) && !isNormalUserRole(meUser))) {
      const denied = new Error('Access Denied: Unrecognized account role.')
      denied.status = 403
      throw denied
    }

    return { token: accessToken, user: meUser }
  },

  async loginWithPassword({ identifier, email, password }) {
    const cleanId = String(identifier || email || '').trim()
    if (isDigiPhoneAuthEnabled()) {
      return digiPhoneAuthService.sendLoginOtp({ mobile: cleanId, password })
    }

    const res = await apiClient.post('/auth/login', { identifier: cleanId, password })
    const data = res?.data || res
    const token = data?.accessToken || data?.token
    if (token) tokenStorage.setToken(token)
    if (data?.user) tokenStorage.setUser(data.user)
    return data
  },

  async forgotPassword({ identifier }) {
    const cleanId = String(identifier || '').trim()
    if (isDigiPhoneAuthEnabled()) {
      return digiPhoneAuthService.sendForgotPasswordOtp({ mobile: cleanId })
    }
    const res = await apiClient.post('/auth/forgot-password', {
      identifier: cleanId,
    })
    return res?.data || res
  },

  async requestOtp({ mobile, email, password }) {
    if (isDigiPhoneAuthEnabled()) {
      if (password) {
        return digiPhoneAuthService.sendLoginOtp({ mobile: mobile || email, password })
      }
      return { success: true }
    }
    return apiClient.post('/auth/otp/request', { mobile, email })
  },

  async verifyOtp({ mobile, password, otp }) {
    if (isDigiPhoneAuthEnabled() || password) {
      return digiPhoneAuthService.verifyLoginOtp({ mobile, password, otp })
    }

    const res = await apiClient.post('/auth/otp/verify', { mobile, otp })
    const data = res?.data || res
    const token = data?.accessToken || data?.token
    if (token) tokenStorage.setToken(token)
    if (data?.user) tokenStorage.setUser(data.user)
    return data
  },

  async getMe() {
    const storedUser = tokenStorage.getUser()
    if (isDigiPhoneAuthEnabled() || storedUser?.authProvider === 'digiphonepay') {
      return storedUser
    }

    const res = await apiClient.get('/auth/me')
    const data = res?.data || res
    const user = data?.user || data
    if (user) {
      tokenStorage.setUser(user)
    }
    return user
  },

  async resetPassword({ token, mobile, otp, newPassword, password }) {
    const nextPassword = password || newPassword
    if (isDigiPhoneAuthEnabled()) {
      return digiPhoneAuthService.resetForgotPassword({
        mobile,
        otp,
        password: nextPassword,
      })
    }
    return apiClient.post('/auth/reset-password', {
      ...(token ? { token } : {}),
      ...(mobile && !token ? { mobile } : {}),
      otp,
      password: nextPassword,
    })
  },

  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    return apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
      confirmPassword: confirmPassword ?? newPassword,
    })
  },

  async logout() {
    try {
      const storedUser = tokenStorage.getUser()
      if (
        !isDigiPhoneAuthEnabled() &&
        storedUser?.authProvider !== 'digiphonepay' &&
        tokenStorage.getToken() &&
        isBackendConfigured()
      ) {
        await apiClient.post('/auth/logout').catch(() => {})
      }
    } finally {
      tokenStorage.clear()
    }
  },
}
