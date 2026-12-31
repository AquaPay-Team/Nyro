export function normalizeStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase()
  if (s === 'success' || s === 'txn' || s === 'completed') return 'Success'
  if (s === 'pending' || s === 'txp' || s === 'initiated' || s === 'processing') return 'Pending'
  if (s === 'refunded' || s === 'refund' || s === 'reversed') return 'Refunded'
  return 'Failed'
}

export function splitCreatedAt(createdAt) {
  const raw = String(createdAt || '').trim()
  if (!raw) return { date: '—', time: '', timestamp: '—' }
  const parts = raw.split(/\s+/)
  return {
    date: parts[0] || raw,
    time: parts[1] || '',
    timestamp: raw,
  }
}

export function mapReportTypeToProduct(reportType) {
  const t = String(reportType || '').trim().toLowerCase()
  if (t === 'payout') return 'dmt'
  if (t === 'upipayout' || t === 'upi-payout') return 'upipayout'
  if (t === 'bbps') return 'bbps'
  if (t === 'cc') return 'credit-card'
  if (t === 'rupay') return 'rupayqr'
  return undefined
}

export function mapReportTypeToCategory(product) {
  const p = String(product || '').trim().toLowerCase()
  if (p.includes('upipayout') || p.includes('upi payout') || p.includes('upi-payout')) return 'upipayout'
  if (p === 'dmt' || p.includes('payout') || p.includes('smartdmt') || p.includes('nixafin')) return 'payout'
  if (p.includes('bbps')) return 'bbps'
  if (p.includes('credit')) return 'cc'
  if (p.includes('rupay') || p.includes('qr')) return 'rupay'
  if (
    p.includes('payu') ||
    p.includes('zwitch') ||
    p.includes('easebuzz') ||
    p.includes('pg') ||
    p.includes('add')
  ) {
    return 'add'
  }
  if (p.includes('comm')) return 'comm'
  return 'all'
}

export const PRODUCT_DISPLAY_NAMES = Object.freeze({
  payueducation: 'Add Money (NYRO 1)',
  'payu-education': 'Add Money (NYRO 1)',
  zwitch: 'Add Money (NYRO 2)',
  easebuzz: 'Add Money (NYRO 3)',
  payucruise: 'Add Money (NYRO 4)',
  'payu-cruise': 'Add Money (NYRO 4)',
  premiumpg4: 'Add Money (Premium 3)',
  cf_pg6: 'Add Money (Premium 3)',
  cfpg6: 'Add Money (Premium 3)',
  premiumpg7: 'Add Money (Premium 5)',
  nixapremium5premiumpg7: 'Add Money (Premium 5)',
  nixafin_v3: 'NIXAFIN_V3_PAYOUT',
  'nixafin-v3-payout': 'NIXAFIN_V3_PAYOUT',
})

export function formatProductLabel(rawProduct, providerName) {
  const key = String(rawProduct || '').trim().toLowerCase()
  const compactKey = key.replace(/[^a-z0-9]/g, '')
  if (PRODUCT_DISPLAY_NAMES[key]) return PRODUCT_DISPLAY_NAMES[key]
  if (PRODUCT_DISPLAY_NAMES[compactKey]) return PRODUCT_DISPLAY_NAMES[compactKey]

  const prov = String(providerName || '').trim()
  const isSlabRange = /^\d[\d,.\s]*[-–—]\s*\d[\d,.\s]*$/.test(prov)

  if (
    isSlabRange ||
    key.includes('dmt') ||
    key.includes('payout') ||
    key.includes('nixafin')
  ) {
    if (/account\s*verify/i.test(prov)) return prov
    if (!prov || isSlabRange) {
      if (key.includes('smartdmt')) return 'SMART_DMT_PAYOUT'
      if (key.includes('upi')) return 'UPI_PAYOUT'
      if (key.includes('nixafin')) return 'NIXAFIN_V3_PAYOUT'
      return rawProduct ? String(rawProduct).toUpperCase() : 'PAYOUT'
    }
    return prov
  }

  return prov || (rawProduct ? String(rawProduct).toUpperCase() : 'TRANSACTION')
}

/**
 * Normalizes a statement/all row into the shape expected by ReportTableRow,
 * TransactionsTable, TransactionDetailModal, and InvoiceModal.
 * Intentionally excludes sensitive nested user fields (e.g. password_old, tpin).
 */
