import { apiClient, tokenStorage, isBackendConfigured } from '../../core/http/apiClient'
import { ROLES, isAdminRole, isNormalUserRole } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'

function isOfflineDevFallback(err) {
  if (isBackendConfigured()) return false
  if (!import.meta.env.DEV) return false
  return !err?.status || err.status === 404 || err.code === 'ERR_NETWORK'
}

/**
 * Production Auth Service
 * Communicates with /auth/* endpoints.
 */
export const authService = {
  /**
   * Phase 1 two-step credential verification:
   * 1) POST /auth/login -> accessToken
   * 2) GET /auth/me (with Bearer accessToken) -> authoritative role & kyc.status
   */
  async authenticateWithMe({ identifier, password }) {
    const cleanId = String(identifier || '').trim()
    try {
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
    } catch (err) {
      if (isOfflineDevFallback(err)) {
        const lower = cleanId.toLowerCase()
        const isAdminEmail = lower.includes('admin')
        const isPendingEmail = lower.includes('pending') || lower.includes('kyc')
        const devUser = {
          id: isAdminEmail ? '1' : '132',
          name: cleanId.includes('@') ? cleanId.split('@')[0] : cleanId || 'Karan Gehlot',
          email: cleanId.includes('@') ? cleanId : 'KaranGehlot2002@gmail.com',
          role: isAdminEmail ? ROLES.AD : ROLES.MD,
          role_id: isAdminEmail ? 1 : 6,
          phone: '9104202120',
          shop: 'NYRO Pay Point #132',
          kyc: {
            status: isAdminEmail
              ? KYC_STATUSES.APPROVED
              : isPendingEmail
                ? KYC_STATUSES.PENDING
                : KYC_STATUSES.APPROVED,
          },
        }
        const devToken = 'dev_bearer_token_' + Date.now()
        return { token: devToken, user: devUser }
      }
      throw err
    }
  },

  async loginWithPassword({ identifier, email, password }) {
    try {
      const cleanId = String(identifier || email || '').trim()
      const res = await apiClient.post('/auth/login', { identifier: cleanId, password })
      const data = res?.data || res
      const token = data?.accessToken || data?.token
      if (token) tokenStorage.setToken(token)
      if (data?.user) tokenStorage.setUser(data.user)
      return data
    } catch (err) {
      if (isOfflineDevFallback(err)) {
        const target = String(identifier || email || '')
        const isAdminEmail = target.toLowerCase().includes('admin')
        const devUser = {
          id: isAdminEmail ? '1' : '132',
          name: target && target.includes('@') ? target.split('@')[0] : 'Karan Gehlot',
          email: target || 'KaranGehlot2002@gmail.com',
          role: isAdminEmail ? ROLES.AD : ROLES.MD,
          phone: '9104202120',
          shop: 'NYRO Pay Point #132',
          kyc: { status: KYC_STATUSES.APPROVED },
        }
        const devToken = 'dev_bearer_token_' + Date.now()
        tokenStorage.setToken(devToken)
        tokenStorage.setUser(devUser)
        return { token: devToken, user: devUser }
      }
      throw err
    }
  },

  async forgotPassword({ identifier }) {
    try {
      const res = await apiClient.post('/auth/forgot-password', {
        identifier: String(identifier || '').trim(),
      })
      return res?.data || res
    } catch (err) {
      if (isOfflineDevFallback(err)) return { success: true }
      throw err
    }
  },

  async requestOtp({ mobile, email }) {
    try {
      return await apiClient.post('/auth/otp/request', { mobile, email })
    } catch (err) {
      if (isOfflineDevFallback(err)) return { success: true, message: 'OTP sent (Dev mode)' }
      throw err
    }
  },

  async verifyOtp({ mobile, otp }) {
    try {
      const res = await apiClient.post('/auth/otp/verify', { mobile, otp })
      const data = res?.data || res
      if (data?.token) tokenStorage.setToken(data.token)
      if (data?.user) tokenStorage.setUser(data.user)
      return data
    } catch (err) {
      if (isOfflineDevFallback(err)) {
        const existingUser = tokenStorage.getUser()
        const devUser = existingUser || {
          id: '132',
          name: 'Karan Gehlot',
          email: 'KaranGehlot2002@gmail.com',
          role: ROLES.MD,
          phone: mobile || '9104202120',
          shop: 'NYRO Pay Point #132',
          city: 'Jodhpur',
          state: 'Rajasthan',
          pincode: '342001',
          kyc: { status: KYC_STATUSES.APPROVED },
        }
        const devToken = 'dev_bearer_token_' + Date.now()
        tokenStorage.setToken(devToken)
        tokenStorage.setUser(devUser)
        return { token: devToken, user: devUser }
      }
      throw err
    }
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
    try {
      const nextPassword = password || newPassword
      return await apiClient.post('/auth/reset-password', {
        ...(token ? { token } : {}),
        ...(mobile && !token ? { mobile } : {}),
        otp,
        password: nextPassword,
      })
    } catch (err) {
      if (isOfflineDevFallback(err)) return { success: true }
      throw err
    }
  },

  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    try {
      return await apiClient.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword: confirmPassword ?? newPassword,
      })
    } catch (err) {
      if (isOfflineDevFallback(err)) return { success: true }
      throw err
    }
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
