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
    <div className="bg-surface border border-borderDefault rounded-2xl p-4 sm:p-5 shadow-xs transition-shadow duration-200 hover:shadow-sm">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#2E489E]/10 text-[#2E489E] dark:bg-blue-950/50 dark:text-blue-300 text-[13px] font-bold shrink-0 border border-[#2E489E]/15">
            1
          </span>
          <div>
            <h2 className="text-[15px] font-bold text-inkPrimary leading-snug">
              Find Customer
            </h2>
            <p className="text-[12px] text-inkMuted mt-0.5">
              {isFetched
                ? 'Mobile number is locked. Click Clear to search another customer.'
                : 'Enter the registered 10-digit mobile number to fetch customer details.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="w-full sm:w-72">
            <label htmlFor="payout-mobile-input" className="sr-only">
              Mobile Number
            </label>
            <div
              className={`flex items-center rounded-xl border h-11 transition-all overflow-hidden ${
                isFetched
                  ? 'bg-brandTint/60 border-[#2E489E]/25'
                  : 'bg-surface border-borderDefault focus-within:border-[#2E489E] focus-within:ring-2 focus-within:ring-[#2E489E]/15'
              }`}
            >
              <span className="px-3.5 h-full inline-flex items-center text-[13px] font-semibold text-inkSecondary border-r border-borderDefault bg-subtle/60 select-none shrink-0">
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
                className="w-full h-full px-3.5 text-[13.5px] font-semibold text-inkPrimary placeholder:text-inkMuted placeholder:font-normal bg-transparent focus:outline-none disabled:cursor-default tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!canClear}
              onClick={onClear}
              className="h-11 px-4 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary disabled:text-inkMuted disabled:opacity-60 disabled:hover:bg-surface transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
            >
              Clear
            </button>

            <button
              type="submit"
              disabled={!canFetch}
              className={`h-11 px-5 rounded-xl text-[13px] font-semibold text-white transition-all duration-150 whitespace-nowrap active:scale-[0.98] ${
                canFetch
                  ? 'btn-brand cursor-pointer shadow-sm shadow-[#2E489E]/20'
                  : 'bg-[#93A3D1] dark:bg-[#2E489E]/45 cursor-not-allowed'
              }`}
            >
              {isLoading ? 'Fetching...' : isFetched ? 'Fetched ✓' : 'Fetch Customer'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400 mt-3 pt-2.5 border-t border-borderSubtle">
          {error}
        </p>
      )}
    </div>
  )
}