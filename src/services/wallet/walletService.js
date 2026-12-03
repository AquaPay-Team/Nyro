import { apiClient, isBackendConfigured } from '../../core/http/apiClient'
import {
  defaultBalances,
  defaultStats,
  defaultCommissionData,
} from '../../data/dashboardData'

/**
 * Production Wallet & Financial Reports Service
 * Communicates with backend endpoints and falls back only when running offline in DEV.
 */
export const walletService = {
  async getBalances() {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/wallet/balances')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    }
    return import.meta.env.DEV ? defaultBalances : []
  },

  async submitRupayLoad(payload) {
    try {
      const res = await apiClient.post('/wallet/rupay-load', payload)
      return res?.data || res
    } catch (err) {
      if (!isBackendConfigured() && import.meta.env.DEV) {
        return { success: true, message: 'Request submitted (Dev mode)' }
      }
      throw err
    }
  },

  async getTransferReturns({ page = 1, limit = 10, search = '' } = {}) {
    if (!isBackendConfigured()) {
      return { items: [], total: 0, page, limit }
    }
    const res = await apiClient.get('/reports/transfer-returns', {
      params: { page, limit, search: search || undefined },
    })
    const data = res?.data || res
    const items = Array.isArray(data) ? data : data?.items || data?.data || []
    return {
      items,
      total: data?.total ?? items.length,
      page,
      limit,
    }
  },

  async getMetrics() {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/reports/metrics')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    }
    return import.meta.env.DEV ? defaultStats : []
  },

  async getCommissions() {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/reports/commissions')
      const data = res?.data || res
      return data || { metrics: [], slabs: [] }
    }
    return import.meta.env.DEV ? defaultCommissionData : { metrics: [], slabs: [] }
  },
}
