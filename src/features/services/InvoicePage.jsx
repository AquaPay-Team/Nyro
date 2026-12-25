import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { addMoneyService } from '../../services/wallet/addMoneyService'
import { transactionService } from '../../services/transactions/transactionService'
import { tokenStorage } from '../../core/http/apiClient'
import { PATHS } from '../../routes/paths'
import InvoiceModal from '../transactions/components/InvoiceModal'

export const LAST_ADD_MONEY_ATTEMPT_KEY = 'nyro_last_add_money_attempt'

function normalizeReturnStatus(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'success' || s === 'completed' || s === 'txn' || s === 'paid') return 'Success'
  if (
    s === 'failed' ||
    s === 'failure' ||
    s === 'cancelled' ||
    s === 'canceled' ||
    s === 'rejected' ||
    s === 'err' ||
    s === 'txf'
  ) {
    return 'Failed'
  }
  return 'Pending'
}

function readLastAttempt() {
  try {
    const raw = sessionStorage.getItem(LAST_ADD_MONEY_ATTEMPT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function clearLastAttempt() {
  try {
    sessionStorage.removeItem(LAST_ADD_MONEY_ATTEMPT_KEY)
  } catch {
    // ignore storage errors
  }
}

export default function InvoicePage() {
  const navigate = useNavigate()
  const [invoiceTx, setInvoiceTx] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(window.location.search)
    const queryTxnId = params.get('txnid') || params.get('txn_id') || params.get('order_id') || ''
    const queryStatus =
      params.get('status') || params.get('payment_status') || params.get('txstatus') || ''
    const queryUtr = params.get('utr') || params.get('ref') || params.get('bank_ref_num') || ''
    const savedAttempt = readLastAttempt()
    const resolvedTxnId = queryTxnId || savedAttempt?.txnId || ''

    const now = new Date()
    const fallbackDate = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1,
    ).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`
    const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`
    const storedUser = tokenStorage.getUser() || {}

    const fallbackTx = {
      txnId: resolvedTxnId || '—',
      date: savedAttempt?.date || fallbackDate,
      time: savedAttempt?.time || fallbackTime,
      userName: savedAttempt?.userName || storedUser?.name || 'Merchant',
      shopName: savedAttempt?.shopName || storedUser?.shopname || storedUser?.shopName || '—',
      phone: savedAttempt?.phone || storedUser?.mobile || storedUser?.phone || '—',
      operatorName: savedAttempt?.planName ? `Add Money (${savedAttempt.planName})` : 'Add Money',
      product: savedAttempt?.planName ? `Add Money (${savedAttempt.planName})` : 'Add Money',
      amount: Number(savedAttempt?.amount ?? 0).toFixed(2),
      utr: queryUtr || '—',
      refNo: queryUtr || resolvedTxnId || '—',
      status: normalizeReturnStatus(queryStatus || savedAttempt?.status),
    }

    const loadInvoice = async () => {
      try {
        if (resolvedTxnId && storedUser?.authProvider === 'digiphonepay') {
          if (import.meta.env.VITE_ADD_MONEY_STATUS_ENDPOINT) {
            const invoiceRow = await addMoneyService.verifyPaymentStatus(resolvedTxnId)
            if (active && invoiceRow) {
              setInvoiceTx(invoiceRow)
              clearLastAttempt()
              return
            }
          }

          const res = await transactionService.listReports({
            reportType: 'all',
            search: resolvedTxnId,
            limit: 10,
          })
          const match = (res?.items || []).find(
            (item) => String(item?.txnId || '').toLowerCase() === resolvedTxnId.toLowerCase(),
          )
          if (active && match) {
            setInvoiceTx(match)
            clearLastAttempt()
            return
          }
        }
      } catch {
        // fall through to saved attempt details
      }

      if (active) {
        setInvoiceTx(resolvedTxnId || savedAttempt || queryStatus ? fallbackTx : null)
        clearLastAttempt()
      }
    }

    loadInvoice().finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-inkMuted">
        <Loader2 className="w-7 h-7 animate-spin text-[#243C88]" />
        <p className="text-sm font-medium">Loading invoice...</p>
      </div>
    )
  }

  if (!invoiceTx) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
        <h2 className="text-lg font-bold text-inkPrimary">No Invoice Found</h2>
        <p className="text-sm text-inkMuted">
          No transaction reference was provided to generate an invoice.
        </p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_SERVICES_ADD_MONEY)}
          className="h-10 px-5 rounded-xl bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Add Money
        </button>
      </div>
    )
  }

  return (
    <InvoiceModal
      transaction={invoiceTx}
      onClose={() => {
        clearLastAttempt()
        navigate(PATHS.USER_DASHBOARD)
      }}
    />
  )
}
