import { useCallback, useEffect, useRef, useState } from 'react'
import { bbpsService } from '../../../services/services/bbpsService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'
import BbpsBillerDirectory from './BbpsBillerDirectory'
import BbpsPaymentDialog from './BbpsPaymentDialog'

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const MAX_CC_TXN_LIMIT = 49999

/**
 * Production BBPS Credit Card Console.
 * Uses DigiPhonePay-backed /services/bbps/credit-card/* APIs with biller search,
 * duplicate-submission locks, PAN validation, and live receipt summary.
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

  const fetchLockRef = useRef(false)
  const payLockRef = useRef(false)

  const selectedCardName =
    typeof selectedBiller === 'string'
      ? selectedBiller
      : selectedBiller?.name || selectedBiller?.billerName || null

  const loadBillers = useCallback(async () => {
    setIsLoadingBillers(true)
    setBillersError('')
    try {
      const list = await bbpsService.getCreditCardBillers()
      const normalized = Array.isArray(list)
        ? list.map((b, idx) =>
            typeof b === 'string'
              ? { id: b, opcode: b, name: b }
              : {
                  id: b.id || b.opcode || b.billerId || String(idx),
                  opcode:
                    b.opcode ||
                    b.api_operator_code ||
                    b.code ||
                    b.billerCode ||
                    b.billerId ||
                    b.id ||
                    b.name ||
                    '',
                  name: b.name || b.billerName || b.service_operator || b.operator_name || '',
                },
          )
        : []
      setBillers(normalized.filter((b) => b.name))
    } catch (err) {
      setBillers([])
      setBillersError(
        sanitizeErrorMessage(err, 'Unable to load BBPS credit card billers from backend.'),
      )
    } finally {
      setIsLoadingBillers(false)
    }
  }, [])

  useEffect(() => {
    loadBillers()
  }, [loadBillers])

  const handleCloseModal = () => {
    if (isFetching || isPaying) return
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
    const nextId =
      typeof billerItem === 'string'
        ? billerItem
        : billerItem?.id || billerItem?.opcode || billerItem?.billerName || billerItem?.name
    const currentId =
      typeof selectedBiller === 'string'
        ? selectedBiller
        : selectedBiller?.id || selectedBiller?.opcode || selectedBiller?.billerName || selectedBiller?.name

    if (nextId !== currentId) {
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

    const billerId =
      typeof selectedBiller === 'object'
        ? selectedBiller?.id || selectedBiller?.billerId
        : undefined
    const opcode =
      typeof selectedBiller === 'object'
        ? selectedBiller?.opcode || selectedBiller?.id
        : selectedBiller

    fetchLockRef.current = true
    setFormError('')
    setFetchError('')
    setFetchedBill(null)
    setTxnResult(null)
    setIsFetching(true)

    try {
      const res = await bbpsService.fetchCreditCardBill({
        billerId,
        opcode,
        billerName: selectedCardName,
        cardLast4: cleanLast4,
        mobile: cleanMobile,
      })
      const bill = res?.bill || res
      const totalAmount = Number(bill?.totalAmount ?? bill?.amount ?? 0)
      const normalizedBill = {
        billerId: bill?.billerId || billerId || null,
        cardName: bill?.cardName || selectedCardName,
        opcode: bill?.opcode || opcode,
        customerName: bill?.customerName || bill?.customer_name || 'Cardholder',
        mobile: bill?.mobile || cleanMobile,
        last4: bill?.last4 || bill?.card || cleanLast4,
        billDate: bill?.billDate || bill?.bill_date || '—',
        dueDate: bill?.dueDate || bill?.billDueDate || bill?.bill_due_date || bill?.due_date || '—',
        fetchReference:
          bill?.fetchReference || bill?.fetch_id || bill?.billRefId || bill?.referenceId || '',
        totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
      }
      setFetchedBill(normalizedBill)
      if (Number.isFinite(normalizedBill.totalAmount) && normalizedBill.totalAmount > 0) {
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
        billerId: fetchedBill.billerId || selectedBiller?.id,
        opcode: fetchedBill.opcode || selectedBiller?.opcode || selectedBiller?.id,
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
    numericPayAmt > 0 &&
    numericPayAmt <= MAX_CC_TXN_LIMIT &&
    !isPaying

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
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-sm hover:bg-slate-50 cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      ) : billers.length === 0 ? (
        <div className="rounded-xl border border-borderDefault bg-surface p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-inkPrimary">No Credit Card Billers Loaded</p>
          <p className="text-xs text-inkMuted">
            BBPS credit card biller catalog will appear automatically once connected to backend.
          </p>
          <button
            type="button"
            onClick={loadBillers}
            className="mt-1 rounded-lg border border-borderDefault bg-surface px-3.5 py-1.5 text-xs font-semibold text-inkPrimary hover:bg-subtle cursor-pointer"
          >
            Refresh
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
