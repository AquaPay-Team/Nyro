import { apiClient, tokenStorage } from '../../core/http/apiClient'
import { isDigiPhoneAuthEnabled } from '../auth/authService'
import { digiPhoneDashboardService } from '../dashboard/digiPhoneDashboardService'

function shouldUseDigiPhoneDashboard() {
  if (tokenStorage.getUser()?.authProvider === 'digiphonepay') return true
  return isDigiPhoneAuthEnabled() && digiPhoneDashboardService.hasCredentials()
}

/**
 * Production Wallet & Financial Reports Service
 * All balances, QR config, settlement plans, and reports come from backend or DigiPhonePay APIs.
 */
export const walletService = {
  async getBalances() {
    if (shouldUseDigiPhoneDashboard()) {
      return digiPhoneDashboardService.getBalances()
    }
    try {
      const res = await apiClient.get('/wallet/balances')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async getRupayQr() {
    try {
      const res = await apiClient.get('/wallet/rupay-qr')
      return res?.data || res
    } catch (err) {
      if (err?.status === 404) return null
      throw err
    }
  },

  async submitRupayLoad({ amount, utr, slipFile, slipFileName }) {
    if (slipFile instanceof File || slipFile instanceof Blob) {
      const formData = new FormData()
      formData.append('amount', String(amount))
      formData.append('utr', String(utr || '').trim())
      formData.append('slip', slipFile, slipFileName || slipFile.name || 'payment-slip.png')
      const res = await apiClient.post('/wallet/rupay-load', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return res?.data || res
    }

    const res = await apiClient.post('/wallet/rupay-load', {
      amount: String(amount),
      utr: String(utr || '').trim(),
      slipFileName: slipFileName || '',
    })
    return res?.data || res
  },

  async getSettlementPlans() {
    try {
      const res = await apiClient.get('/wallet/settlement-plans')
      const data = res?.data || res
      return {
        categories: Array.isArray(data?.categories) ? data.categories : [],
        plans: Array.isArray(data?.plans) ? data.plans : Array.isArray(data) ? data : [],
      }
    } catch (err) {
      if (err?.status === 404) return { categories: [], plans: [] }
      throw err
    }
  },

  async initiateAddMoney(payload) {
    const res = await apiClient.post('/wallet/add-money', payload)
    return res?.data || res
  },

  async getTransferReturns({ page = 1, limit = 10, search = '' } = {}) {
    try {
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
    } catch (err) {
      if (err?.status === 404) return { items: [], total: 0, page, limit }
      throw err
    }
  },

  async getMetrics() {
    if (shouldUseDigiPhoneDashboard()) {
      return digiPhoneDashboardService.getMetrics()
    }
    try {
      const res = await apiClient.get('/reports/metrics')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || data || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async getCommissions() {
    try {
      const res = await apiClient.get('/reports/commissions')
      const data = res?.data || res
      return data || { metrics: [], slabs: [] }
    } catch (err) {
      if (err?.status === 404) return { metrics: [], slabs: [] }
      throw err
    }
  },
}
