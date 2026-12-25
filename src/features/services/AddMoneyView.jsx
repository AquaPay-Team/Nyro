import { useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { walletService } from '../../services/wallet/walletService'
import { addMoneyService } from '../../services/wallet/addMoneyService'
import { transactionService } from '../../services/transactions/transactionService'
import { tokenStorage } from '../../core/http/apiClient'
import InvoiceModal from '../transactions/components/InvoiceModal'
import AddMoneyAmountModal from './AddMoneyAmountModal'

const LAST_ATTEMPT_KEY = 'nyro_last_add_money_attempt'

function normalizeReturnStatus(raw) {
  const s = String(raw || '').trim().toLowerCase()
  if (s === 'success' || s === 'completed' || s === 'txn' || s === 'paid') return 'Success'
  if (s === 'failed' || s === 'failure' || s === 'cancelled' || s === 'canceled' || s === 'rejected' || s === 'err' || s === 'txf') return 'Failed'
  return 'Pending'
}

function readLastAttempt() {
  try {
    const raw = sessionStorage.getItem(LAST_ATTEMPT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function clearLastAttempt() {
  try {
    sessionStorage.removeItem(LAST_ATTEMPT_KEY)
  } catch {
    // ignore storage errors
  }
}

function isSafeRedirectUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''), window.location.origin)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function submitPostRedirect(actionUrl, params = {}) {
  if (!isSafeRedirectUrl(actionUrl)) {
    throw new Error('Blocked unsafe payment gateway redirect URL.')
  }
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = actionUrl

  Object.entries(params).forEach(([key, value]) => {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = key
    input.value = String(value ?? '')
    form.appendChild(input)
  })

  document.body.appendChild(form)
  form.submit()
}

function SettlementPlanCard({ plan, categories = [], isSelected, onSelectPlan }) {
  const planRows = Array.isArray(plan.categories) ? plan.categories : categories
  const isLivePlan = plan.mode === 'live'

  return (
    <div
      className={`bg-surface rounded-2xl border p-5 flex flex-col justify-between transition-all ${
        isSelected
          ? 'border-[#243C88] ring-2 ring-[#243C88]/15 shadow-md'
          : 'border-borderDefault shadow-xs hover:shadow-md hover:border-[#243C88]/40'
      }`}
    >
      <div>
        <div className="pb-3.5 mb-3.5 border-b border-borderSubtle">
          <h3 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
            {plan.name}
          </h3>
        </div>

        <div className="mb-5">
          {isLivePlan ? (
            planRows.length > 0 ? (
              <div className="divide-y divide-borderSubtle/60">
                {planRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]"
                  >
                    <span className="text-inkSecondary font-medium truncate">
                      {row.label}
                    </span>
                    <span className="text-right font-semibold text-inkPrimary tabular-nums shrink-0">
                      {row.charge || row.tPlusOne}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-5 text-center text-[12.5px] text-inkMuted">
                Charges configured by backend.
              </div>
            )
          ) : (
            <>
              <div className="grid grid-cols-[1.4fr_1fr_0.9fr] gap-2 pb-2 text-[11px] font-medium text-inkMuted border-b border-borderSubtle/80">
                <span>Payment Category</span>
                <span className="text-right">T+1 Settlement</span>
                <span className="text-right">Instant Extra</span>
              </div>

              <div className="divide-y divide-borderSubtle/60">
                {planRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1.4fr_1fr_0.9fr] gap-2 py-2.5 text-[12.5px] items-center"
                  >
                    <span className="text-inkSecondary font-medium truncate">
                      {row.label}
                    </span>
                    <span className="text-right font-semibold text-inkPrimary tabular-nums">
                      {row.tPlusOne}
                    </span>
                    <span className="text-right font-semibold text-inkPrimary tabular-nums">
                      {row.instantExtra}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelectPlan(plan)}
        className={`w-full py-2.5 px-4 rounded-lg text-[13px] font-semibold text-white transition-colors shadow-xs cursor-pointer ${
          isSelected
            ? 'bg-[#0F1E3D] hover:bg-[#1A2E5A]'
            : 'btn-brand'
        }`}
      >
        {isSelected ? `Selected — ${plan.name}` : 'Select Plan'}
      </button>
    </div>
  )
}

/**
 * Dedicated Services -> Add Money view fetching dynamic settlement plans from backend.
 */
export default function AddMoneyView({ onBackToDashboard, onShowToast }) {
  const [selectedPlanId, setSelectedPlanId] = useState(null)
  const [plans, setPlans] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activePlan, setActivePlan] = useState(null)
  const [isInitiating, setIsInitiating] = useState(false)
  const [invoiceTx, setInvoiceTx] = useState(null)
  const initiatingLockRef = useRef(false)

  const loadPlans = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const useLive =
        tokenStorage.getUser()?.authProvider === 'digiphonepay' && addMoneyService.isConfigured()
      const data = useLive
        ? await addMoneyService.getLivePlans()
        : await walletService.getSettlementPlans()
      setPlans(Array.isArray(data?.plans) ? data.plans : [])
      setCategories(Array.isArray(data?.categories) ? data.categories : [])
    } catch (err) {
      setPlans([])
      setLoadError(err?.message || 'Unable to load settlement plans from backend.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPlans()

    let params
    try {
      params = new URLSearchParams(window.location.search)
    } catch {
      return
    }

    const queryTxnId = params.get('txnid') || params.get('txn_id') || params.get('order_id') || ''
    const queryStatus = params.get('status') || params.get('payment_status') || params.get('txstatus') || ''
    const queryUtr = params.get('utr') || params.get('ref') || params.get('bank_ref_num') || ''
    const savedAttempt = readLastAttempt()

    const resolvedTxnId = queryTxnId || savedAttempt?.txnId || ''
    if (!resolvedTxnId && !queryStatus) return

    let active = true
    const now = new Date()
    const fallbackDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`
    const fallbackTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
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
      status: normalizeReturnStatus(queryStatus),
    }

    const resolveInvoice = async () => {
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
        // fall through to saved attempt invoice
      }

      if (active) {
        setInvoiceTx(fallbackTx)
        clearLastAttempt()
      }
    }

    resolveInvoice()

    if (queryTxnId || queryStatus || queryUtr) {
      try {
        window.history.replaceState({}, document.title, window.location.pathname)
      } catch {
        // ignore history errors
      }
    }

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handlePageShow = () => {
      initiatingLockRef.current = false
      setIsInitiating(false)
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const handleSelectPlan = (plan) => {
    setSelectedPlanId(plan.id)
    setActivePlan(plan)
  }

  const handleProceedToGateway = async ({
    planCode,
    planName,
    portalId,
    amount,
    settlementType,
  }) => {
    if (initiatingLockRef.current || isInitiating) return
    initiatingLockRef.current = true
    setIsInitiating(true)

    try {
      const { redirectUrl, actionUrl, formData, txnId } = await addMoneyService.initiatePayment({
        planCode,
        portalId,
        amount,
        settlementType,
      })

      const storedUser = tokenStorage.getUser() || {}
      const now = new Date()
      try {
        sessionStorage.setItem(
          LAST_ATTEMPT_KEY,
          JSON.stringify({
            txnId: txnId || '',
            planName,
            planCode,
            amount,
            userName: storedUser?.name || 'Merchant',
            shopName: storedUser?.shopname || storedUser?.shopName || '—',
            phone: storedUser?.mobile || storedUser?.phone || '—',
            date: `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`,
            time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
          }),
        )
      } catch {
        // ignore storage errors
      }

      if (redirectUrl) {
        if (!isSafeRedirectUrl(redirectUrl)) {
          throw new Error('Blocked unsafe payment gateway redirect URL.')
        }
        window.location.href = redirectUrl
        return
      }

      if (actionUrl && formData) {
        submitPostRedirect(actionUrl, formData)
        return
      }

      onShowToast?.(`Payment link not received for ${planName}. Please try again.`)
    } catch (err) {
      clearLastAttempt()
      const message = err?.message || `Unable to initiate payment for ${planName}.`
      onShowToast?.(message)
      const storedUser = tokenStorage.getUser() || {}
      const now = new Date()
      setActivePlan(null)
      setInvoiceTx({
        txnId: `ERR-${Date.now()}`,
        date: `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getFullYear()).slice(-2)}`,
        time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        userName: storedUser?.name || 'Merchant',
        shopName: storedUser?.shopname || storedUser?.shopName || '—',
        phone: storedUser?.mobile || storedUser?.phone || '—',
        operatorName: `Add Money (${planName})`,
        product: `Add Money (${planName})`,
        amount: Number(amount ?? 0).toFixed(2),
        utr: '—',
        refNo: '—',
        status: 'Failed',
      })
    } finally {
      initiatingLockRef.current = false
      setIsInitiating(false)
    }
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-inkMuted">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <span>Services</span>
            <span>/</span>
            <span className="font-medium text-inkSecondary">Add Money</span>
          </nav>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-brandTint border border-brand/15 text-[#243C88] dark:text-blue-400 flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight leading-tight">
                Add Money
              </h1>
              <p className="text-[12.5px] text-inkMuted mt-0.5">
                Choose a settlement plan to add money
              </p>
            </div>
          </div>
        </div>

        {onBackToDashboard && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="self-start sm:self-auto px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary shadow-xs transition-colors cursor-pointer"
          >
            Back to Dashboard
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-surface border border-borderDefault rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-inkMuted">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>Loading settlement plans...</span>
        </div>
      ) : loadError ? (
        <div className="bg-surface border border-rose-200 dark:border-rose-500/30 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-600">{loadError}</p>
          <button
            type="button"
            onClick={loadPlans}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-borderDefault text-xs font-semibold text-inkPrimary hover:bg-subtle cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      ) : plans.length === 0 ? (
        <div className="bg-surface border border-borderDefault rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-inkPrimary">No Settlement Plans Configured</p>
          <p className="text-xs text-inkMuted">
            Add Money settlement plans and MDR schedules will appear once provisioned by Admin / Backend.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <SettlementPlanCard
              key={plan.id}
              plan={plan}
              categories={categories}
              isSelected={selectedPlanId === plan.id}
              onSelectPlan={handleSelectPlan}
            />
          ))}
        </div>
      )}

      <AddMoneyAmountModal
        isOpen={Boolean(activePlan)}
        plan={activePlan}
        isSubmitting={isInitiating}
        onClose={() => !isInitiating && setActivePlan(null)}
        onProceedToGateway={handleProceedToGateway}
      />

      {invoiceTx && (
        <InvoiceModal
          transaction={invoiceTx}
          onClose={() => {
            setInvoiceTx(null)
            clearLastAttempt()
          }}
        />
      )}
    </section>
  )
}