/**
 * Shared client-side store for Manual Admin-Verified Rupay UPI Load Requests
 * and approved Main Wallet credits.
 * Persists across portal switches (User <-> Admin) via localStorage while keeping
 * graceful fallbacks for SSR/test environments.
 */

export const ADMIN_UPI_CONFIG = Object.freeze({
  payeeName: 'Karan Gehlot',
  upiId: 'karangehlot5686-1@okicici',
})

const REQUESTS_STORAGE_KEY = 'nyro_rupay_upi_requests_v1'
const CREDITS_STORAGE_KEY = 'nyro_main_wallet_credits_v1'

export const INITIAL_RUPAY_PENDING = [
  {
    id: '89280',
    date: '02/12/26',
    time: '16:04',
    isoDate: '2026-02-12',
    userId: '1440',
    userName: 'NAKARANI VIRALBHAI (1440)',
    userMobile: '9624405060',
    userRole: 'Retailer',
    payeeName: 'Karan Gehlot',
    payeeUpi: ADMIN_UPI_CONFIG.upiId,
    payeeMobile: '9624405060',
    product: 'RupayUpi',
    txnId: 'RUPAYUPISLUVX9LZXA',
    utr: '670262472930',
    amount: 70914,
    charge: 460.94,
    slipFileName: '',
    slipDataUrl: '',
    status: 'Pending',
  },
]

function getStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
  } catch {
    return null
  }
}

export function emitWalletUpdated() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nyro:wallet-updated'))
    }
  } catch {
    // ignore
  }
}

export function getRupayLoadRequests() {
  const storage = getStorage()
  if (storage) {
    try {
      const raw = storage.getItem(REQUESTS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      }
    } catch {
      // Fall through to defaults
    }
  }
  return INITIAL_RUPAY_PENDING.map((item) => ({ ...item }))
}

function saveRupayLoadRequests(list) {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // If large image exceeds quota, strip older slip previews or retry without slipDataUrl
    try {
      const compact = list.map((item, idx) =>
        idx === 0 ? item : { ...item, slipDataUrl: '' },
      )
      storage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(compact))
    } catch {
      // ignore storage failure
    }
  }
}

export function createRupayLoadRequest({
  amount,
  utr,
  slipFileName = '',
  slipDataUrl = '',
  user = null,
}) {
  const numericAmount = Number(amount || 0)
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const date = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${String(now.getFullYear()).slice(-2)}`
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const isoDate = now.toISOString().slice(0, 10)
  const userId = String(user?.id || '').trim()
  const rawName = String(user?.name || 'Merchant User').trim()
  const userName = userId ? `${rawName} (${userId})` : rawName
  const userMobile = String(user?.phone || user?.mobile || '—').trim()
  const userRole = String(user?.role || 'User').trim()

  const newRow = {
    id: String(Math.floor(10000 + Math.random() * 90000)),
    date,
    time,
    isoDate,
    userId,
    userName,
    userMobile,
    userRole,
    payeeName: ADMIN_UPI_CONFIG.payeeName,
    payeeUpi: ADMIN_UPI_CONFIG.upiId,
    payeeMobile: userMobile,
    product: 'RupayUpi',
    txnId: `RUPAYUPI${Date.now().toString(36).toUpperCase()}`,
    utr: String(utr || '').trim().toUpperCase(),
    amount: numericAmount,
    charge: 0,
    slipFileName: String(slipFileName || '').trim(),
    slipDataUrl: typeof slipDataUrl === 'string' && slipDataUrl.startsWith('data:') ? slipDataUrl : '',
    status: 'Pending',
  }

  const current = getRupayLoadRequests()
  const updated = [newRow, ...current]
  saveRupayLoadRequests(updated)
  emitWalletUpdated()
  return newRow
}

function getCreditsMap() {
  const storage = getStorage()
  if (!storage) return { total: 0, byUserId: {} }
  try {
    const raw = storage.getItem(CREDITS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return {
          total: Number(parsed.total || 0),
          byUserId: parsed.byUserId && typeof parsed.byUserId === 'object' ? parsed.byUserId : {},
        }
      }
    }
  } catch {
    // ignore
  }
  return { total: 0, byUserId: {} }
}

function saveCreditsMap(creditsMap) {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(CREDITS_STORAGE_KEY, JSON.stringify(creditsMap))
  } catch {
    // ignore
  }
}

export function decideRupayLoadRequest(requestId, decision) {
  const list = getRupayLoadRequests()
  const target = list.find((item) => item.id === requestId)
  if (!target) return { list, creditedAmount: 0 }

  let creditedAmount = 0
  if (decision === 'Approved' && target.status !== 'Approved') {
    creditedAmount = Number(target.amount || 0)
    if (Number.isFinite(creditedAmount) && creditedAmount > 0) {
      const credits = getCreditsMap()
      credits.total = Number(credits.total || 0) + creditedAmount
      if (target.userId) {
        const uid = String(target.userId)
        credits.byUserId[uid] = Number(credits.byUserId[uid] || 0) + creditedAmount
      } else {
        credits.byUserId.__anonymous__ =
          Number(credits.byUserId.__anonymous__ || 0) + creditedAmount
      }
      saveCreditsMap(credits)
    }
  }

  const updated = list.map((item) =>
    item.id === requestId ? { ...item, status: decision } : item,
  )
  saveRupayLoadRequests(updated)
  emitWalletUpdated()
  return { list: updated, creditedAmount, updatedRow: { ...target, status: decision } }
}

export function getApprovedMainWalletCredit(user = null) {
  const credits = getCreditsMap()
  const uid = user?.id ? String(user.id).trim() : ''
  if (uid && Number.isFinite(Number(credits.byUserId[uid]))) {
    return Number(credits.byUserId[uid])
  }
  return Number(credits.total || 0)
}

export function parseInrValue(valueStr) {
  const num = Number(String(valueStr || '0').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(num) ? num : 0
}

export function formatInrCurrency(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function resetRupayLoadStore() {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(REQUESTS_STORAGE_KEY)
    storage.removeItem(CREDITS_STORAGE_KEY)
  } catch {
    // ignore
  }
}

const MAX_SLIP_BYTES = 5 * 1024 * 1024

/**
 * Validates and converts an uploaded payment slip screenshot to a Data URL
 * so it can be previewed in the form and verified by Admin in AdminFundConsolePage.
 */
export function readPaymentSlipFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve({ slipFileName: '', slipDataUrl: '' })
      return
    }
    if (file.size > MAX_SLIP_BYTES) {
      reject(new Error('Payment slip file must be 5 MB or smaller.'))
      return
    }
    const isPdf = String(file.type || '').toLowerCase() === 'application/pdf' || /\.pdf$/i.test(file.name || '')
    if (isPdf || typeof FileReader === 'undefined') {
      resolve({ slipFileName: file.name, slipDataUrl: '' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      resolve({
        slipFileName: file.name,
        slipDataUrl: typeof reader.result === 'string' ? reader.result : '',
      })
    }
    reader.onerror = () => {
      resolve({ slipFileName: file.name, slipDataUrl: '' })
    }
    reader.readAsDataURL(file)
  })
}
