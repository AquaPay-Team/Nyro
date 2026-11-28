import { apiClient, tokenStorage } from '../../core/http/apiClient'

/**
 * Production Auth Service
 * Communicates directly with backend authentication endpoints.
 * In local development, provides an automatic fallback session if the backend API is offline.
 */
export const authService = {
  async loginWithPassword({ email, password }) {
    try {
      const res = await apiClient.post('/auth/login', { email, password })
      const data = res?.data || res
      if (data?.token) tokenStorage.setToken(data.token)
      if (data?.user) tokenStorage.setUser(data.user)
      return data
    } catch (err) {
      // In local dev without live backend, gracefully grant a dev session so developers are not locked out
      if (import.meta.env.DEV && (!err.response || err.response?.status === 404 || err.code === 'ERR_NETWORK')) {
        const devUser = {
          id: '101',
          name: email && email.includes('@') ? email.split('@')[0] : 'Karan Gehlot',
          email: email || 'KaranGehlot2002@gmail.com',
          role: 'admin',
          phone: '9104202120',
          shop: 'NYRO Technologies HQ',
        }
        const devToken = 'dev_bearer_token_' + Date.now()
        tokenStorage.setToken(devToken)
        tokenStorage.setUser(devUser)
        return { token: devToken, user: devUser }
      }
      throw err
    }
  },

  async requestOtp({ mobile, email }) {
    try {
      return await apiClient.post('/auth/otp/request', { mobile, email })
    } catch (err) {
      if (import.meta.env.DEV) return { success: true, message: 'OTP sent (Dev mode)' }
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
      if (import.meta.env.DEV && (!err.response || err.response?.status === 404 || err.code === 'ERR_NETWORK')) {
        const devUser = {
          id: '101',
          name: 'Karan Gehlot',
          email: 'KaranGehlot2002@gmail.com',
          role: 'admin',
          phone: mobile || '9104202120',
          shop: 'NYRO Technologies HQ',
        }
        const devToken = 'dev_bearer_token_' + Date.now()
        tokenStorage.setToken(devToken)
        tokenStorage.setUser(devUser)
        return { token: devToken, user: devUser }
      }
      throw err
    }
  },

  async resetPassword({ mobile, otp, newPassword }) {
    try {
      return await apiClient.post('/auth/password/reset', { mobile, otp, newPassword })
    } catch (err) {
      if (import.meta.env.DEV) return { success: true }
      throw err
    }
  },

  async changePassword({ currentPassword, newPassword }) {
    try {
      return await apiClient.post('/auth/password/change', { currentPassword, newPassword })
    } catch (err) {
      if (import.meta.env.DEV) return { success: true }
      throw err
    }
  },

  async logout() {
    try {
      if (tokenStorage.getToken()) {
        await apiClient.post('/auth/logout').catch(() => {})
      }
    } finally {
      tokenStorage.clear()
    }
  },
}
