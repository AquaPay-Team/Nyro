import { tokenStorage } from '../../core/http/apiClient'

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function resolveProviderUrl(endpointValue, missingEndpointMsg) {
  const endpoint = cleanEnvValue(endpointValue)
  if (!endpoint) {
    throw new Error(missingEndpointMsg)
  }
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint
  }
  const baseUrl = cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
    import.meta.env.VITE_PORTAL_BASE_URL ||
    import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')

  if (!baseUrl) {
    throw new Error('Provider base URL is missing in .env.local')
  }
  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
}

function getPayoutUrl() {
  return resolveProviderUrl(
    import.meta.env.VITE_PAYOUT_ENDPOINT,
    'VITE_PAYOUT_ENDPOINT is missing in .env.local',
  )
}

function getBeneficiaryRegisterUrl() {
  return resolveProviderUrl(
    import.meta.env.VITE_PAYOUT_BENE_REGISTER_ENDPOINT,
    'VITE_PAYOUT_BENE_REGISTER_ENDPOINT is missing in .env.local',
  )
}

function getBeneficiaryEnquiryUrl() {
  return resolveProviderUrl(
    import.meta.env.VITE_PAYOUT_BENE_ENQUIRY_ENDPOINT,
    'VITE_PAYOUT_BENE_ENQUIRY_ENDPOINT is missing in .env.local',
  )
}

function getPayoutInitiateUrl() {
  return resolveProviderUrl(
    import.meta.env.VITE_PAYOUT_INITIATE_ENDPOINT,
    'VITE_PAYOUT_INITIATE_ENDPOINT is missing in .env.local',
  )
}

function getPayoutToken() {
  const storedUser = tokenStorage.getUser()
  const sessionToken =
    storedUser?.authProvider === 'digiphonepay' ? tokenStorage.getToken() || '' : ''

  return cleanEnvValue(
    sessionToken ||
    import.meta.env.VITE_PORTAL_TOKEN ||
    import.meta.env.VITE_BBPS_TOKEN ||
    tokenStorage.getToken() ||
    '',
  )
    .replace(/^Bearer\s+/i, '')
    .trim()
}

function isUpstreamFailure(payload, httpOk) {
  if (!httpOk) return true
  if (!payload || typeof payload !== 'object') return false
  if (payload.status === false || payload.success === false) return true

  const statusStr = String(payload.status || '').trim().toLowerCase()
  if (statusStr === 'error' || statusStr === 'failed' || statusStr === 'fail') {
    return true
  }

  const codeStr = String(payload.statuscode || payload.statusCode || '')
    .trim()
    .toUpperCase()
  if (
    codeStr === 'ERR' ||
    codeStr === 'FAL' ||
    codeStr === 'FAIL' ||
    /^[45]\d{2}$/.test(codeStr)
  ) {
    return true
  }

  return false
}

async function postPayout(fields, targetUrl) {
  const url = targetUrl || getPayoutUrl()
  const token = getPayoutToken()
  if (!token) {
    throw new Error('Authentication token is required for payout service.')
  }

  const formData = new FormData()
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value))
    }
  })

  let response
  let rawText = ''
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: formData,
    })
    rawText = await response.text()
  } catch (err) {
    const isTimeout = err?.name === 'AbortError' || /timeout/i.test(String(err?.message || ''))
    const wrapped = new Error(
      isTimeout
        ? 'Request timed out. Please check Transaction Report before retrying.'
        : 'Unable to reach payout service right now. Please try again.',
    )
    wrapped.status = isTimeout ? 408 : 0
    throw wrapped
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Payout service returned an invalid response.')
  }

  if (payload && payload.statuscode !== undefined) return { response, payload }
  if (payload?.data && payload.data.statuscode !== undefined) {
    return { response, payload: payload.data }
  }
  return { response, payload: payload?.data && !Array.isArray(payload.data) ? payload : payload }
}

function assertPayoutOk(response, payload, fallbackMessage) {
  const codeStr = String(payload?.statuscode || payload?.statusCode || '').trim()
  if (response.status === 401 || response.status === 403 || codeStr === '401' || codeStr === '403') {
    throw new Error(payload?.message || 'Payout authentication failed. Please check your token.')
  }
  if (isUpstreamFailure(payload, response.ok)) {
    throw new Error(payload?.message || payload?.error || fallbackMessage)
  }
}

const BENE_EXTRAS_STORAGE_KEY = 'nyro_beneficiary_extras'

