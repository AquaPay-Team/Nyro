import { apiClient, tokenStorage } from '../../core/http/apiClient'
import { getDescendantRoles, getRoleById, normalizeRole, ROLE_META } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'

/**
 * Production User, Hierarchy & KYC Management Service
 * Communicates strictly with backend /users/* and /kyc/* endpoints.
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

  async fetchBackendDescendantRoles(actorRole) {
    try {
      const res = await apiClient.get('/users/roles/descendants')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.roles || data?.items || []
    } catch (err) {
      if (err?.status === 404) {
        return getDescendantRoles(actorRole)
      }
      throw err
    }
  },

  async listUsers({
    roleId,
    actorRole,
    search = '',
    status = '',
    kycStatus = '',
    page = 1,
    limit = 100,
  } = {}) {
    const result = await this.listUsersPaginated({
      roleId,
      actorRole,
      search,
      status,
      kycStatus,
      page,
      limit,
    })
    return result.items
  },

  async listUsersPaginated({
    roleId,
    search = '',
    status = '',
    kycStatus = '',
    page = 1,
    limit = 10,
  } = {}) {
    const res = await apiClient.get('/users', {
      params: {
        roleId: roleId || undefined,
        search: search || undefined,
        status: status || undefined,
        kycStatus: kycStatus || undefined,
        page: page || undefined,
        limit: limit || undefined,
      },
    })
    const data = res?.data || res
    const rawItems = Array.isArray(data)
      ? data
      : data?.users || data?.items || data?.data || []
    const items = rawItems.map((u) => {
      const meta = getRoleById(u.role_id || u.roleId) || ROLE_META[normalizeRole(u.role_slug || u.role)]
      return {
        ...u,
        role: u.role || u.role_slug || meta?.slug || 'RT',
        roleId: Number(u.roleId || u.role_id || meta?.id || 8),
        phone: u.phone || u.mobile || '',
        shop: u.shop || u.shopname || '',
        kycStatus: u.kycStatus || u.kyc_status || u.kyc?.status || KYC_STATUSES.PENDING,
      }
    })
    const pagination = data?.pagination || data?.meta || {}
    const total = Number(data?.total ?? pagination?.total ?? items.length)
    const safeLimit = Number(pagination?.limit ?? limit) || 10
    const safePage = Number(pagination?.page ?? page) || 1
    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(
        1,
        Number(data?.totalPages ?? pagination?.totalPages ?? pagination?.last_page ?? Math.ceil(total / safeLimit)),
      ),
    }
  },

  async getUserById(userId) {
    const res = await apiClient.get(`/users/${userId}`)
    return res?.data || res
  },

  async createUser(payload) {
    const res = await apiClient.post('/users', payload)
    return res?.data || res
  },

  async reviewKyc({ userId, decision, reason = '' }) {
    const res = await apiClient.post(`/admin/kyc/${userId}/review`, {
      decision,
      reason,
    })
    return res?.data || res
  },

  async submitKycOnboarding(kycPayload) {
    const res = await apiClient.post('/kyc/submit', kycPayload)
    return res?.data || res
  },
}
