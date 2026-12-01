
export default function MobileLookup({
  mobile,
  onMobileChange,
  onSubmit,
  onClear,
  isLoading = false,
  isLocked = false,
}) {
  return (
    <section className="w-full rounded-2xl border border-borderDefault bg-surface p-5 shadow-sm transition duration-200 hover:shadow-md">
      {/* Card Heading */}
      <div className="mb-5">
        <h2 className="text-base font-bold text-inkPrimary">
          Find Customer
        </h2>
        <p className="mt-1 text-sm leading-5 text-inkMuted">
          Enter the registered mobile number to fetch customer details.
        </p>
      </div>

      {/* Mobile Number Form */}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <label
          htmlFor="payout-mobile"
          className="mb-2 block text-sm font-semibold text-inkSecondary"
        >
          Mobile Number
        </label>

        <div className="flex items-center rounded-xl border border-borderDefault bg-surface px-3 transition focus-within:border-brand">
          <span className="border-r border-borderDefault pr-3 text-sm font-semibold text-inkSecondary">
            +91
          </span>

          <input
            id="payout-mobile"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={mobile}
            readOnly={isLocked || isLoading}
            onChange={(event) =>
              onMobileChange?.(
                event.target.value.replace(/\D/g, '').slice(0, 10),
              )
            }
            placeholder="Enter 10-digit number"
            aria-readonly={isLocked || isLoading}
            className={`min-w-0 w-full bg-transparent px-3 py-3 text-sm text-inkPrimary outline-none placeholder:text-inkMuted ${
              isLocked || isLoading ? 'cursor-not-allowed opacity-70' : ''
            }`}
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClear}
            disabled={!mobile && !isLoading}
            className="flex-1 rounded-lg border border-borderDefault px-4 py-2.5 text-sm font-semibold text-inkSecondary transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear
          </button>

          <button
            type="submit"
            disabled={mobile.length !== 10 || isLoading || isLocked}
            className="flex-1 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? 'Fetching...' : isLocked ? 'Fetched' : 'Fetch Customer'}
          </button>
        </div>

        {isLocked && (
          <p className="mt-3 text-xs text-inkMuted">
            Mobile number is locked. Click Clear to search another customer.
          </p>
        )}
      </form>
    </section>
  )
}