function readBeneExtras() {
  try {
    const raw = localStorage.getItem(BENE_EXTRAS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveBeneExtra({ mobile, accountNumber, email }) {
  const cleanEmail = String(email || '').trim()
  const cleanAcc = String(accountNumber || '').trim()
  if (!cleanEmail || !cleanAcc) return
  try {
    const map = readBeneExtras()
    const key = `${String(mobile || '').trim()}:${cleanAcc}`
    map[key] = { ...(map[key] || {}), email: cleanEmail }
    localStorage.setItem(BENE_EXTRAS_STORAGE_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
}

const normalizeBeneficiary = (item) => {
  const rawId = item?.id ?? item?.payout_id ?? item?.beneficiary_id ?? ''
  const accountNumber = String(item?.accountno || item?.account_number || item?.accountNumber || '')
  const mobile = String(item?.mobile || '').trim()
  const extras = readBeneExtras()
  const cached = extras[`${mobile}:${accountNumber}`] || {}

  const verified =
    item?.is_verified === true ||
    item?.is_verified === 1 ||
    String(item?.is_verified).toLowerCase() === 'true' ||
    String(item?.is_verified) === '1'
  const rawNixafinStatus = String(item?.nixafin_status || item?.status || '').trim()

  return {
    id: rawId !== '' && rawId !== null && rawId !== undefined ? rawId : '',
    name: item?.account_name || item?.name || item?.holder_name || '',
    bank: item?.bankname || item?.bank_name || item?.bank || '',
    accountNumber,
    ifsc: (item?.ifsccode || item?.ifsc || item?.ifsc_code || '').toUpperCase(),
    email: item?.email_id || item?.email || '',
    beneCode: item?.bene_code || item?.beneCode || item?.benecode || '',
    verified:
      item?.is_verified === true ||
      item?.is_verified === 1 ||
      String(item?.is_verified).toLowerCase() === 'true' ||
      String(item?.is_verified) === '1' ||
      Boolean(item?.bene_code || item?.beneCode || item?.benecode),
  }
}

const buildTxnId = (payoutId, profileId) => {
  const safeProfileId = String(profileId || '').replace(/[^A-Za-z0-9]/g, '')
  if (safeProfileId) {
    return `NYR${safeProfileId}${Date.now()}`.slice(0, 32)
  }
  const safePayoutId = String(payoutId || 'TXN').replace(/[^A-Za-z0-9]/g, '').slice(0, 8)
  const ts = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `NYR${safePayoutId}${ts}${rand}`.slice(0, 32)
}

export const payoutService = {
  async lookupCustomer(mobile) {
    const cleanMobile = String(mobile || '').trim()
    const { response, payload } = await postPayout({
      type: 'payoutlist',
      mobile: cleanMobile,
      payout_type: 'nixafin_v3',
    })

    if (String(payload?.statuscode || '').toUpperCase() === 'KYC') {
      return {
        mobile: cleanMobile,
        customer: null,
        beneficiaries: [],
        message: payload?.message || 'Mobile not found. Please complete KYC',
      }
    }

    assertPayoutOk(response, payload, 'Unable to fetch customer details right now.')

    const dataArray = Array.isArray(payload?.data) ? payload.data : []
    const rawCustomer =
      payload?.customer ||
      dataArray[0] ||
      (payload?.data && !Array.isArray(payload?.data) ? payload.data : null)

    if (!rawCustomer || (!rawCustomer?.name && !rawCustomer?.fullName && !rawCustomer?.mobile)) {
      return { mobile: cleanMobile, customer: null, beneficiaries: [] }
    }

    const rawBanks = dataArray.filter((row) =>
      Boolean(row?.accountno || row?.account_number || row?.bankname || row?.bank_name),
    )

    return {
      mobile: cleanMobile,
      customer: {
        id: rawCustomer?.user_id || rawCustomer?.profile_id || rawCustomer?.id || '',
        mobile: String(rawCustomer?.mobile || cleanMobile),
        fullName: rawCustomer?.name || rawCustomer?.fullName || rawCustomer?.full_name || '',
        dob: rawCustomer?.dob || '',
        city: rawCustomer?.city || '',
        aadhaar: String(rawCustomer?.aadhaar_number || rawCustomer?.aadhaar || ''),
        totalLimit:
          rawCustomer?.total_limit !== undefined && rawCustomer?.total_limit !== null
            ? Number(rawCustomer.total_limit)
            : null,
        usedLimit:
          rawCustomer?.used_limit !== undefined && rawCustomer?.used_limit !== null
            ? Number(rawCustomer.used_limit)
            : null,
        remainingLimit:
          rawCustomer?.remaining_limit !== undefined && rawCustomer?.remaining_limit !== null
            ? Number(rawCustomer.remaining_limit)
            : null,
      },
      beneficiaries: rawBanks.map((b) => normalizeBeneficiary(b)),
    }
  },

  async verifyCustomerKyc(details) {
    const { response, payload } = await postPayout({
      type: 'addpayout',
      payout_type: 'nixafin_v3',
      name: details.fullName,
      mobile: String(details.mobile),
      city: details.city,
      dob: details.dob,
      aadhaar_number: String(details.aadhaar || ''),
    })

    assertPayoutOk(response, payload, 'Customer KYC verification failed.')

    return this.lookupCustomer(details.mobile)
  },

  async listBanks() {
    const { response, payload } = await postPayout({
      type: 'allbanks',
    })

    assertPayoutOk(response, payload, 'Unable to load bank list right now.')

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

  async registerBeneficiary({ payoutId, email, profileId = '', account = {}, mobile = '' }) {
    if (payoutId === undefined || payoutId === null || String(payoutId).trim() === '') {
      throw new Error('Beneficiary payout ID is missing. Please refresh the list and try again.')
    }
    const cleanEmail = String(email || '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Valid email address is required to register beneficiary.')
    }

    const txnid = buildTxnId(payoutId, profileId)
    const { response, payload } = await postPayout(
      {
        payout_id: payoutId,
        email_id: cleanEmail,
        txnid,
      },
      getBeneficiaryRegisterUrl(),
    )

    assertPayoutOk(response, payload, 'Beneficiary registration failed.')

    const regData =
      payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? payload.data
        : payload

    return {
      payoutId,
      txnid,
      accountNumber: String(
        regData?.account_number ||
        regData?.accountno ||
        regData?.accountNumber ||
        account?.accountNumber ||
        '',
      ),
      bankName: String(
        regData?.bank_name || regData?.bankname || regData?.bank || account?.bank || '',
      ),
      beneCode: String(
        regData?.bene_code ||
        regData?.beneCode ||
        regData?.benecode ||
        regData?.bene_id ||
        '',
      ),
      beneficiaryName: String(
        regData?.beneficiary_name ||
        regData?.account_name ||
        regData?.name ||
        account?.name ||
        '',
      ),
      email: String(regData?.email_id || regData?.email || cleanEmail),
      ifsc: String(regData?.ifsc || regData?.ifsccode || account?.ifsc || '').toUpperCase(),
      mobile: String(regData?.mobile || regData?.mobile_number || mobile || ''),
      message: payload?.message || 'Beneficiary registered successfully',
    }
  },

  async enquiryBeneficiary({ payoutId }) {
    if (payoutId === undefined || payoutId === null || String(payoutId).trim() === '') {
      throw new Error('Beneficiary payout ID is missing. Please refresh the list and try again.')
    }

    const { response, payload } = await postPayout(
      {
        payout_id: payoutId,
      },
      getBeneficiaryEnquiryUrl(),
    )

    assertPayoutOk(response, payload, 'Unable to verify beneficiary details.')

    const data =
      payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? payload.data
        : payload

    return {
      payoutId,
      beneCode: String(data?.beneCode || data?.bene_code || ''),
      beneficiaryName: String(data?.beneficiaryName || data?.beneficiary_name || ''),
      accountNumber: String(data?.accountNumber || data?.account_number || ''),
      bankName: String(data?.bankName || data?.bank_name || ''),
      ifsc: String(data?.ifscCode || data?.ifsc || '').toUpperCase(),
      email: String(data?.emailId || data?.email_id || data?.email || ''),
      mobile: String(data?.mobileNumber || data?.mobile || ''),
      status: String(data?.status || ''),
      message: payload?.message || 'Beneficiary details retrieved successfully.',
    }
  },

  async addBeneficiary({ mobile, aadhaar, profileId = '', account }) {
    const cleanEmail = String(account?.email || '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.')
    }

    const { response, payload } = await postPayout({
      type: 'addbank',
      payout_type: 'nixafin_v3',
      bank_name: account.bank,
      ifsc: account.ifsc,
      account_number: String(account.accountNumber),
      account_name: account.name,
      mobile: String(mobile),
      aadhaar_number: String(aadhaar || ''),
    }
    if (cleanEmail) {
      fields.email = cleanEmail
    }

    const { response, payload } = await postPayout(fields)

    assertPayoutOk(response, payload, 'Unable to add bank account.')

    const directPayoutId =
      payload?.payout_id ?? payload?.data?.payout_id ?? payload?.data?.id ?? ''

    const afterAdd = await this.lookupCustomer(mobile)
    const listAfterAdd = Array.isArray(afterAdd?.beneficiaries) ? afterAdd.beneficiaries : []
    const cleanAcc = String(account.accountNumber || '').trim()
    const cleanIfsc = String(account.ifsc || '').trim().toUpperCase()

    const matched = directPayoutId
      ? listAfterAdd.find((b) => String(b.id) === String(directPayoutId)) || {
          id: directPayoutId,
          accountNumber: cleanAcc,
          bank: account.bank,
          ifsc: cleanIfsc,
          name: account.name,
        }
      : [...listAfterAdd]
          .reverse()
          .find(
            (b) =>
              String(b.accountNumber || '').trim() === cleanAcc &&
              (!cleanIfsc || String(b.ifsc || '').trim().toUpperCase() === cleanIfsc),
          ) || listAfterAdd[listAfterAdd.length - 1]

    if (
      !matched ||
      matched.id === undefined ||
      matched.id === null ||
      String(matched.id).trim() === ''
    ) {
      throw new Error('Unable to resolve newly added beneficiary ID. Please refresh and try again.')
    }

    const registered = await this.registerBeneficiary({
      payoutId: matched.id,
      email: cleanEmail,
      profileId,
      account: {
        ...account,
        accountNumber: matched.accountNumber || account.accountNumber,
        bank: matched.bank || account.bank,
        ifsc: matched.ifsc || account.ifsc,
        name: matched.name || account.name,
        email: cleanEmail,
      },
      mobile,
    })

    const refreshedList = listAfterAdd.map((b) =>
      String(b.id) === String(matched.id)
        ? {
            ...b,
            verified: true,
            email: b.email || registered.email,
            beneCode: b.beneCode || registered.beneCode,
          }
        : b,
    )

    return {
      registered,
      beneficiaries: refreshedList,
    }
  },

  async initiatePayout({ payoutId, profileId, amount, mode = 'IMPS', purpose = 'Business payment' }) {
    if (payoutId === undefined || payoutId === null || String(payoutId).trim() === '') {
      throw new Error('Beneficiary payout ID is missing. Please refresh the list and try again.')
    }

    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      throw new Error('Please enter a valid payout amount.')
    }

    const safeProfileId = String(profileId || '').replace(/[^A-Za-z0-9]/g, '')
    const txnid = safeProfileId
      ? `T${safeProfileId}${Date.now()}`.slice(0, 32)
      : buildTxnId(payoutId, profileId)
    const cleanMode = String(mode || 'IMPS').trim().toUpperCase()
    const cleanPurpose = String(purpose || 'Business payment').trim()

    const { response, payload } = await postPayout(
      {
        purpose: cleanPurpose,
        payout_id: payoutId,
        amount: String(numericAmount),
        transfer_mode: cleanMode,
        txnid,
      },
      getPayoutInitiateUrl(),
    )

    if (response.status === 401 || response.status === 403) {
      throw new Error(payload?.message || 'Payout authentication failed. Please check your token.')
    }
    if (!response.ok) {
      const err = new Error(payload?.message || payload?.error || 'Payout transaction failed.')
      err.status = response.status
      throw err
    }

    const outerCode = String(payload?.statuscode || payload?.statusCode || '')
      .trim()
      .toUpperCase()
    const innerStatusCode = String(payload?.data?.statuscode || payload?.data?.statusCode || '')
      .trim()
      .toUpperCase()
    const innerData =
      payload?.data?.data && typeof payload.data.data === 'object'
        ? payload.data.data
        : payload?.data && typeof payload.data === 'object'
          ? payload.data
          : {}
    const isInnerFailure = ['ERR', 'TXF', 'FAILED', 'FAILURE', 'REJECTED'].includes(
      innerStatusCode,
    )

    if (outerCode === 'ERR' || outerCode === 'FAL' || outerCode === 'FAIL' || isInnerFailure) {
      throw new Error(
        payload?.data?.message || payload?.message || 'Unable to process transaction',
      )
    }

    const isInitiated = outerCode === 'TXP' || outerCode === 'TXN'
    if (!isInitiated) {
      return {
        txnid,
        statuscode: outerCode || 'UNKNOWN',
        outcome: 'unclear',
        message:
          payload?.message ||
          'Transaction status is unclear. Please check Reports before retrying.',
        apiTxnId: innerData?.apiTxnId || innerData?.requestId || '',
        utr: innerData?.utr || '',
        data: innerData,
      }
    }

    return {
      txnid,
      statuscode: outerCode,
      outcome: 'initiated',
      message:
        payload?.message ||
        'Your transaction has been initiated successfully. Please check Reports for more details.',
      apiTxnId: innerData?.apiTxnId || innerData?.requestId || '',
      utr: innerData?.utr || '',
      amount: innerData?.amount ?? String(numericAmount),
      beneficiaryName: innerData?.beneficiaryName || '',
      bankName: innerData?.bankName || '',
      accountNumber: innerData?.accountNumber || '',
      data: innerData,
    }
  },
}