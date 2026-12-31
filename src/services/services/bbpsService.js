function getBbpsConfig() {
  const baseUrl = String(
    import.meta.env.VITE_BBPS_BASE_URL ||
      import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      '',
  )
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/\/+$/, '')

  if (!baseUrl) {
    throw new Error('BBPS base URL is missing. Set VITE_BBPS_BASE_URL in your .env.local file.')
  }

  const token = String(import.meta.env.VITE_BBPS_TOKEN || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim()

  if (!token) {
    throw new Error('BBPS token is missing. Set VITE_BBPS_TOKEN in your .env.local file.')
  }

  return { baseUrl, token }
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

async function callDigiPhonePay({ path, method = 'GET', formFields = null }) {
  const { baseUrl, token } = getBbpsConfig()
  const url = `${baseUrl}${path}`

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  }

  if (formFields && method !== 'GET') {
    const formData = new FormData()
    Object.entries(formFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value))
      }
    })
    options.body = formData
  }

  let response
  let rawText = ''
  try {
    response = await fetch(url, options)
    rawText = await response.text()
  } catch {
    throw new Error('Unable to reach BBPS provider service right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('BBPS provider returned an invalid response.')
  }

  const bodyCodeStr = String(payload?.statuscode || payload?.statusCode || '').trim()
  if (
    response.status === 401 ||
    response.status === 403 ||
    bodyCodeStr === '401' ||
    bodyCodeStr === '403'
  ) {
    throw new Error('BBPS authentication failed. Verify VITE_BBPS_TOKEN in .env.local.')
  }

  if (isUpstreamFailure(payload, response.ok)) {
    throw new Error(
      payload?.message ||
        payload?.error ||
        payload?.data?.message ||
        'BBPS provider rejected the request.',
    )
  }

  return payload
}

function extractRawBillerList(payload) {
  const candidates = [
    payload,
    payload?.data,
    payload?.data?.data,
    payload?.data?.list,
    payload?.data?.billers,
    payload?.data?.operators,
    payload?.data?.creditcard,
    payload?.billers,
    payload?.operators,
    payload?.records,
    payload?.result,
    payload?.list,
  ]
  for (const candidate of candidates) {
    if (Array.isArray(candidate) && candidate.length > 0) {
      return candidate
    }
  }
  if (payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
    const entries = Object.entries(payload.data)
    if (entries.length > 0 && entries.every(([, val]) => typeof val === 'string')) {
      return entries.map(([opcode, name]) => ({ opcode, name }))
    }
  }
  return []
}

function normalizeBillerList(payload) {
  return extractRawBillerList(payload)
    .map((item, idx) => {
      if (typeof item === 'string') {
        return { id: item, opcode: item, name: item }
      }
      const name = String(
        item?.service_operator ||
          item?.serviceOperator ||
          item?.name ||
          item?.biller_name ||
          item?.billerName ||
          item?.operator_name ||
          item?.operatorName ||
          item?.bank_name ||
          item?.bankName ||
          item?.title ||
          item?.label ||
          '',
      ).trim()
      const opcode = String(
        item?.api_operator_code ||
          item?.apiOperatorCode ||
          item?.opcode ||
          item?.op_code ||
          item?.opCode ||
          item?.code ||
          item?.biller_code ||
          item?.billerCode ||
          item?.operator_code ||
          item?.id ||
          name ||
          idx,
      ).trim()
      return {
        id: String(item?.id || opcode || idx),
        opcode,
        category: item?.category || 'Credit Card',
        name: name || opcode,
      }
    })
    .filter((b) => b.name && b.opcode)
}

/**
 * BBPS Credit Card Service Layer (direct DigiPhonePay Inspay CC integration).
 */
