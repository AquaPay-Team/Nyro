import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, CreditCard, Loader2, RefreshCw, X } from 'lucide-react'
import { bbpsService } from '../../../services/services/bbpsService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const MAX_CC_TXN_LIMIT = 49999

/**
 * BBPS Credit Cards selector & 2-column Bill Fetch / PAN / Pay console.
 * Billers, bill fetch, and payment all communicate dynamically with /services/bbps/*.
 */
export default function BbpsCreditCardPanel({ onSubmitEntry, onShowToast }) {
  const [billers, setBillers] = useState([])
  const [isLoadingBillers, setIsLoadingBillers] = useState(true)
  const [billersError, setBillersError] = useState('')
  const [cardsExpanded, setCardsExpanded] = useState(true)
  const [billers, setBillers] = useState([])
  const [loadingBillers, setLoadingBillers] = useState(true)
  const [billersError, setBillersError] = useState('')
  const [selectedCard, setSelectedCard] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mobile, setMobile] = useState('')
  const [last4, setLast4] = useState('')
  const [isFetching, setIsFetching] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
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

  const loadBillers = async () => {
    setLoadingBillers(true)
    setBillersError('')
    try {
      const list = await bbpsService.getCreditCardBillers()
      const normalized = Array.isArray(list)
        ? list.map((b, idx) =>
            typeof b === 'string'
              ? { id: b, opcode: b, name: b }
              : {
                  id: b.id || b.opcode || b.billerId || String(idx),
                  opcode: b.opcode || b.code || b.billerCode || b.billerId || b.id || b.name || '',
                  name: b.name || b.billerName || b.operator_name || '',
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
      setLoadingBillers(false)
    }
  }

  useEffect(() => {
    loadBillers()
  }, [])

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsFetching(false)
    setIsPaying(false)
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

  const handleSelectBiller = (biller) => {
    if (!selectedCard || biller.id !== selectedCard.id) {
      setSelectedCard(biller)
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
      const res = await bbpsService.fetchCreditCardBill({
        billerId: selectedCard?.id,
        opcode: selectedCard?.opcode || selectedCard?.id,
        billerName: selectedCard?.name,
        cardLast4: last4.trim(),
        mobile: mobile.trim(),
      })
      const bill = res?.bill || res
      const totalAmount = Number(bill?.totalAmount ?? bill?.amount ?? 0)
      setFetchedBill({
        cardName: bill?.cardName || selectedCard?.name,
        opcode: bill?.opcode || selectedCard?.opcode || selectedCard?.id,
        customerName: bill?.customerName || 'Cardholder',
        mobile: bill?.mobile || mobile.trim(),
        last4: bill?.last4 || last4.trim(),
        billDate: bill?.billDate || '—',
        dueDate: bill?.dueDate || '—',
        fetchReference: bill?.fetchReference || bill?.fetch_id || bill?.referenceId || '',
        totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
      })
      if (Number.isFinite(totalAmount) && totalAmount > 0) {
        setPayAmount(String(totalAmount))
      }
      onShowToast?.(`Bill fetched for ${selectedCard?.name} (•••• ${last4.trim()})`)
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Unable to fetch credit card bill. Please verify details or retry later.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsFetching(false)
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
      await bbpsService.payCreditCardBill({
        billerId: selectedCard?.id,
        opcode: fetchedBill.opcode || selectedCard?.opcode || selectedCard?.id,
        billerName: fetchedBill.cardName,
        cardLast4: fetchedBill.last4,
        mobile: fetchedBill.mobile,
        amount: numericAmt.toFixed(2),
        pan: cleanPan,
        fetchReference: fetchedBill.fetchReference,
      })
      await onSubmitEntry?.({
        amount: numericAmt.toFixed(2),
        product: `BBPS · ${fetchedBill.cardName}`,
      })
      onShowToast?.(
        `Credit card bill payment of ₹${numericAmt.toFixed(2)} processed for ${fetchedBill.cardName}.`,
      )
      handleClear()
      setIsModalOpen(false)
    } catch (err) {
      const msg = sanitizeErrorMessage(err, 'Credit card bill payment failed. Please try again.')
      setFormError(msg)
      onShowToast?.(msg)
    } finally {
      setIsPaying(false)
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
      {/* Collapsible Credit Cards Directory */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setCardsExpanded((v) => !v)}
          aria-expanded={cardsExpanded}
          className="w-full px-6 py-4 flex items-center justify-between text-left border-b border-borderSubtle hover:bg-subtle transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-4 h-4 text-brand" />
            <span className="text-[15px] font-bold text-inkPrimary">Credit Cards</span>
          </div>
          {cardsExpanded ? (
            <ChevronUp className="w-4 h-4 text-inkSecondary" />
          ) : (
            <ChevronDown className="w-4 h-4 text-inkSecondary" />
          )}
        </button>

        {cardsExpanded && (
          loadingBillers ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-inkMuted">
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
              <span>Loading BBPS credit card billers...</span>
            </div>
          ) : billersError ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-rose-600">{billersError}</p>
              <button
                type="button"
                onClick={loadBillers}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : billers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-inkPrimary">No Credit Card Billers Loaded</p>
              <p className="text-xs text-inkMuted">
                BBPS credit card biller catalog will appear automatically once connected to backend.
              </p>
              <button
                type="button"
                onClick={loadBillers}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer mt-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>
          ) : (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {billers.map((biller) => {
                const active = selectedCard?.id === biller.id
                return (
                  <button
                    key={biller.id}
                    type="button"
                    onClick={() => handleSelectBiller(biller)}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-2 border-dashed border-brand bg-brandTint text-brand shadow-2xs'
                        : 'border border-dashed border-borderDefault bg-surface hover:border-brand text-inkPrimary'
                    }`}
                  >
                    <CreditCard
                      className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-inkMuted'}`}
                    />
                    <span className="leading-snug">{biller.name}</span>
                  </button>
                )
              })}
            </div>
          )
        )}
      </div>

      {/* Credit Card Payment Popup Modal */}
      {isModalOpen && selectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/55 backdrop-blur-[2px] p-4"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bbps-cc-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-borderDefault rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-surface px-6 py-4 border-b border-borderSubtle flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-8 rounded-lg bg-brandTint flex items-center justify-center text-brand shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="bbps-cc-modal-title"
                    className="text-[15px] font-bold text-inkPrimary truncate"
                  >
                    {selectedCard.name}
                  </h2>
                  <p className="text-[11.5px] text-inkMuted">
                    Enter card details to fetch bill statement and pay via BBPS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close credit card payment popup"
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Credit Card Payment */}
              <form
                onSubmit={handleFetchBill}
                className="lg:col-span-5 bg-surface border border-dashed border-borderDefault rounded-2xl p-5 shadow-xs space-y-4"
              >
                <h3 className="text-[15px] font-bold text-inkPrimary pb-3 border-b border-borderSubtle">
                  Credit Card Payment
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-inkMuted mb-1.5">Credit Card</label>
                  <input
                    type="text"
                    readOnly
                    value={selectedCard.name}
                    aria-label="Selected Credit Card"
                    className="w-full h-10 px-3.5 rounded-xl border border-inkPrimary bg-surface text-xs font-semibold text-inkPrimary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bbps-cc-mobile"
                    className="block text-xs font-semibold text-inkMuted mb-1.5"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="bbps-cc-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                      setFormError('')
                    }}
                    placeholder="10-digit mobile number"
                    className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bbps-cc-last4"
                    className="block text-xs font-semibold text-inkMuted mb-1.5"
                  >
                    Card Last 4 Digits
                  </label>
                  <input
                    id="bbps-cc-last4"
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    value={last4}
                    onChange={(e) => {
                      setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
                      setFormError('')
                    }}
                    placeholder="Last 4 digits"
                    className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-rose-600">{formError}</p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-10 rounded-xl border border-brand bg-surface hover:bg-subtle text-xs font-semibold text-brand cursor-pointer"
                  >
                    Clear
                  </button>

                  <button
                    type="submit"
                    disabled={isFetching}
                    className="h-10 rounded-xl text-xs font-semibold btn-brand cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {isFetching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Fetch Bill</span>
                  </button>
                </div>
              </form>

              {/* Right: Credit Card Details */}
              <form
                onSubmit={handlePayBill}
                className="lg:col-span-7 bg-surface border border-dashed border-borderDefault rounded-2xl p-5 shadow-xs space-y-4"
              >
                <h3 className="text-[15px] font-bold text-inkPrimary pb-3 border-b border-borderSubtle">
                  Credit Card Details
                </h3>

                <div className="divide-y divide-borderSubtle text-xs">
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Customer Name</span>
                    <span className="font-semibold text-inkPrimary">
                      {fetchedBill?.customerName || '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Mobile Number</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      {fetchedBill?.mobile || '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Card Last 4 Digit</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      {fetchedBill?.last4 || '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Bill Date</span>
                    <span className="font-semibold text-inkPrimary tabular-nums">
                      {fetchedBill?.billDate || '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Due Date</span>
                    <span className="font-semibold text-rose-600 tabular-nums">
                      {fetchedBill?.dueDate || '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-inkMuted">Total Amount</span>
                    <span className="font-bold text-inkPrimary tabular-nums">
                      {fetchedBill
                        ? `₹ ${fetchedBill.totalAmount.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div>
                    <label htmlFor="bbps-cc-pan" className="block text-xs font-semibold text-inkPrimary mb-1.5">
                      PAN Card <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="bbps-cc-pan"
                      type="text"
                      maxLength={10}
                      value={panNumber}
                      onChange={(e) => {
                        setPanNumber(e.target.value.toUpperCase())
                        setFormError('')
                      }}
                      placeholder="Enter PAN CARD NUMBER"
                      className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface text-xs font-mono uppercase text-inkPrimary"
                    />
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                    <input
                      type="number"
                      aria-label="Payment amount"
                      min="1"
                      step="0.01"
                      value={payAmount}
                      onChange={(e) => {
                        setPayAmount(e.target.value)
                        setFormError('')
                      }}
                      placeholder="Enter amount"
                      className="flex-1 min-w-[160px] h-10 px-3.5 rounded-xl border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
                    />
                    <button
                      type="submit"
                      disabled={!canPay}
                      className={`h-10 px-7 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                        canPay
                          ? 'btn-brand cursor-pointer'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-borderDefault cursor-not-allowed'
                      }`}
                    >
                      {isPaying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Pay</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-borderSubtle space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-inkMuted">Note:</span>
                    <span className="font-semibold text-rose-600">
                      [ Transaction Limit ] | All Banks: Max ₹49,999
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-inkMuted">Bill Fetched:</span>
                    <span
                      className={`font-semibold ${
                        fetchedBill ? 'text-emerald-600' : 'text-inkMuted'
                      }`}
                    >
                      {fetchedBill ? 'Successfully' : 'Pending'}
                    </span>
                  </div>
                </div>
              </form>
            </div>
          </div>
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