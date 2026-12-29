import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  ReceiptText,
  RotateCcw,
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
      <div className="bg-surface border border-borderDefault rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="w-full h-10 rounded-lg" />
          <Skeleton className="w-full h-10 rounded-lg" />
        </div>
        <Skeleton className="w-32 h-10 rounded-lg" />
      </div>
    </section>
  )
}

function RealBillSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live bill details"
      className="rounded-xl border border-borderDefault bg-surface shadow-xs overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-borderDefault flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className="w-40 h-4 rounded-md" />
        </div>
        <Skeleton className="w-24 h-6 rounded-md" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-borderDefault divide-y sm:divide-y-0 sm:divide-x divide-borderDefault">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="p-4 space-y-2">
            <Skeleton className="w-20 h-3 rounded-md" />
            <Skeleton className="w-24 h-4 rounded-md" />
          </div>
        ))}
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Skeleton className="w-36 h-3.5 rounded-md" />
            <Skeleton className="w-full h-10 rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="w-36 h-3.5 rounded-md" />
            <Skeleton className="w-full h-10 rounded-lg" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Skeleton className="w-20 h-9 rounded-lg" />
          <Skeleton className="w-36 h-9 rounded-lg" />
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

  if (isResolvingBiller) {
    return <BillerPageSkeleton />
  }

  if (billerLoadError || !biller) {
    return (
      <section className="max-w-3xl mx-auto bg-surface border border-borderDefault rounded-xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">Credit Card Biller Not Found</h2>
        <p className="text-xs text-inkMuted">
          {billerLoadError || 'The selected credit card biller could not be resolved.'}
        </p>
        <button
          type="button"
          onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
          className="px-4 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
        >
          Back to Billers
        </button>
      </section>
    )
  }

  return (
    <section
      className="max-w-3xl mx-auto space-y-4 overflow-x-hidden"
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-inkMuted">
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
            <span className="text-inkSecondary font-medium truncate">{selectedCardName}</span>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-brandTint border border-brand/20 text-brand flex items-center justify-center shrink-0">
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
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-xs font-semibold text-inkPrimary transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-inkSecondary" />
          <span>Back to Billers</span>
        </button>
      </div>

      {txnResult ? (
        /* Payment Receipt */
        <div className="rounded-xl border border-borderDefault bg-surface shadow-xs p-5 sm:p-6 space-y-4 animate-slide-in-left">
          <div
            className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
              txnResult.status === 'SUCCESS'
                ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30'
                : txnResult.status === 'PENDING'
                  ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30'
                  : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30'
            }`}
          >
            <div className="flex items-start gap-3">
              {txnResult.status === 'SUCCESS' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : txnResult.status === 'PENDING' ? (
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-inkPrimary">
                    Transaction {txnResult.status}
                  </h2>
                  <span className="text-base font-extrabold text-inkPrimary tabular-nums">
                    ₹{Number(txnResult.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <p className="text-xs text-inkSecondary mt-1">{txnResult.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-borderSubtle text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">Biller</span>
                <span className="font-semibold text-inkPrimary">{selectedCardName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">Card Ending</span>
                <span className="font-semibold text-inkPrimary tabular-nums">•••• {last4}</span>
              </div>
              {txnResult.transactionId && (
                <div className="flex justify-between gap-2">
                  <span className="text-inkMuted">Transaction ID</span>
                  <span className="font-mono font-semibold text-inkPrimary">
                    {txnResult.transactionId}
                  </span>
                </div>
              )}
              {txnResult.bbpsRefId && (
                <div className="flex justify-between gap-2">
                  <span className="text-inkMuted">BBPS Ref ID</span>
                  <span className="font-mono font-semibold text-inkPrimary">
                    {txnResult.bbpsRefId}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
            >
              New Bill Fetch
            </button>
            <button
              type="button"
              onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
              className="px-5 py-2 rounded-lg text-white text-xs font-semibold btn-brand cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card & Mobile Lookup Form (compacts into single row once bill is fetching/fetched) */}
          <form
            onSubmit={handleFetchBill}
            className={`bg-surface border border-borderDefault rounded-xl shadow-2xs transition-all ${
              isBillStage ? 'p-3.5 sm:px-5' : 'p-5 sm:p-6'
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
                    className="block text-[12px] font-semibold text-inkPrimary mb-1"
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
                    className={`w-full px-3.5 rounded-lg border text-[13px] font-medium tabular-nums placeholder:text-inkMuted transition-colors ${
                      isBillStage ? 'h-9' : 'h-10'
                    } ${
                      isLookupLocked
                        ? 'border-borderDefault bg-subtle/80 text-inkSecondary cursor-not-allowed select-none'
                        : 'border-borderDefault bg-surface text-inkPrimary focus:border-brand focus:outline-none'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="bbps-last4-input"
                    className="block text-[12px] font-semibold text-inkPrimary mb-1"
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
                    className={`w-full px-3.5 rounded-lg border text-[13px] font-medium tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-inkMuted transition-colors ${
                      isBillStage ? 'h-9' : 'h-10'
                    } ${
                      isLookupLocked
                        ? 'border-borderDefault bg-subtle/80 text-inkSecondary cursor-not-allowed select-none'
                        : 'border-borderDefault bg-surface text-inkPrimary focus:border-brand focus:outline-none'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={isLookupLocked}
                  className={`inline-flex items-center gap-1.5 px-4 rounded-lg text-white text-[12.5px] font-semibold shadow-2xs disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer btn-brand ${
                    isBillStage ? 'h-9' : 'h-10 px-5 text-[13px]'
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
                    className={`inline-flex items-center gap-1.5 px-3 rounded-lg border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-[12px] font-semibold text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer ${
                      isBillStage ? 'h-9' : 'h-10 px-3.5'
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
              className="rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/30 p-4 flex items-start gap-3 animate-slide-in-left"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1">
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
            /* Credit Card Payment Summary & Settlement Form */
            <form
              onSubmit={handlePayBill}
              className="rounded-xl border border-borderDefault bg-surface shadow-sm p-5 space-y-5 animate-slide-in-left"
            >
              {/* Biller Information */}
              <div className="rounded-xl bg-subtle/40 border border-borderSubtle p-4 space-y-3">
                <h3 className="text-[14px] font-bold text-inkPrimary">Biller Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-[12.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Biller Category:</span>
                    <span className="font-semibold text-inkPrimary text-right">
                      {fetchedBill.category || 'Credit Card'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Customer Name:</span>
                    <span className="font-semibold text-inkPrimary text-right">
                      {!fetchedBill.customerName || fetchedBill.customerName === 'Cardholder'
                        ? 'Cardholder'
                        : fetchedBill.customerName}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Biller Name:</span>
                    <span className="font-semibold text-inkPrimary text-right">
                      {fetchedBill.cardName}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Reference ID:</span>
                    <span className="font-semibold text-inkPrimary text-right break-all font-mono text-[11.5px]">
                      {fetchedBill.fetchReference || '—'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Biller ID / Operator:</span>
                    <span className="font-semibold text-inkPrimary text-right font-mono">
                      {fetchedBill.opcode}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-inkMuted shrink-0">Mobile Number:</span>
                    <span className="font-semibold text-inkPrimary text-right tabular-nums">
                      {fetchedBill.mobile}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div className="rounded-xl bg-subtle/40 border border-borderSubtle p-4 space-y-3">
                <h3 className="text-[14px] font-bold text-inkPrimary">Payment Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-inkMuted">Bill Amount:</span>
                    <span className="font-bold text-inkPrimary tabular-nums">
                      ₹{fetchedBill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-inkMuted">Bill Date:</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      {fetchedBill.billDate}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-inkMuted">Minimum Due:</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      ₹{Number(fetchedBill.minimumDue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-inkMuted">Due Date:</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      {fetchedBill.dueDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Registered Mobile & Last 4 Digits (read-only) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-inkPrimary mb-1.5">
                    Registered Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={fetchedBill.mobile}
                    readOnly
                    className="w-full h-10 px-3.5 rounded-lg border border-borderDefault bg-subtle/40 text-[13px] font-medium text-inkPrimary tabular-nums cursor-default"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-inkPrimary mb-1.5">
                    Last 4 Digits of Card <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fetchedBill.last4}
                    readOnly
                    className="w-full h-10 px-3.5 rounded-lg border border-borderDefault bg-subtle/40 text-[13px] font-medium text-inkPrimary tabular-nums tracking-widest cursor-default"
                  />
                </div>
              </div>

              {/* Enter Amount to Pay */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="bbps-pay-amount-input"
                    className="text-[12px] font-semibold text-inkPrimary"
                  >
                    Enter Amount to Pay <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const capped = Math.min(fetchedBill.totalAmount, MAX_CC_TXN_LIMIT)
                      setPayAmount(String(capped))
                      setFormError('')
                    }}
                    className="text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                  >
                    Fill Full Due
                  </button>
                </div>
                <input
                  id="bbps-pay-amount-input"
                  type="number"
                  min={MIN_CC_TXN_LIMIT}
                  max={MAX_CC_TXN_LIMIT}
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => {
                    setPayAmount(e.target.value)
                    setFormError('')
                  }}
                  placeholder="Enter amount"
                  className="w-full h-10 px-3.5 rounded-lg border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[14px] font-bold text-inkPrimary tabular-nums"
                />
                <span className="block text-[11px] text-inkMuted mt-1">
                  Minimum ₹{MIN_CC_TXN_LIMIT} and maximum less than ₹{MAX_CC_TXN_LIMIT.toLocaleString('en-IN')}.
                </span>
              </div>

              {/* Important Note */}
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/30 p-3.5 space-y-1">
                <p className="text-[12.5px] font-bold text-amber-800 dark:text-amber-300">
                  ⚠ Important Note
                </p>
                <p className="text-[12px] text-amber-900 dark:text-amber-200">
                  <strong>All Banks:</strong> Maximum payment limit ₹{MAX_CC_TXN_LIMIT.toLocaleString('en-IN')}.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
                  disabled={isPaying}
                  className="h-10 rounded-lg border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-[13px] font-semibold text-inkPrimary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canPay || isPaying}
                  className="h-10 inline-flex items-center justify-center gap-2 rounded-lg text-white text-[13px] font-semibold shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer btn-brand"
                >
                  {isPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Payment...</span>
                    </>
                  ) : (
                    <span>Pay</span>
                  )}
                </button>
              </div>
            </form>
          )}

          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