export const bbpsService = {
  async getCreditCardBillers() {
    const payload = await callDigiPhonePay({
      path: '/service/bbps-billpay/creditcard',
      method: 'GET',
    })
    return normalizeBillerList(payload)
  },

  async fetchCreditCardBill({ billerId, opcode, billerName, cardLast4, mobile }) {
    const resolvedOpcode = String(opcode || billerId || '').trim()
    const cleanMobile = String(mobile || '').trim()
    const cleanCard = String(cardLast4 || '').trim()

    if (!resolvedOpcode) throw new Error('Credit card biller opcode is required.')
    if (!/^\d{10}$/.test(cleanMobile)) throw new Error('Enter a valid 10-digit mobile number.')
    if (!/^\d{4}$/.test(cleanCard)) throw new Error('Enter the card last 4 digits.')

    const payload = await callDigiPhonePay({
      path: '/service/bbps-billpay/fetch-bill',
      method: 'POST',
      formFields: {
        mobile: cleanMobile,
        param1: cleanCard,
        param2: resolvedOpcode,
        biller_id: 'CREDITCARD',
      },
    })

    const billData =
      payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? payload.data
        : payload

    const rawAmount =
      billData?.totalAmount ??
      billData?.billAmount ??
      billData?.bill_amount ??
      billData?.billamount ??
      billData?.amount ??
      billData?.dueAmount ??
      0
    const parsedAmount = Number(String(rawAmount).replace(/[^0-9.-]/g, ''))

    const fetchReference = String(
      billData?.fetch_id ??
        billData?.fetchId ??
        billData?.fetch_reference ??
        billData?.fetchReference ??
        billData?.reference_id ??
        billData?.referenceId ??
        payload?.fetch_id ??
        '',
    ).trim()

    return {
      billerId: billerId || resolvedOpcode,
      cardName:
        billerName ||
        billData?.billerName ||
        billData?.operator_name ||
        billData?.bank_name ||
        resolvedOpcode,
      opcode: resolvedOpcode,
      customerName:
        billData?.customerName ||
        billData?.customer_name ||
        billData?.customername ||
        billData?.cardHolderName ||
        billData?.card_holder_name ||
        billData?.holderName ||
        billData?.holder_name ||
        billData?.userName ||
        billData?.user_name ||
        billData?.name ||
        payload?.customerName ||
        payload?.customer_name ||
        'Cardholder',
      mobile: String(billData?.mobile || cleanMobile),
      last4: String(billData?.card || billData?.last4 || cleanCard),
      billDate: String(
        billData?.billDate || billData?.bill_date || billData?.billdate || payload?.billDate || '—',
      ),
      dueDate: String(
        billData?.dueDate ||
          billData?.billDueDate ||
          billData?.bill_due_date ||
          billData?.due_date ||
          billData?.duedate ||
          payload?.dueDate ||
          payload?.billDueDate ||
          '—',
      ),
      minimumDue:
        Number(billData?.minimum_due ?? billData?.minimumDue ?? billData?.min_due ?? 0) || 0,
      totalAmount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
      fetchReference,
      message: payload?.message || billData?.message || 'Bill fetched successfully',
    }
  },

  async payCreditCardBill({
    billerId,
    opcode,
    cardLast4,
    mobile,
    amount,
    pan,
    fetchReference,
  }) {
    const resolvedOpcode = String(opcode || billerId || '').trim()
    const cleanMobile = String(mobile || '').trim()
    const cleanCard = String(cardLast4 || '').trim()
    const cleanPan = String(pan || '').trim().toUpperCase()
    const cleanFetchId = String(fetchReference || '').trim()

    if (!resolvedOpcode) throw new Error('Credit card biller opcode is required.')
    if (!cleanFetchId) throw new Error('Fetch the credit card bill before making payment.')

    const requestId = `txn_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const formFields = {
      param1: cleanCard,
      amount,
      pan: cleanPan || '',
      fetch_id: cleanFetchId,
      param2: resolvedOpcode,
      mobile: cleanMobile,
      biller_id: 'CREDITCARD',
      requestId,
    }

    const payload = await callDigiPhonePay({
      path: '/service/bbps-billpay/bill-payment',
      method: 'POST',
      formFields,
    })

    const txData =
      payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
        ? payload.data
        : payload

    const rawCode = String(txData?.statuscode || payload?.statuscode || '')
      .trim()
      .toUpperCase()
    const resolvedStatus =
      txData?.status ||
      payload?.status ||
      (rawCode === 'PEN' || rawCode === 'PENDING'
        ? 'Pending'
        : rawCode === 'FAL' || rawCode === 'FAIL' || rawCode === 'ERR'
          ? 'Failed'
          : 'Success')

    return {
      status: resolvedStatus,
      txnId:
        txData?.txn_id ||
        txData?.txnId ||
        txData?.txnid ||
        txData?.transaction_id ||
        txData?.order_id ||
        '',
      utr: txData?.utr || txData?.op_id || txData?.rrn || txData?.refid || '',
      fetchReference: cleanFetchId,
      opcode: resolvedOpcode,
      last4: cleanCard,
      mobile: cleanMobile,
      amount: Number(amount),
      message: payload?.message || txData?.message || 'Credit card bill payment submitted',
    }
  },
}
