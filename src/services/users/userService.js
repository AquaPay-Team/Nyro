import { apiClient, tokenStorage } from '../../core/http/apiClient'

/**
 * Production User Profile Service
 */
export const userService = {
  async getProfile() {
    const res = await apiClient.get('/users/me')
    const profile = res?.data || res
    if (profile) tokenStorage.setUser(profile)
    return profile
  },

  async updateProfile(updates) {
    const res = await apiClient.put('/users/me', updates)
    const profile = res?.data || res
    if (profile) tokenStorage.setUser(profile)
    return profile
  },
}
