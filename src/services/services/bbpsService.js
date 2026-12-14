import { apiClient } from '../../core/http/apiClient'

/**
 * BBPS Credit Card & Utility Services API Layer
 */
export const bbpsService = {
  async getCreditCardBillers() {
    try {
      const res = await apiClient.get('/services/bbps/credit-card/billers')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.items || data?.billers || []
    } catch (err) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async fetchCreditCardBill({ billerId, opcode, billerName, cardLast4, mobile }) {
    const res = await apiClient.post('/services/bbps/credit-card/fetch-bill', {
      billerId,
      opcode: opcode || billerId,
      billerName,
      cardLast4,
      mobile,
    })
    return res?.data || res
  },

  async payCreditCardBill({
    billerId,
    opcode,
    billerName,
    cardLast4,
    mobile,
    amount,
    pan,
    fetchReference,
  }) {
    const res = await apiClient.post('/services/bbps/credit-card/pay', {
      billerId,
      opcode: opcode || billerId,
      billerName,
      cardLast4,
      mobile,
      amount,
      pan,
      fetchReference,
    })
    return res?.data || res
  },
}
