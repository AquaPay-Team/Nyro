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

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const MIN_CC_TXN_LIMIT = 100
const MAX_CC_TXN_LIMIT = 49999

function formatInr(value) {
  const num = Number(value)
  const safe = Number.isFinite(num) && num >= 0 ? num : 0
  return `₹ ${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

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
      <div className="px-5 py-4 border-b border-borderDefault flex items-center justify-between gap-3 bg-subtle/30">
        <div className="space-y-1.5">
          <Skeleton className="w-44 h-4 rounded-md" />
          <Skeleton className="w-32 h-3 rounded-md" />
        </div>
        <Skeleton className="w-28 h-6 rounded-md" />
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-b-0"
              >
                <Skeleton className="w-28 h-3.5 rounded-md" />
                <Skeleton className="w-24 h-3.5 rounded-md" />
              </div>
            ))}
          </div>

          <div className="md:col-span-5 rounded-xl border border-borderDefault p-4 space-y-3 bg-subtle/20">
            <div className="flex items-center justify-between">
              <Skeleton className="w-24 h-3 rounded-md" />
              <Skeleton className="w-16 h-3.5 rounded-md" />
            </div>
            <div className="pt-3 border-t border-borderSubtle space-y-2">
              <Skeleton className="w-24 h-3 rounded-md" />
              <Skeleton className="w-36 h-6 rounded-md" />
            </div>
          </div>
        </div>

        <div className="border-t border-dashed border-borderDefault pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
      const minimumDue = Number(bill?.minimumDue ?? bill?.minimum_due ?? 0)
      const normalizedBill = {
        billerId: bill?.billerId || resolvedBillerId,
        cardName: bill?.cardName || selectedCardName,
        opcode: bill?.opcode || resolvedOpcode,
        customerName: bill?.customerName || 'Cardholder',
        mobile: bill?.mobile || cleanMobile,
        last4: bill?.last4 || cleanLast4,
        billDate: bill?.billDate || '—',
        dueDate: bill?.dueDate || '—',
        minimumDue: Number.isFinite(minimumDue) && minimumDue >= 0 ? minimumDue : 0,
        fetchReference: bill?.fetchReference || '',
        totalAmount: Number.isFinite(totalAmount) && totalAmount >= 0 ? totalAmount : 0,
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
    if (!PAN_REGEX.test(cleanPan)) {
      setFormError('Enter a valid 10-character PAN Card number (e.g. ABCDE1234F).')
      return
    }
    const numericAmt = Number(payAmount)
    if (!Number.isFinite(numericAmt) || numericAmt < MIN_CC_TXN_LIMIT) {
      setFormError(`Minimum payable amount is ₹${MIN_CC_TXN_LIMIT}.`)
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

  const panValid = PAN_REGEX.test(panNumber.trim().toUpperCase())
  const numericPayAmt = Number(payAmount)
  const canPay =
    Boolean(fetchedBill) &&
    panValid &&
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

  const resolvedCustomerName =
    !fetchedBill?.customerName || fetchedBill.customerName === 'Cardholder'
      ? 'Masked by Bank'
      : fetchedBill.customerName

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
                    {formatInr(txnResult.amount)}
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
          {/* Card & Mobile Lookup Form */}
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
            /* Authentic Bank Credit Card Statement Sheet */
            <form
              onSubmit={handlePayBill}
              className="rounded-xl border border-borderDefault bg-surface shadow-sm overflow-hidden animate-slide-in-left"
            >
              {/* Bank Statement Header */}
              <div className="px-5 sm:px-6 py-4 border-b border-borderDefault bg-subtle/35 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[13.5px] font-bold text-inkPrimary leading-tight">
                      Live Bill Details Verified
                    </span>
                    <span className="block text-[11.5px] text-inkMuted truncate mt-0.5">
                      {fetchedBill.cardName || selectedCardName}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[11.5px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    Card •••• •••• •••• {fetchedBill.last4}
                  </span>
                </div>
              </div>

              {/* Realistic Two-Column Statement Body (No small boxes) */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                  {/* Left: Statement Account & Billing Dates Ledger */}
                  <div className="md:col-span-7 divide-y divide-borderSubtle text-[13px]">
                    <div className="py-2.5 first:pt-0 flex items-center justify-between gap-4">
                      <span className="text-inkMuted">Customer Name</span>
                      <span
                        className="font-semibold text-inkPrimary text-right truncate"
                        title={
                          resolvedCustomerName === 'Masked by Bank'
                            ? 'Cardholder name is masked by the issuing bank on BBPS'
                            : resolvedCustomerName
                        }
                      >
                        {resolvedCustomerName}
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-inkMuted">Card Number</span>
                      <span className="font-mono font-semibold text-inkPrimary tabular-nums">
                        XXXX XXXX XXXX {fetchedBill.last4}
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-inkMuted">Bill Date</span>
                      <span className="font-semibold text-inkPrimary tabular-nums">
                        {fetchedBill.billDate}
                      </span>
                    </div>

                    <div className="py-2.5 last:pb-0 flex items-center justify-between gap-4">
                      <span className="text-inkMuted">Due Date</span>
                      <span className="font-semibold text-inkPrimary tabular-nums">
                        {fetchedBill.dueDate}
                      </span>
                    </div>
                  </div>

                  {/* Right: Bank Statement Amount Summary */}
                  <div className="md:col-span-5 rounded-xl border border-borderDefault bg-subtle/30 p-4 flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between gap-3 text-[12.5px] pb-3 border-b border-borderSubtle">
                      <span className="text-inkMuted font-medium">Minimum Due</span>
                      <span className="font-bold text-inkPrimary tabular-nums">
                        {formatInr(fetchedBill.minimumDue)}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11.5px] font-semibold uppercase tracking-wide text-inkMuted">
                        Total Bill Due
                      </span>
                      <span className="block text-2xl font-extrabold text-inkPrimary mt-1 tabular-nums tracking-tight">
                        {formatInr(fetchedBill.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforated Statement Divider into Settlement Inputs */}
                <div className="border-t border-dashed border-borderDefault pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bbps-pan-input"
                      className="block text-[12px] font-semibold text-inkPrimary mb-1.5"
                    >
                      Cardholder PAN Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="bbps-pan-input"
                      type="text"
                      maxLength={10}
                      value={panNumber}
                      onChange={(e) => {
                        setPanNumber(e.target.value.toUpperCase())
                        setFormError('')
                      }}
                      placeholder="ABCDE1234F"
                      className="w-full h-10 px-3.5 rounded-lg border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[13px] font-semibold uppercase tracking-wider text-inkPrimary placeholder:normal-case placeholder:tracking-normal placeholder:text-inkMuted placeholder:opacity-55"
                    />
                    <span className="block text-[11px] text-inkMuted mt-1">
                      {panNumber
                        ? panValid
                          ? 'Valid PAN format'
                          : 'Format: 5 letters + 4 digits + 1 letter'
                        : 'Enter 10-character PAN to enable payment'}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="bbps-pay-amount-input"
                        className="text-[12px] font-semibold text-inkPrimary"
                      >
                        Payable Amount (₹) <span className="text-rose-500">*</span>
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
                    <span className="block text-[11px] font-medium text-rose-600 dark:text-rose-400 mt-1">
                      {payAmount !== '' && (!Number.isFinite(numericPayAmt) || numericPayAmt < MIN_CC_TXN_LIMIT)
                        ? `Minimum payable amount is ₹${MIN_CC_TXN_LIMIT}`
                        : `Per-transaction cap: ₹${MAX_CC_TXN_LIMIT.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-borderSubtle">
                  <button
                    type="button"
                    onClick={() => navigate(PATHS.USER_SERVICES_BBPS)}
                    disabled={isPaying}
                    className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-xs font-semibold text-inkSecondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canPay || isPaying}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-white text-[13px] font-semibold shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer btn-brand"
                  >
                    {isPaying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      <span>
                        Pay ₹{Number(payAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    )}
                  </button>
                </div>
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
