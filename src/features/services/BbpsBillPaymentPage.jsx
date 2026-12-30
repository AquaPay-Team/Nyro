import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { bbpsService } from '../../services/services/bbpsService'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { Skeleton } from '../../components/common/SkeletonLoaders'
import { PATHS } from '../../routes/paths'

const MIN_CC_TXN_LIMIT = 100
const MAX_CC_TXN_LIMIT = 49999

function BillerPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading credit card biller"
      className="max-w-3xl mx-auto space-y-4"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="w-48 h-3.5 rounded-md" />
          <Skeleton className="w-64 h-6 rounded-lg" />
        </div>
        <Skeleton className="w-32 h-9 rounded-xl" />
      </div>
      <div className="bg-surface border border-borderDefault rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="w-full h-10 rounded-xl" />
          <Skeleton className="w-full h-10 rounded-xl" />
        </div>
        <Skeleton className="w-32 h-10 rounded-xl" />
      </div>
    </section>
  )
}

function RealBillSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live bill details"
      className="rounded-2xl border border-borderDefault bg-surface shadow-xs overflow-hidden"
    >
      <div className="px-6 py-4 bg-subtle/50 border-b border-borderSubtle flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-8 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="w-36 h-4 rounded-md" />
            <Skeleton className="w-24 h-3 rounded-md" />
          </div>
        </div>
        <Skeleton className="w-24 h-6 rounded-full" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-borderSubtle divide-y sm:divide-y-0 sm:divide-x divide-borderSubtle">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="p-4 space-y-2">
            <Skeleton className="w-16 h-3 rounded-md" />
            <Skeleton className="w-24 h-5 rounded-md" />
          </div>
        ))}
      </div>

      <div className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="w-full h-10 rounded-xl" />
          <Skeleton className="w-full h-10 rounded-xl" />
        </div>
        <Skeleton className="w-full h-12 rounded-xl" />
        <div className="flex items-center justify-end gap-3 pt-1">
          <Skeleton className="w-24 h-10 rounded-xl" />
          <Skeleton className="w-36 h-10 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

/**
 * Dedicated Routed BBPS Credit Card Bill Fetch & Payment Page (/user/services/bbps/:billerId).
 */
