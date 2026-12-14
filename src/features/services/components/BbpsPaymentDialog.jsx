import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'

export default function BbpsPaymentDialog({
  selectedCard,
  mobile,
  last4,
  isFetching,
  fetchedBill,
  fetchError,
  panNumber,
  payAmount,
  formError,
  panValid,
  canPay,
  isPaying,
  txnResult,
  maxLimit,
  onMobileChange,
  onLast4Change,
  onPanChange,
  onPayAmountChange,
  onFillDueAmount,
  onClear,
  onFetchBill,
  onPayBill,
  onClose,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isFetching && !isPaying) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bbps-modal-title"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-surface border border-borderDefault rounded-2xl shadow-2xl"
      >
        <div className="sticky top-0 z-10 px-6 py-4 border-b border-borderSubtle bg-surface flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-brandTint border border-brand/20 text-brand flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="bbps-modal-title"
                className="text-[15.5px] font-bold text-inkPrimary tracking-tight truncate"
              >
                {selectedCard}
              </h2>
              <p className="text-[12px] text-inkMuted flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                <span>BBPS Bill Fetch &amp; Instant Settlement · Max ₹{maxLimit.toLocaleString('en-IN')}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isFetching || isPaying}
            aria-label="Close payment modal"
            className="size-9 rounded-xl border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 flex items-center justify-center text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {txnResult ? (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-5 space-y-3 ${
                  txnResult.status === 'SUCCESS'
                    ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : txnResult.status === 'PENDING'
                      ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30'
                      : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  {txnResult.status === 'SUCCESS' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : txnResult.status === 'PENDING' ? (
                    <Clock className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-inkPrimary">
                        Transaction {txnResult.status}
                      </h3>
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
                    <span className="font-semibold text-inkPrimary">{selectedCard}</span>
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
                  onClick={onClear}
                  className="px-4 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
                >
                  New Bill Fetch
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl text-white text-xs font-semibold btn-brand cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={onFetchBill} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      onChange={(e) => onMobileChange(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[13px] font-medium text-inkPrimary tabular-nums placeholder:text-inkMuted"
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
                      onChange={(e) => onLast4Change(e.target.value)}
                      placeholder="e.g. 4821"
                      className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[13px] font-medium text-inkPrimary tabular-nums tracking-widest placeholder:tracking-normal placeholder:text-inkMuted"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={isFetching || isPaying}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-[13px] font-semibold shadow-xs disabled:opacity-60 cursor-pointer btn-brand"
                  >
                    {isFetching ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Fetching Live Bill...</span>
                      </>
                    ) : (
                      <>
                        <ReceiptText className="w-4 h-4" />
                        <span>Fetch Bill</span>
                      </>
                    )}
                  </button>

                  {(mobile || last4 || fetchedBill || fetchError) && (
                    <button
                      type="button"
                      onClick={onClear}
                      disabled={isFetching || isPaying}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-[12.5px] font-semibold text-inkSecondary hover:text-inkPrimary transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </form>

              {fetchError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/80 dark:bg-rose-950/30 p-4 flex items-start gap-3"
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

              {fetchedBill && (
                <form
                  onSubmit={onPayBill}
                  className="rounded-2xl border border-brand/25 bg-brandTint/35 p-5 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-brand/15">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-[13.5px] font-bold text-inkPrimary">
                        Live Bill Details Verified
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      Card •••• {fetchedBill.last4}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
                    <div className="bg-surface/90 border border-borderDefault rounded-xl p-3">
                      <span className="block text-[11px] text-inkMuted">Customer Name</span>
                      <span
                        className="block font-bold text-inkPrimary mt-0.5 truncate"
                        title={
                          !fetchedBill.customerName || fetchedBill.customerName === 'Cardholder'
                            ? 'Cardholder name is masked by the issuing bank on BBPS'
                            : fetchedBill.customerName
                        }
                      >
                        {!fetchedBill.customerName || fetchedBill.customerName === 'Cardholder'
                          ? 'Masked by Bank'
                          : fetchedBill.customerName}
                      </span>
                    </div>
                    <div className="bg-surface/90 border border-borderDefault rounded-xl p-3">
                      <span className="block text-[11px] text-inkMuted">Bill Date</span>
                      <span className="block font-bold text-inkPrimary mt-0.5 tabular-nums">
                        {fetchedBill.billDate}
                      </span>
                    </div>
                    <div className="bg-surface/90 border border-borderDefault rounded-xl p-3">
                      <span className="block text-[11px] text-inkMuted">Due Date</span>
                      <span className="block font-bold text-inkPrimary mt-0.5 tabular-nums">
                        {fetchedBill.dueDate}
                      </span>
                    </div>
                    <div className="bg-surface/90 border border-brand/30 rounded-xl p-3">
                      <span className="block text-[11px] text-inkMuted">Total Bill Due</span>
                      <span className="block text-[14px] font-extrabold text-brand mt-0.5 tabular-nums">
                        ₹ {fetchedBill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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
                        onChange={(e) => onPanChange(e.target.value)}
                        placeholder="ABCDE1234F"
                        className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[13px] font-semibold uppercase tracking-wider text-inkPrimary placeholder:normal-case placeholder:tracking-normal placeholder:text-inkMuted placeholder:opacity-55"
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
                          onClick={onFillDueAmount}
                          className="text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                        >
                          Fill Full Due
                        </button>
                      </div>
                      <input
                        id="bbps-pay-amount-input"
                        type="number"
                        min="1"
                        max={maxLimit}
                        step="0.01"
                        value={payAmount}
                        onChange={(e) => onPayAmountChange(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface focus:border-brand focus:outline-none text-[14px] font-bold text-inkPrimary tabular-nums"
                      />
                      <span className="block text-[11px] text-inkMuted mt-1">
                        Per-transaction cap: ₹{maxLimit.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-brand/15">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={isPaying}
                      className="px-4 py-2.5 rounded-xl border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-50 text-xs font-semibold text-inkSecondary cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!canPay || isPaying}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-[13px] font-semibold shadow-xs disabled:opacity-50 cursor-pointer btn-brand"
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
                </form>
              )}

              {formError && (
                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}