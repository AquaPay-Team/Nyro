import { apiClient } from '../../core/http/apiClient'

const BASE_URL = (import.meta.env.VITE_DIGIPHONE_BASE_URL || '').replace(/\/$/, '')
const PAYOUT_ENDPOINT = import.meta.env.VITE_PAYOUT_ENDPOINT || ''

const getPayoutUrl = () => {
  if (!PAYOUT_ENDPOINT) {
    throw new Error('VITE_PAYOUT_ENDPOINT is missing in .env.local')
  }
  return PAYOUT_ENDPOINT.startsWith('http')
    ? PAYOUT_ENDPOINT
    : `${BASE_URL}${PAYOUT_ENDPOINT.startsWith('/') ? PAYOUT_ENDPOINT : `/${PAYOUT_ENDPOINT}`}`
}

const unwrapPayload = (res) => {
  if (res && res.statuscode !== undefined) return res
  if (res?.data && res.data.statuscode !== undefined) return res.data
  return res?.data || res
}

const normalizeBeneficiary = (item, index = 0) => ({
  id: item?.id || item?.payout_id || item?.beneficiary_id || `BNF-${index + 1}`,
  name: item?.account_name || item?.name || item?.holder_name || '',
  bank: item?.bankname || item?.bank_name || item?.bank || '',
  accountNumber: String(item?.accountno || item?.account_number || item?.accountNumber || ''),
  ifsc: (item?.ifsccode || item?.ifsc || item?.ifsc_code || '').toUpperCase(),
  verified:
    item?.is_verified === true ||
    item?.is_verified === 1 ||
    String(item?.is_verified).toLowerCase() === 'true' ||
    String(item?.is_verified) === '1',
})

const buildTxnId = (payoutId, profileId) => {
  const safePayoutId = String(payoutId || 'TXN').replace(/\s+/g, '')
  const safeProfileId = String(profileId || '').replace(/\s+/g, '')
  return `${safePayoutId}${safeProfileId}${Date.now()}`
}

export const payoutService = {
  async lookupCustomer(mobile) {
    const url = getPayoutUrl()
    const res = await apiClient.post(url, {
      type: 'payoutlist',
      mobile: String(mobile),
    })
    const payload = unwrapPayload(res)

    if (String(payload?.statuscode || '').toUpperCase() === 'KYC') {
      return {
        mobile: String(mobile),
        customer: null,
        beneficiaries: [],
        message: payload?.message || 'Mobile not found. Please complete KYC',
      }
    }

    const dataArray = Array.isArray(payload?.data) ? payload.data : []
    const rawCustomer =
      payload?.customer ||
      dataArray[0] ||
      (payload?.data && !Array.isArray(payload?.data) ? payload.data : null)

    if (!rawCustomer || (!rawCustomer?.name && !rawCustomer?.fullName && !rawCustomer?.mobile)) {
      return { mobile: String(mobile), customer: null, beneficiaries: [] }
    }

    const rawBanks = dataArray.filter((row) =>
      Boolean(row?.accountno || row?.account_number || row?.bankname || row?.bank_name)
    )

    return {
      mobile: String(mobile),
      customer: {
        id: rawCustomer?.user_id || rawCustomer?.profile_id || rawCustomer?.id || '',
        mobile: String(rawCustomer?.mobile || mobile),
        fullName: rawCustomer?.name || rawCustomer?.fullName || rawCustomer?.full_name || '',
        dob: rawCustomer?.dob || '',
        city: rawCustomer?.city || '',
        aadhaar: String(rawCustomer?.aadhaar_number || rawCustomer?.aadhaar || ''),
      },
      beneficiaries: rawBanks.map((b, idx) => normalizeBeneficiary(b, idx)),
    }
  },

  async verifyCustomerKyc(details) {
    const url = getPayoutUrl()
    const res = await apiClient.post(url, {
      type: 'addpayout',
      name: details.fullName,
      mobile: String(details.mobile),
      city: details.city,
      dob: details.dob,
      aadhaar_number: String(details.aadhaar || ''),
    })
    const payload = unwrapPayload(res)

    if (String(payload?.statuscode || '').toUpperCase() === 'ERR') {
      throw new Error(payload?.message || 'Customer KYC verification failed.')
    }

    return this.lookupCustomer(details.mobile)
  },

  async listBanks() {
    const url = getPayoutUrl()
    const res = await apiClient.post(url, {
      type: 'allbanks',
    })
    const payload = unwrapPayload(res)
    const rawList = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
      ? payload
      : []

    return rawList
      .filter((item) => item?.name)
      .map((item) => ({
        id: item.id,
        name: String(item.name).trim().toUpperCase(),
        defaultIfsc: String(item.ifsc || '').trim().toUpperCase(),
      }))
  },

  async listBeneficiaries(mobile) {
    if (!mobile) return []
    const result = await this.lookupCustomer(mobile)
    return result?.beneficiaries || []
  },

  async addBeneficiary({ mobile, aadhaar, account }) {
    const url = getPayoutUrl()
    const res = await apiClient.post(url, {
      type: 'addbank',
      bank_name: account.bank,
      ifsc: account.ifsc,
      account_number: String(account.accountNumber),
      account_name: account.name,
      mobile: String(mobile),
      aadhaar_number: String(aadhaar || ''),
    })
    const payload = unwrapPayload(res)

    if (String(payload?.statuscode || '').toUpperCase() === 'ERR') {
      throw new Error(payload?.message || 'Unable to add bank account.')
    }

    const refreshed = await this.lookupCustomer(mobile)
    return refreshed?.beneficiaries || []
  },

  async verifyBeneficiary({ mobile, bankId, profileId, account }) {
    const url = getPayoutUrl()
    const txnid = buildTxnId(bankId, profileId)

    const res = await apiClient.post(url, {
      type: 'payoutverify',
      txnid,
      payout_id: bankId,
      id: bankId,
      mobile: String(mobile),
      bank_name: account?.bank || '',
      ifsc: account?.ifsc || '',
      account_number: String(account?.accountNumber || ''),
      account_name: account?.name || '',
    })
    const payload = unwrapPayload(res)
    const status = String(payload?.statuscode || '').toUpperCase()

    if (status !== 'TXN') {
      throw new Error(payload?.message || 'Bank account verification failed.')
    }

    const refreshed = await this.lookupCustomer(mobile)
    return {
      txnid,
      message: payload?.message || 'Bank account verified successfully.',
      beneficiaries: refreshed?.beneficiaries || [],
    }
  },

  async initiatePayout({ payoutId, profileId, amount, mode = 'IMPS' }) {
    const url = getPayoutUrl()
    const txnid = buildTxnId(payoutId, profileId)

    const res = await apiClient.post(url, {
      type: 'transaction',
      payout_id: payoutId,
      amount: String(amount),
      mode: String(mode || 'IMPS').toUpperCase(),
      txnid,
    })
    const payload = unwrapPayload(res)
    const status = String(payload?.statuscode || '').toUpperCase()

    if (status !== 'TXN') {
      throw new Error(payload?.message || 'Payout transaction failed.')
    }

    return {
      txnid,
      statuscode: status,
      message: payload?.message || 'Payout initiated successfully.',
      data: payload?.data || payload,
    }
  },
}