export default function BbpsBillPaymentPage({ onSubmitEntry, onShowToast }) {
  const { billerId: routeBillerId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const decodedBillerId = decodeURIComponent(String(routeBillerId || ''))
  const initialStateBiller = location.state?.biller || null

  const [biller, setBiller] = useState(initialStateBiller)
  const [isResolvingBiller, setIsResolvingBiller] = useState(!initialStateBiller)
  const [billerLoadError, setBillerLoadError] = useState('')

  const [mobile, setMobile] = useState('')
  const [last4, setLast4] = useState('')
  const [isFetching, setIsFetching] = useState(false)
  const [fetchedBill, setFetchedBill] = useState(null)
  const [fetchError, setFetchError] = useState('')
  const [panNumber, setPanNumber] = useState('')
  const [payAmount, setPayAmount] = useState('')
  const [isAmountFocused, setIsAmountFocused] = useState(false)
  const [formError, setFormError] = useState('')
  const [isPaying, setIsPaying] = useState(false)
  const [txnResult, setTxnResult] = useState(null)

  const fetchLockRef = useRef(false)
  const payLockRef = useRef(false)

  useEffect(() => {
    const stateBiller = location.state?.biller || null
    if (stateBiller) {
      setBiller(stateBiller)
      setIsResolvingBiller(false)
      setBillerLoadError('')
      return
    }

    let active = true
    setIsResolvingBiller(true)
    setBillerLoadError('')
    bbpsService
      .getCreditCardBillers()
      .then((list) => {
        if (!active) return
        const match = (Array.isArray(list) ? list : []).find(
          (item) =>
            String(item.opcode || '') === decodedBillerId ||
            String(item.id || '') === decodedBillerId ||
            String(item.name || '') === decodedBillerId,
        )
        if (match) {
          setBiller(match)
        } else {
          setBiller(null)
          setBillerLoadError('Requested credit card biller could not be found.')
        }
      })
      .catch((err) => {
        if (!active) return
        setBiller(null)
        setBillerLoadError(
          sanitizeErrorMessage(err, 'Unable to load BBPS credit card biller details.'),
        )
      })
      .finally(() => {
        if (active) setIsResolvingBiller(false)
      })

    return () => {
      active = false
    }
  }, [decodedBillerId, location.state])

  const selectedCardName = biller?.name || biller?.billerName || decodedBillerId
  const isLookupLocked = Boolean(fetchedBill) || isFetching || isPaying
  const isBillStage = isFetching || Boolean(fetchedBill)

  const handleClear = () => {
    if (isFetching || isPaying) return
    setMobile('')
    setLast4('')
    setFetchedBill(null)
    setFetchError('')
    setPanNumber('')
    setPayAmount('')
    setIsAmountFocused(false)
    setFormError('')
    setTxnResult(null)
    fetchLockRef.current = false
    payLockRef.current = false
  }

  const handleFetchBill = async (e) => {
    e.preventDefault()
    if (fetchLockRef.current || isFetching || fetchedBill) return

    const cleanMobile = mobile.trim()
    const cleanLast4 = last4.trim()

    if (!/^\d{10}$/.test(cleanMobile)) {
      setFormError('Enter a valid 10-digit mobile number.')
      return
    }
    if (!/^\d{4}$/.test(cleanLast4)) {
      setFormError('Enter the card last 4 digits.')
      return
    }

    const resolvedBillerId = biller?.id || biller?.billerId || decodedBillerId
    const resolvedOpcode = biller?.opcode || biller?.id || decodedBillerId

    fetchLockRef.current = true
    setFormError('')
    setFetchError('')
    setFetchedBill(null)
    setTxnResult(null)
    setIsFetching(true)

    try {
      const bill = await bbpsService.fetchCreditCardBill({
        billerId: resolvedBillerId,
        opcode: resolvedOpcode,
        billerName: selectedCardName,
        cardLast4: cleanLast4,
        mobile: cleanMobile,
      })

      const totalAmount = Number(bill?.totalAmount ?? 0)
      const normalizedBill = {
        billerId: bill?.billerId || resolvedBillerId,
        cardName: bill?.cardName || selectedCardName,
        opcode: bill?.opcode || resolvedOpcode,
        category: bill?.category || biller?.category || 'Credit Card',
        customerName: bill?.customerName || 'Cardholder',
        mobile: bill?.mobile || cleanMobile,
        last4: bill?.last4 || cleanLast4,
        billDate: bill?.billDate || '—',
        dueDate: bill?.dueDate || '—',
        minimumDue: Number(bill?.minimumDue ?? 0) || 0,
        fetchReference: bill?.fetchReference || '',
        totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
      }
      setFetchedBill(normalizedBill)
      if (normalizedBill.totalAmount > 0) {
        setPayAmount(String(normalizedBill.totalAmount))
      }
      onShowToast?.(`Bill fetched for ${selectedCardName} (•••• ${cleanLast4})`)
    } catch (err) {
      setFetchedBill(null)
      const msg = sanitizeErrorMessage(
        err,
        'Unable to fetch credit card bill. Please verify details or retry later.',
      )
      setFetchError(msg)
      onShowToast?.(msg)
    } finally {
      setIsFetching(false)
      fetchLockRef.current = false
    }
  }

  const handlePayBill = async (e) => {
    e.preventDefault()
    if (payLockRef.current || isPaying || !fetchedBill) return

    const cleanPan = panNumber.trim().toUpperCase()
    const numericAmt = Number(payAmount)
    if (!Number.isFinite(numericAmt) || numericAmt < MIN_CC_TXN_LIMIT) {
      setFormError(`Minimum payment amount is ₹${MIN_CC_TXN_LIMIT}.`)
      return
    }
    if (numericAmt > MAX_CC_TXN_LIMIT) {
      setFormError(
        `Maximum allowed transaction limit is ₹${MAX_CC_TXN_LIMIT.toLocaleString('en-IN')}.`,
      )
      return
    }

    payLockRef.current = true
    setFormError('')
    setIsPaying(true)

    try {
      const paymentRes = await bbpsService.payCreditCardBill({
        billerId: fetchedBill.billerId,
        opcode: fetchedBill.opcode,
        billerName: fetchedBill.cardName || selectedCardName,
        cardLast4: fetchedBill.last4,
        mobile: fetchedBill.mobile,
        amount: numericAmt.toFixed(2),
        pan: cleanPan,
        fetchReference: fetchedBill.fetchReference,
      })

      const normalizedStatus = String(paymentRes?.status || 'SUCCESS').toUpperCase()
      const successMessage =
        paymentRes?.message ||
        `Credit card bill payment of ₹${numericAmt.toFixed(2)} processed for ${fetchedBill.cardName}.`

      setTxnResult({
        status: normalizedStatus,
        transactionId: paymentRes?.txnId || paymentRes?.transactionId || null,
        bbpsRefId: paymentRes?.utr || paymentRes?.bbpsRefId || fetchedBill.fetchReference || null,
        message: successMessage,
        amount: numericAmt,
      })

      if (normalizedStatus !== 'FAILED') {
        await onSubmitEntry?.({
          amount: numericAmt.toFixed(2),
          product: `BBPS · ${fetchedBill.cardName || selectedCardName}`,
        })
      }

      onShowToast?.(successMessage)
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Credit card bill payment failed. Please try again.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsPaying(false)
      payLockRef.current = false
    }
  }

  const numericPayAmt = Number(payAmount)
  const canPay =
    Boolean(fetchedBill) &&
    Number.isFinite(numericPayAmt) &&
    numericPayAmt >= MIN_CC_TXN_LIMIT &&
    numericPayAmt <= MAX_CC_TXN_LIMIT &&
    !isPaying

  const maxLimitLabel = MAX_CC_TXN_LIMIT.toLocaleString('en-IN')

  if (isResolvingBiller) {
    return <BillerPageSkeleton />
  }

  if (billerLoadError || !biller) {
    return (
      <section className="max-w-3xl mx-auto bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">Credit Card Biller Not Found</h2>
        <p className="text-xs text-inkMuted">
          {billerLoadError || 'The selected credit card biller could not be resolved.'}
        </p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
          className="px-4 py-2 rounded-xl text-white text-xs font-semibold btn-brand cursor-pointer"
        >
          Back to Billers
        </button>
      </section>
    )
  }

  return (
    <section className="max-w-3xl mx-auto space-y-4 pb-10 overflow-x-hidden">
      {/* Page Header */}
      <div className="nyro-slide-left flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11.5px] font-medium text-inkMuted"
          >
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_DASHBOARD)}
              className="hover:text-inkPrimary transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
              className="hover:text-inkPrimary transition-colors cursor-pointer"
            >
              BBPS
            </button>
            <span>/</span>
            <span className="text-inkPrimary font-semibold truncate">{selectedCardName}</span>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-[#0F1E3D] text-white flex items-center justify-center shrink-0 shadow-xs">
              <CreditCard className="w-4.5 h-4.5" />
            </div>
            <h1 className="text-[19px] sm:text-[21px] font-bold text-inkPrimary tracking-tight truncate">
              {selectedCardName}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
          disabled={isFetching || isPaying}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-[12.5px] font-semibold text-inkPrimary transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-inkSecondary" />
          <span>Back to Billers</span>
        </button>
      </div>

      {txnResult ? (
        /* Payment Receipt */
        <div className="nyro-modal-in rounded-2xl border border-borderDefault bg-surface shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-6 py-5 bg-subtle/60 border-b border-borderSubtle">
            <div className="flex items-center gap-3 min-w-0">
              {txnResult.status === 'SUCCESS' ? (
                <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-600 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              ) : txnResult.status === 'PENDING' ? (
                <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-500/15 text-amber-600 shrink-0">
                  <Clock className="w-5 h-5" />
                </span>
              ) : (
                <span className="nyro-pop-in inline-flex items-center justify-center w-11 h-11 rounded-full bg-rose-500/15 text-rose-600 shrink-0">
                  <XCircle className="w-5 h-5" />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold text-inkPrimary">
                  Transaction {txnResult.status}
                </h2>
                <p className="text-[12.5px] text-inkMuted mt-0.5 truncate">{txnResult.message}</p>
              </div>
            </div>
            <span className="text-[18px] font-bold text-[#0F1E3D] dark:text-white tabular-nums shrink-0">
              ₹{Number(txnResult.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="divide-y divide-borderSubtle text-[13px]">
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">Biller</span>
              <span className="font-semibold text-inkPrimary text-right">{selectedCardName}</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-6 py-3.5">
              <span className="text-inkMuted">Card Ending</span>
              <span className="font-semibold text-inkPrimary tabular-nums">•••• {last4}</span>
            </div>
            {txnResult.transactionId && (
              <div className="flex items-center justify-between gap-4 px-6 py-3.5">
                <span className="text-inkMuted">Transaction ID</span>
                <span className="font-mono text-[12px] font-semibold text-inkPrimary">
                  {txnResult.transactionId}
                </span>
              </div>
            )}
            {txnResult.bbpsRefId && (
              <div className="flex items-center justify-between gap-4 px-6 py-3.5">
                <span className="text-inkMuted">BBPS Ref ID</span>
                <span className="font-mono text-[12px] font-semibold text-inkPrimary">
                  {txnResult.bbpsRefId}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-subtle/40 border-t border-borderSubtle">
            <button
              type="button"
              onClick={handleClear}
              className="h-10 px-4 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-all active:scale-[0.98] cursor-pointer"
            >
              New Bill Fetch
            </button>
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
              className="nyro-btn-shine btn-brand h-10 px-6 rounded-xl text-white text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card & Mobile Lookup Form */}
          <form
            onSubmit={handleFetchBill}
            className={`nyro-animate-in nyro-delay-1 bg-surface border border-borderDefault rounded-2xl shadow-xs transition-all ${
              isBillStage ? 'p-4 sm:px-5' : 'p-5 sm:p-6'
            }`}
          >
            <div
              className={
                isBillStage
                  ? 'grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] items-end gap-3'
                  : 'space-y-4'
              }
            >
              <div className={isBillStage ? 'contents' : 'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
                <div>
                  <label
                    htmlFor="bbps-mobile-input"
                    className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
                  >
                    Registered Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="bbps-mobile-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    readOnly={isLookupLocked}
                    disabled={isLookupLocked}
                    onChange={(e) => {
                      if (isLookupLocked) return
                      setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      setFormError('')
                      setFetchError('')
                    }}
                    placeholder="10-digit mobile number"
                    className={`w-full px-3.5 rounded-xl border text-[13.5px] font-medium tabular-nums placeholder:text-inkMuted transition-all ${
                      isBillStage ? 'h-9.5' : 'h-11'
                    } ${
                      isLookupLocked
                        ? 'border-borderDefault bg-subtle/70 text-inkSecondary cursor-not-allowed select-none'
                        : 'border-borderDefault bg-surface text-inkPrimary focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 focus:outline-none'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="bbps-last4-input"
                    className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
                  >
                    Card Last 4 Digits <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="bbps-last4-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={last4}
                    readOnly={isLookupLocked}
                    disabled={isLookupLocked}
                    onChange={(e) => {
                      if (isLookupLocked) return
                      setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                      setFormError('')
                      setFetchError('')
                    }}
                    placeholder="e.g. 4821"
                    className={`w-full px-3.5 rounded-xl border text-[13.5px] font-medium tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-inkMuted transition-all ${
                      isBillStage ? 'h-9.5' : 'h-11'
                    } ${
                      isLookupLocked
                        ? 'border-borderDefault bg-subtle/70 text-inkSecondary cursor-not-allowed select-none'
                        : 'border-borderDefault bg-surface text-inkPrimary focus:border-[#2E489E] focus:ring-2 focus:ring-[#2E489E]/15 focus:outline-none'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={isLookupLocked}
                  className={`nyro-btn-shine btn-brand inline-flex items-center justify-center gap-1.5 rounded-xl text-white text-[13px] font-semibold shadow-xs disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer transition-all active:scale-[0.98] ${
                    isBillStage ? 'h-9.5 px-4' : 'h-11 px-5'
                  }`}
                >
                  {isFetching ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Fetching...</span>
                    </>
                  ) : (
                    <>
                      <ReceiptText className="w-3.5 h-3.5" />
                      <span>Fetch Bill</span>
                    </>
                  )}
                </button>

                {(mobile || last4 || fetchedBill || fetchError) && (
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={isFetching || isPaying}
                    className={`inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-[12.5px] font-semibold text-inkSecondary hover:text-inkPrimary transition-all active:scale-[0.98] cursor-pointer ${
                      isBillStage ? 'h-9.5' : 'h-11'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>
          </form>

          {isFetching && <RealBillSkeleton />}

          {!isFetching && fetchError && (
            <div
              role="alert"
              className="nyro-pop-in rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/30 p-4 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-[13px] font-bold text-rose-800 dark:text-rose-300">
                  Bill Fetch Failed
                </p>
                <p className="text-xs text-rose-700 dark:text-rose-400 leading-relaxed">
                  {fetchError}
                </p>
              </div>
            </div>
          )}

          {!isFetching && fetchedBill && (
            /* Polished Modern Credit Card Bill Summary & Payment Card */
            <form
              onSubmit={handlePayBill}
              className="animate-slide-in-left rounded-2xl border border-borderDefault bg-surface shadow-sm overflow-hidden"
            >
              {/* Top Bill Summary Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-subtle/60 border-b border-borderSubtle">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0F1E3D] text-white shrink-0 shadow-xs">
                    <ReceiptText className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-bold text-inkPrimary leading-snug truncate">
                      {!fetchedBill.customerName || fetchedBill.customerName === 'Cardholder'
                        ? fetchedBill.cardName
                        : fetchedBill.customerName}
                    </h2>
                    <p className="text-[12px] text-inkMuted tabular-nums truncate">
                      Card ending •••• {fetchedBill.last4} · {fetchedBill.mobile}
                    </p>
                  </div>
                </div>

                <span className="nyro-pop-in inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                  Bill Fetched
                </span>
              </div>

              {/* 4-Column Key Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-borderSubtle divide-y sm:divide-y-0 sm:divide-x divide-borderSubtle">
                <div className="px-5 py-4">
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-inkMuted">
                    Bill Amount
                  </span>
                  <span className="block text-[18px] font-bold text-[#0F1E3D] dark:text-white tabular-nums mt-1">
                    ₹{fetchedBill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="px-5 py-4">
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-inkMuted">
                    Minimum Due
                  </span>
                  <span className="block text-[15px] font-semibold text-inkPrimary tabular-nums mt-1.5">
                    ₹
                    {Number(fetchedBill.minimumDue || 0).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="px-5 py-4">
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-inkMuted">
                    Bill Date
                  </span>
                  <span className="block text-[13.5px] font-semibold text-inkPrimary tabular-nums mt-1.5">
                    {fetchedBill.billDate}
                  </span>
                </div>
                <div className="px-5 py-4">
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-inkMuted">
                    Due Date
                  </span>
                  <span className="block text-[13.5px] font-semibold text-inkPrimary tabular-nums mt-1.5">
                    {fetchedBill.dueDate}
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-2.5">
                  <h3 className="text-[13.5px] font-bold text-inkPrimary">Biller Information</h3>
                  <div className="rounded-xl border border-borderSubtle bg-subtle/35 p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-[12.5px]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-inkMuted shrink-0">Category</span>
                      <span className="font-semibold text-inkPrimary text-right">
                        {fetchedBill.category || 'Credit Card'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-inkMuted shrink-0">Biller Name</span>
                      <span className="font-semibold text-inkPrimary text-right truncate">
                        {fetchedBill.cardName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-inkMuted shrink-0">Operator Code</span>
                      <span className="font-mono text-[12px] font-semibold text-inkPrimary text-right">
                        {fetchedBill.opcode}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-inkMuted shrink-0">Reference ID</span>
                      <span className="font-mono text-[11.5px] font-semibold text-inkPrimary text-right break-all">
                        {fetchedBill.fetchReference || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Amount Input */}
                <div>
                  <h3 className="text-[13.5px] font-bold text-inkPrimary mb-2.5">Payment Details</h3>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="bbps-pay-amount-input"
                      className="text-[12px] font-semibold text-inkPrimary"
                    >
                      Amount to Pay <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const capped = Math.min(fetchedBill.totalAmount, MAX_CC_TXN_LIMIT)
                        setPayAmount(String(capped))
                        setFormError('')
                      }}
                      className="text-[11.5px] font-semibold text-[#2E489E] hover:underline cursor-pointer"
                    >
                      Fill Full Due
                    </button>
                  </div>
                  <div className="flex items-stretch h-12 rounded-xl border border-borderDefault bg-surface overflow-hidden focus-within:border-[#2E489E] focus-within:ring-2 focus-within:ring-[#2E489E]/15 transition-all">
                    <span className="inline-flex items-center justify-center w-12 bg-subtle/80 border-r border-borderDefault text-[15px] font-bold text-[#0F1E3D] dark:text-white shrink-0">
                      ₹
                    </span>
                    <input
                      id="bbps-pay-amount-input"
                      type="number"
                      min={MIN_CC_TXN_LIMIT}
                      max={MAX_CC_TXN_LIMIT}
                      step="0.01"
                      value={payAmount}
                      onFocus={() => setIsAmountFocused(true)}
                      onBlur={() => setIsAmountFocused(false)}
                      onChange={(e) => {
                        setPayAmount(e.target.value)
                        setFormError('')
                      }}
                      placeholder="Enter amount"
                      className="flex-1 px-3.5 bg-transparent text-[16px] font-bold text-[#0F1E3D] dark:text-white placeholder:text-inkMuted placeholder:font-normal focus:outline-none tabular-nums"
                    />
                  </div>

                  {/* Limit Line — Soft light highlight & smooth expand when Amount field is focused */}
                  <div
                    className={`mt-2.5 flex items-center gap-2 rounded-xl border transition-all duration-200 origin-left ${
                      isAmountFocused
                        ? 'px-3.5 py-2 border-amber-200/90 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/25 text-amber-800 dark:text-amber-200 scale-[1.02]'
                        : 'px-0 py-0 border-transparent bg-transparent text-inkMuted'
                    }`}
                  >
                    {isAmountFocused && (
                      <AlertTriangle className="w-4 h-4 text-amber-500/80 dark:text-amber-400/80 shrink-0" />
                    )}
                    <p
                      className={`transition-all duration-200 ${
                        isAmountFocused ? 'text-[13px] font-semibold' : 'text-[11.5px] font-medium'
                      }`}
                    >
                      All Banks: Min ₹{MIN_CC_TXN_LIMIT} — Max{' '}
                      <span className={isAmountFocused ? 'font-bold' : ''}>
                        ₹{maxLimitLabel}
                      </span>{' '}
                      only
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-6 py-4 bg-subtle/40 border-t border-borderSubtle space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
                    disabled={isPaying}
                    className="h-11 px-5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canPay || isPaying}
                    className="nyro-btn-shine btn-brand flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold shadow-sm shadow-[#2E489E]/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isPaying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      <span className="tabular-nums">
                        Pay
                      </span>
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-inkMuted">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Instant BBPS credit card bill settlement.</span>
                </div>
              </div>
            </form>
          )}

          {formError && (
            <p
              role="alert"
              className="nyro-pop-in text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {formError}
            </p>
          )}
        </div>
      )}
    </section>
  )
}