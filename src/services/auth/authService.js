import { apiClient, tokenStorage, isBackendConfigured } from '../../core/http/apiClient'
import { isAdminRole, isNormalUserRole } from '../../constants/roles'

/**
 * Production Auth Service
 * Communicates strictly with /auth/* backend endpoints.
 */
export const authService = {
  /**
   * Phase 1 two-step credential verification:
   * 1) POST /auth/login -> accessToken
   * 2) GET /auth/me (with Bearer accessToken) -> authoritative role & kyc.status
   */
  async authenticateWithMe({ identifier, password }) {
    const cleanId = String(identifier || '').trim()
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
    const res = await apiClient.post('/auth/login', { identifier: cleanId, password })
    const data = res?.data || res
    const token = data?.accessToken || data?.token
    if (token) tokenStorage.setToken(token)
    if (data?.user) tokenStorage.setUser(data.user)
    return data
  },

  async forgotPassword({ identifier }) {
    const res = await apiClient.post('/auth/forgot-password', {
      identifier: String(identifier || '').trim(),
    })
    return res?.data || res
  },

  async requestOtp({ mobile, email }) {
    return apiClient.post('/auth/otp/request', { mobile, email })
  },

  async verifyOtp({ mobile, otp }) {
    const res = await apiClient.post('/auth/otp/verify', { mobile, otp })
    const data = res?.data || res
    const token = data?.accessToken || data?.token
    if (token) tokenStorage.setToken(token)
    if (data?.user) tokenStorage.setUser(data.user)
    return data
  },

  async getMe() {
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
      if (tokenStorage.getToken() && isBackendConfigured()) {
        await apiClient.post('/auth/logout').catch(() => {})
      }
    } finally {
      tokenStorage.clear()
    }
  },
}
