import { apiClient } from '../../core/http/apiClient'

/**
 * Production Payout Service
 * Manages customer KYC lookup, beneficiary management, and payouts via /payout/* APIs.
 */
export const payoutService = {
  async lookupCustomer(mobile) {
    try {
      const res = await apiClient.get('/payout/customer', { params: { mobile } })
      return res?.data || res
    } catch (err) {
      if (err?.status === 404) {
        return { mobile, customer: null, beneficiaries: [] }
      }
      throw err
    }
  },

  async verifyCustomerKyc(details) {
    const res = await apiClient.post('/payout/customer/verify', details)
    return res?.data || res
  },

  async listBeneficiaries(mobile) {
    if (!mobile) return []
    try {
      const res = await apiClient.get('/payout/beneficiaries', { params: { mobile } })
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async addBeneficiary({ mobile, account }) {
    const res = await apiClient.post('/payout/beneficiaries', { mobile, ...account })
    return res?.data || res
  },

  async verifyBeneficiary({ mobile, bankId }) {
    const res = await apiClient.post(`/payout/beneficiaries/${bankId}/verify`, { mobile })
    return res?.data || res
  },

  async initiatePayout(payload) {
    const res = await apiClient.post('/payout/transfer', payload)
    return res?.data || res
  },
}