export function normalizeStatementRow(row = {}) {
  const { date, time, timestamp } = splitCreatedAt(row.created_at)
  const product = String(row.product || row.provider?.type || 'transaction').trim()
  const status = normalizeStatus(row.status)
  const amountNum = Number(row.amount ?? 0)
  const amountStr = Number.isFinite(amountNum) ? amountNum.toFixed(2) : String(row.amount || '0.00')
  const chargeNum = Number(row.charge ?? 0)
  const openingNum = Number(row.opening_balance ?? 0)
  const closingNum = Number(row.closing_balance ?? 0)
  const safeUserName = row.user?.name || row.optional2 || row.optional1 || 'Merchant'
  const safePhone = row.mobile || row.user?.mobile || '—'
  const merchantPhone = row.user?.mobile || row.mobile || '—'
  const safeRole = row.user?.role?.name || 'Retailer'

  const hasBankDetails = Boolean(row.optional3 || row.optional4 || row.optional5)
  const isCreditCardRow = String(product || '').trim().toLowerCase().includes('credit')
  const txnDetails = isCreditCardRow
    ? {
        type: 'cc-biller',
        billerNo: row.optional2 || 'NA',
        mobile: row.optional1 || row.mobile || 'NA',
        provider: row.provider?.name || 'NA',
      }
    : hasBankDetails
      ? {
          type: 'bank',
          name: row.optional2 || safeUserName,
          bank: row.optional3 || '—',
          acNo: row.optional4 || '—',
          ifsc: row.optional5 || '—',
        }
      : {
          type: 'dmt',
          name: row.optional1 || safeUserName,
          desc: row.description || row.provider?.name || product.toUpperCase(),
        }

  const normalizedProduct = String(product || '').trim().toLowerCase()
  const isRupayQrRow = normalizedProduct.includes('rupay')
  const isNixafinPayoutRow = normalizedProduct.includes('nixafin')
  const isFundTransferRow =
    normalizedProduct.includes('fundtransfer') || normalizedProduct.includes('fundreturn')
  const isUpiPayoutRow =
    normalizedProduct.includes('upipayout') ||
    normalizedProduct.includes('upi payout') ||
    normalizedProduct.includes('upi-payout')
  const isPosRow =
    !isRupayQrRow &&
    !isNixafinPayoutRow &&
    !isFundTransferRow &&
    !isUpiPayoutRow &&
    (normalizedProduct.includes('pos') ||
      String(row.provider?.name || '').trim().toLowerCase().includes('pos') ||
      String(row.txnid || '').trim().toUpperCase().startsWith('POS'))

  const allTxnDetails = isRupayQrRow || isNixafinPayoutRow || isFundTransferRow
    ? (product || 'TRANSACTION').toUpperCase()
    : isUpiPayoutRow
      ? {
          type: 'upipayout',
          name: row.optional1 || row.optional2 || safeUserName,
          vpa: row.optional3 || '—',
        }
      : isPosRow
        ? {
            type: 'pos',
            name: row.optional4 || row.optional2 || safeUserName,
            mobile: merchantPhone,
            cardLast4: row.optional5 || '—',
          }
        : txnDetails

  const txnId = row.txnid || row.apitxnid || String(row.id || '')
  const productLabel = formatProductLabel(product, row.provider?.name)
  const transType = String(row.trans_type || 'debit').trim().toLowerCase()
  const isCredit = transType === 'credit'
  const isNone = transType === 'none'

  const totalDebitNum = (Number.isFinite(amountNum) ? amountNum : 0) + (Number.isFinite(chargeNum) ? chargeNum : 0)
  const totalDebitStr = totalDebitNum % 1 === 0 ? String(totalDebitNum) : totalDebitNum.toFixed(2)

  return {
    id: row.id ?? txnId,
    idNumber: String(row.id ?? ''),
    txnId,
    refId: row.apitxnid || txnId,
    utr: row.utr || '',
    date,
    time,
    timestamp,
    name: row.optional2 || row.optional1 || safeUserName,
    userName: safeUserName,
    phone: safePhone,
    mob: safePhone,
    merchantPhone,
    role: safeRole,
    walletType: row.wallet_type ? `${row.wallet_type} wallet` : 'main wallet',
    transType,
    type: productLabel,
    txnTypeCategory: productLabel,
    product: productLabel,
    rawProduct: product,
    reportCategory: mapReportTypeToCategory(product),
    apiName: row.api_name || '',
    operatorName: row.provider?.name || '',
    amount: amountStr,
    charge: Number.isFinite(chargeNum) ? chargeNum.toFixed(2) : '0.00',
    opening: Number.isFinite(openingNum) ? openingNum.toFixed(2) : '0.00',
    closing: Number.isFinite(closingNum) ? closingNum.toFixed(2) : '0.00',
    closingBal: Number.isFinite(closingNum)
      ? `₹${closingNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '₹0.00',
    credited: Number.isFinite(closingNum) ? closingNum.toFixed(2) : '0.00',
    isCredit,
    credit: isCredit ? `+ ${amountStr}` : '0',
    debit: !isCredit && !isNone ? `- ${totalDebitStr}` : '0',
    status,
    refNote: row.description || row.remark || '',
    description: row.description || '',
    remark: row.remark || row.description || '',
    txnDetails,
    allTxnDetails,
  }
}
