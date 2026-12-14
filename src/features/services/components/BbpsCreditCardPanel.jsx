import { useCallback, useEffect, useRef, useState } from 'react'
import { bbpsService } from '../bbps/bbpsService'
import BbpsBillerDirectory from './BbpsBillerDirectory'
import BbpsPaymentDialog from './BbpsPaymentDialog'

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const MAX_CC_TXN_LIMIT = 49999

/**
 * Production BBPS Credit Card Console.
 * 100% Real API driven — zero hardcoded/mock biller lists or simulated responses.
 */
export default function BbpsCreditCardPanel({ onSubmitEntry, onShowToast }) {
  const [billers, setBillers] = useState([])
  const [isLoadingBillers, setIsLoadingBillers] = useState(true)
  const [billersError, setBillersError] = useState('')
  const [cardsExpanded, setCardsExpanded] = useState(true)

  const [selectedBiller, setSelectedBiller] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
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

  // Synchronous locks to prevent duplicate API hits under rapid clicks
  const fetchLockRef = useRef(false)
  const payLockRef = useRef(false)

  const selectedCardName =
    typeof selectedBiller === 'string'
      ? selectedBiller
      : selectedBiller?.billerName || selectedBiller?.name || null

  const loadBillers = useCallback(async () => {
    setIsLoadingBillers(true)
    setBillersError('')
    try {
      const items = await bbpsService.listCreditCardBillers()
      if (Array.isArray(items) && items.length > 0) {
        setBillers(items)
      } else {
        setBillers([])
        setBillersError('No credit card billers returned from BBPS server.')
      }
    } catch (err) {
      setBillers([])
      setBillersError(
        err?.message || 'Unable to load BBPS credit card billers from backend.',
      )
    } finally {
      setIsLoadingBillers(false)
    }
  }, [])

  useEffect(() => {
    loadBillers()
  }, [loadBillers])

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsFetching(false)
    setIsPaying(false)
    fetchLockRef.current = false
    payLockRef.current = false
    setFormError('')
  }

  useEffect(() => {
    if (!isModalOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isFetching && !isPaying) {
        handleCloseModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen, isFetching, isPaying])

  const handleSelectBiller = (billerItem) => {
    const nextName =
      typeof billerItem === 'string'
        ? billerItem
        : billerItem?.billerName || billerItem?.name

    if (nextName !== selectedCardName) {
      setSelectedBiller(billerItem)
      setMobile('')
      setLast4('')
      setFetchedBill(null)
      setFetchError('')
      setPanNumber('')
      setPayAmount('')
      setTxnResult(null)
      fetchLockRef.current = false
      payLockRef.current = false
    }
    setFormError('')
    setIsModalOpen(true)
  }

  const handleClear = () => {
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
    if (fetchLockRef.current || isFetching) return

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

    fetchLockRef.current = true
    setFormError('')
    setFetchError('')
    setFetchedBill(null)
    setTxnResult(null)
    setIsFetching(true)

    try {
      const bill = await bbpsService.fetchCreditCardBill({
        billerId:
          typeof selectedBiller === 'object'
            ? selectedBiller?.id || selectedBiller?.billerId
            : undefined,
        billerName: selectedCardName,
        mobile: cleanMobile,
        last4: cleanLast4,
      })
      setFetchedBill(bill)
      setPayAmount(String(bill.totalAmount))
      onShowToast?.(`Bill fetched for ${selectedCardName} (•••• ${cleanLast4})`)
    } catch (err) {
      setFetchedBill(null)
      setFetchError(
        err?.message || 'Unable to fetch credit card bill from BBPS backend.',
      )
    } finally {
      setIsFetching(false)
      fetchLockRef.current = false
    }
  }

  const handlePayBill = async (e) => {
    e.preventDefault()
    if (payLockRef.current || isPaying) return

    if (!fetchedBill) {
      setFormError('Fetch the credit card bill before paying.')
      return
    }
    const cleanPan = panNumber.trim().toUpperCase()
    if (!PAN_REGEX.test(cleanPan)) {
      setFormError('Enter a valid 10-character PAN Card number (e.g. ABCDE1234F).')
      return
    }
    const numericAmt = Number(payAmount)
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setFormError('Enter a valid payment amount.')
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
        billerName: fetchedBill.cardName || selectedCardName,
        mobile: fetchedBill.mobile,
        last4: fetchedBill.last4,
        pan: cleanPan,
        amount: numericAmt,
        billRefId: fetchedBill.billRefId,
      })

      setTxnResult({
        ...paymentRes,
        amount: numericAmt,
      })

      if (paymentRes.status !== 'FAILED') {
        await onSubmitEntry?.({
          amount: numericAmt.toFixed(2),
          product: `BBPS · ${fetchedBill.cardName || selectedCardName}`,
          meta: {
            biller: fetchedBill.cardName || selectedCardName,
            mobile: fetchedBill.mobile,
            last4: fetchedBill.last4,
            pan: cleanPan,
            billRefId: fetchedBill.billRefId || undefined,
            transactionId: paymentRes.transactionId || undefined,
          },
        })
      }

      onShowToast?.(paymentRes.message)
    } catch (err) {
      setFormError(err?.message || 'BBPS payment failed. Please try again.')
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
    numericPayAmt > 0 &&
    numericPayAmt <= MAX_CC_TXN_LIMIT

  return (
    <div className="space-y-5">
      {isLoadingBillers ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-36 w-full animate-pulse rounded-xl border border-slate-200 bg-slate-100/80"
            />
          ))}
        </div>
      ) : billersError ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-red-900">
              BBPS Biller Directory Unavailable
            </p>
            <p className="mt-0.5 text-xs text-red-700">{billersError}</p>
          </div>
          <button
            type="button"
            onClick={loadBillers}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-sm hover:bg-slate-50"
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <BbpsBillerDirectory
          billers={billers}
          selectedCard={selectedCardName}
          expanded={cardsExpanded}
          onToggleExpand={() => setCardsExpanded((v) => !v)}
          onSelectBiller={handleSelectBiller}
        />
      )}

      {isModalOpen && selectedCardName && (
        <BbpsPaymentDialog
          selectedCard={selectedCardName}
          mobile={mobile}
          last4={last4}
          isFetching={isFetching}
          fetchedBill={fetchedBill}
          fetchError={fetchError}
          panNumber={panNumber}
          payAmount={payAmount}
          formError={formError}
          panValid={panValid}
          canPay={canPay}
          isPaying={isPaying}
          txnResult={txnResult}
          maxLimit={MAX_CC_TXN_LIMIT}
          onMobileChange={(val) => {
            setMobile(val.replace(/\D/g, '').slice(0, 10))
            setFormError('')
            setFetchError('')
          }}
          onLast4Change={(val) => {
            setLast4(val.replace(/\D/g, '').slice(0, 4))
            setFormError('')
            setFetchError('')
          }}
          onPanChange={(val) => {
            setPanNumber(val.toUpperCase())
            setFormError('')
          }}
          onPayAmountChange={(val) => {
            setPayAmount(val)
            setFormError('')
          }}
          onFillDueAmount={() => {
            if (!fetchedBill) return
            const capped = Math.min(fetchedBill.totalAmount, MAX_CC_TXN_LIMIT)
            setPayAmount(String(capped))
            setFormError('')
          }}
          onClear={handleClear}
          onFetchBill={handleFetchBill}
          onPayBill={handlePayBill}
          onClose={handleCloseModal}
        />
      )}
    </div>
  )
}