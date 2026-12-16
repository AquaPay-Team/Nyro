import { apiClient, isBackendConfigured, tokenStorage } from '../../core/http/apiClient'
import { portalMasterService } from './portalMasterService'

/**
 * Production Admin Portal API Service
 * Handles dashboard analytics, fund management, Rupay QR verification, master registries, schemes, and sliders.
 */
export const adminPortalService = {
  async getDashboardStats() {
    try {
      const res = await apiClient.get('/admin/dashboard')
      return res?.data || res || { wallets: {}, businessStats: [] }
    } catch (err) {
      if (err?.status === 404) return { wallets: {}, businessStats: [] }
      throw err
    }
  },

  async getFundLedger({ page = 1, limit = 20, search = '' } = {}) {
    try {
      const res = await apiClient.get('/admin/fund/ledger', {
        params: { page, limit, search: search || undefined },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total ?? items.length }
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0 }
      throw err
    }
  },

  async getRupayPending({ page = 1, limit = 50, status } = {}) {
    try {
      const res = await apiClient.get('/admin/fund/rupay-requests', {
        params: { page, limit, status: status || undefined },
      })
      const data = res?.data || res
      const items = Array.isArray(data) ? data : data?.items || data?.data || []
      return { items, total: data?.total ?? items.length }
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0 }
      throw err
    }
  },

  async decideRupayRequest({ id, decision, remark = '' }) {
    const res = await apiClient.patch(`/admin/fund/rupay-requests/${id}`, {
      decision,
      remark,
    })
    return res?.data || res
  },

  async submitTransferReturn({ mode, targetUser, amount, remark }) {
    const res = await apiClient.post('/admin/fund/transfer-return', {
      mode,
      targetUser,
      amount,
      remark,
    })
    return res?.data || res
  },

  async getServices({ sync = false } = {}) {
    const isDigiPhoneSession = tokenStorage.getUser()?.authProvider === 'digiphonepay'
    if (!sync && !isDigiPhoneSession && isBackendConfigured() && tokenStorage.getToken()) {
      try {
        const res = await apiClient.get('/admin/master/services')
        const data = res?.data || res
        const items = Array.isArray(data) ? data : data?.items || []
        if (items.length > 0) {
          return portalMasterService.applyRemoteStatuses(items)
        }
      } catch {
        // Fallback to frontend-only DigiPhonePay endpoint when backend is unavailable
      }
    }

    const list = await portalMasterService.listServices({ sync })
    if (sync && !isDigiPhoneSession && isBackendConfigured() && tokenStorage.getToken()) {
      apiClient
        .get('/admin/master/services', { params: { sync: '1' } })
        .catch(() => null)
    }
    return list
  },

  async toggleService(id, active) {
    const result = await portalMasterService.toggleService(id, active)
    const isDigiPhoneSession = tokenStorage.getUser()?.authProvider === 'digiphonepay'
    if (!isDigiPhoneSession && isBackendConfigured() && tokenStorage.getToken()) {
      apiClient
        .patch(`/admin/master/services/${id}`, { active })
        .then(() => portalMasterService.markOverrideSynced(id))
        .catch(() => null)
    }
    return result
  },

  async getSchemes() {
    try {
      const res = await apiClient.get('/admin/master/schemes')
      const data = res?.data || res
      if (Array.isArray(data)) return { schemes: data, products: [] }
      return {
        schemes: Array.isArray(data?.schemes) ? data.schemes : data?.items || [],
        products: Array.isArray(data?.products) ? data.products : [],
      }
    } catch (err) {
      if (err?.status === 404) return { schemes: [], products: [] }
      throw err
    }
  },

  async createScheme(payload) {
    const res = await apiClient.post('/admin/master/schemes', payload)
    return res?.data || res
  },

  async updateSchemeCommissions(schemeId, products) {
    const res = await apiClient.put(`/admin/master/schemes/${schemeId}/commissions`, { products })
    return res?.data || res
  },

  async getSettlementT1() {
    try {
      const res = await apiClient.get('/admin/master/settlement-t1')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async applySettlementT1(payload) {
    const res = await apiClient.post('/admin/master/settlement-t1', payload)
    return res?.data || res
  },

  async getMasterRegistry(type) {
    try {
      const res = await apiClient.get(`/admin/master/${type}`)
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async createMasterRegistryItem(type, payload) {
    const res = await apiClient.post(`/admin/master/${type}`, payload)
    return res?.data || res
  },

  async toggleMasterRegistryItem(type, id, status) {
    const res = await apiClient.patch(`/admin/master/${type}/${id}`, { status })
    return res?.data || res
  },

  async getSliders() {
    try {
      const res = await apiClient.get('/admin/master/sliders')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async uploadSliders(files = []) {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    const res = await apiClient.post('/admin/master/sliders', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res?.data || res
  },

  async deleteSlider(id) {
    const res = await apiClient.delete(`/admin/master/sliders/${id}`)
    return res?.data || res
  },
}
