import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, CreditCard, Loader2, X } from 'lucide-react'

const CREDIT_CARD_BILLERS = [
  'AU Bank Credit Card',
  'Axis Bank Credit Card',
  'Bandhan Bank Credit Card',
  'Bank of India Credit Card',
  'BoB Credit Card',
  'Canara Credit Card',
  'CSB One Credit Card',
  'CUB Credit Card',
  'DBS Bank Credit Card',
  'DCB Bank Credit Card',
  'Dhanlaxmi Bank Limited Credit Card',
  'Edge CSB Bank RuPay Credit Card',
  'ESAF Bank Credit Card',
  'Federal Bank Credit Card',
  'HSBC Credit Card',
  'ICICI Credit card',
]

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const MAX_CC_TXN_LIMIT = 49999

/**
 * BBPS Credit Cards selector & 2-column Bill Fetch / PAN / Pay console
 * styled in Nyro's design tokens.
 */
export default function BbpsCreditCardPanel({ onSubmitEntry, onShowToast }) {
  const [cardsExpanded, setCardsExpanded] = useState(true)
  const [selectedCard, setSelectedCard] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mobile, setMobile] = useState('')
  const [last4, setLast4] = useState('')
  const [isFetching, setIsFetching] = useState(false)
  const [fetchedBill, setFetchedBill] = useState(null)
  const [panNumber, setPanNumber] = useState('')
  const [payAmount, setPayAmount] = useState('')
  const [formError, setFormError] = useState('')

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setIsFetching(false)
    setFormError('')
  }

  useEffect(() => {
    if (!isModalOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseModal()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen])

  const handleSelectBiller = (cardName) => {
    if (cardName !== selectedCard) {
      setSelectedCard(cardName)
      setMobile('')
      setLast4('')
      setFetchedBill(null)
      setPanNumber('')
      setPayAmount('')
    }
    setFormError('')
    setIsModalOpen(true)
  }

  const handleClear = () => {
    setMobile('')
    setLast4('')
    setFetchedBill(null)
    setPanNumber('')
    setPayAmount('')
    setFormError('')
  }

  const handleFetchBill = (e) => {
    e.preventDefault()
    if (!/^\d{10}$/.test(mobile.trim())) {
      setFormError('Enter a valid 10-digit mobile number.')
      return
    }
    if (!/^\d{4}$/.test(last4.trim())) {
      setFormError('Enter the card last 4 digits.')
      return
    }

    setFormError('')
    setIsFetching(true)
    setTimeout(() => {
      const sampleAmount = 1311.32
      setFetchedBill({
        cardName: selectedCard,
        customerName: 'Cardholder',
        mobile: mobile.trim(),
        last4: last4.trim(),
        billDate: '2026-11-18',
        dueDate: '2026-12-08',
        totalAmount: sampleAmount,
      })
      setPayAmount(String(sampleAmount))
      setIsFetching(false)
      onShowToast?.(`Bill fetched for ${selectedCard} (•••• ${last4.trim()})`)
    }, 150)
  }

  const handlePayBill = async (e) => {
    e.preventDefault()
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
      setFormError(`Maximum allowed transaction limit is ₹${MAX_CC_TXN_LIMIT.toLocaleString('en-IN')}.`)
      return
    }

    setFormError('')
    await onSubmitEntry?.({
      amount: numericAmt.toFixed(2),
      product: `BBPS · ${fetchedBill.cardName}`,
    })
    onShowToast?.(
      `Credit card bill payment of ₹${numericAmt.toFixed(2)} processed for ${fetchedBill.cardName}.`,
    )
    handleClear()
    setIsModalOpen(false)
  }

  const numericPayAmt = Number(payAmount)
  const canPay =
    Boolean(fetchedBill) &&
    PAN_REGEX.test(panNumber.trim().toUpperCase()) &&
    Number.isFinite(numericPayAmt) &&
    numericPayAmt > 0 &&
    numericPayAmt <= MAX_CC_TXN_LIMIT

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
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CREDIT_CARD_BILLERS.map((cardName) => {
              const active = selectedCard === cardName
              return (
                <button
                  key={cardName}
                  type="button"
                  onClick={() => handleSelectBiller(cardName)}
                  className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-2 border-dashed border-brand bg-brandTint text-brand shadow-2xs'
                      : 'border border-dashed border-borderDefault bg-surface hover:border-brand text-inkPrimary'
                  }`}
                >
                  <CreditCard
                    className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-inkMuted'}`}
                  />
                  <span className="leading-snug">{cardName}</span>
                </button>
              )
            })}
          </div>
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
                    {selectedCard}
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
                    value={selectedCard}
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
                    placeholder="e.g. 2002"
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
                      className={`h-10 px-7 rounded-xl text-xs font-semibold transition-colors ${
                        canPay
                          ? 'btn-brand cursor-pointer'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-borderDefault cursor-not-allowed'
                      }`}
                    >
                      Pay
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
      )}
    </div>
  )
}
