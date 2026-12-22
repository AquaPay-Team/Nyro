export default function FindCustomerCard({
  mobile,
  isFetched,
  isLoading = false,
  error = '',
  onMobileChange,
  onClear,
  onFetch,
}) {
  const canFetch = mobile.length === 10 && !isFetched && !isLoading
  const canClear = (mobile.length > 0 || isFetched) && !isLoading

  const handleSubmit = (e) => {
    e.preventDefault()
    if (canFetch) {
      onFetch()
    }
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl p-5 shadow-xs">
      <div className="mb-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#243C88]/10 text-[#243C88] dark:text-blue-400 text-[12px] font-bold">
            1
          </span>
          <h2 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
            Find Customer
          </h2>
        </div>
        <p className="text-[12.5px] text-inkMuted mt-1">
          Enter the registered 10-digit mobile number to fetch customer details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row sm:items-center justify-start gap-2.5"
      >
        <div className="w-full sm:w-72">
          <label htmlFor="payout-mobile-input" className="sr-only">
            Mobile Number
          </label>
          <div
            className={`flex items-center rounded-xl border transition-all overflow-hidden ${
              isFetched
                ? 'bg-brandTint/60 border-[#243C88]/25'
                : 'bg-surface border-borderDefault focus-within:border-[#243C88] focus-within:ring-2 focus-within:ring-[#243C88]/15'
            }`}
          >
            <span className="px-3.5 py-2.5 text-[13px] font-semibold text-inkSecondary border-r border-borderDefault bg-subtle/60 select-none shrink-0">
              +91
            </span>
            <input
              id="payout-mobile-input"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={mobile}
              readOnly={isFetched}
              disabled={isFetched}
              onChange={(e) =>
                onMobileChange(e.target.value.replace(/\D/g, '').slice(0, 10))
              }
              placeholder="Enter 10-digit number"
              className="w-full px-3.5 py-2.5 text-[13px] font-medium text-inkPrimary placeholder:text-inkMuted bg-transparent focus:outline-none disabled:cursor-default tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!canClear}
            onClick={onClear}
            className="py-2.5 px-4 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary disabled:text-inkMuted disabled:opacity-60 disabled:hover:bg-surface transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Clear
          </button>

          <button
            type="submit"
            disabled={!canFetch}
            className={`py-2.5 px-5 rounded-xl text-[13px] font-semibold text-white transition-all whitespace-nowrap ${
              canFetch
                ? 'btn-brand cursor-pointer shadow-xs'
                : 'bg-[#93A3D1] dark:bg-[#243C88]/45 cursor-not-allowed'
            }`}
          >
            {isLoading ? 'Fetching...' : isFetched ? 'Fetched' : 'Fetch Customer'}
          </button>
        </div>
      </form>

      {error && (
        <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400 mt-2.5">
          {error}
        </p>
      )}

      {isFetched && (
        <p className="text-[11.5px] text-inkMuted mt-2.5">
          Mobile number is locked. Click Clear to search another customer.
        </p>
      )}
    </div>
  )
}