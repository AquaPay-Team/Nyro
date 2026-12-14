/**
 * Static Admin UPI Configuration fallback when GET /wallet/rupay-qr is not yet configured,
 * plus pure client-side file reader & INR formatting helpers.
 * All dynamic Rupay load requests and wallet credits live on the backend API.
 */
export const ADMIN_UPI_CONFIG = Object.freeze({
  payeeName: 'Karan Gehlot',
  upiId: 'karangehlot5686-1@okicici',
})

const MAX_SLIP_SIZE_BYTES = 5 * 1024 * 1024

export function parseInrValue(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0
  const num = parseFloat(String(val || '0').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(num) ? num : 0
}

export function formatInrCurrency(num) {
  const safe = Number.isFinite(Number(num)) ? Number(num) : 0
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function readPaymentSlipFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'))
      return
    }
    const mime = String(file.type || '').toLowerCase()
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']
    if (mime && !allowed.includes(mime)) {
      reject(new Error('Upload a PNG, JPG, WEBP, or PDF screenshot of your payment slip.'))
      return
    }
    if (file.size > MAX_SLIP_SIZE_BYTES) {
      reject(new Error('Payment slip file must be 5 MB or smaller.'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      resolve({
        slipFileName: file.name || 'payment-slip.png',
        slipDataUrl: typeof reader.result === 'string' ? reader.result : '',
      })
    }
    reader.onerror = () => reject(new Error('Unable to read the selected payment slip file.'))
    reader.readAsDataURL(file)
  })
}
