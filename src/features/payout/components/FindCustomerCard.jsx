/**
 * Step 1 card in Payout Management: mobile lookup with Clear & lock state.
 */
export default function FindCustomerCard({
  mobile,
  isFetched,
  onMobileChange,
  onClear,
  onFetch,
}) {
  const canFetch = mobile.length === 10 && !isFetched
  const canClear = mobile.length > 0 || isFetched

  const handleSubmit = (e) => {
    e.preventDefault()
    if (canFetch) {
      onFetch()
    }
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs">
      <div className="pb-4 mb-5 border-b border-borderSubtle">
        <h2 className="text-[16px] font-bold text-inkPrimary leading-snug">
          Find Customer
        </h2>
        <p className="text-[12.5px] text-inkMuted mt-0.5">
          Enter the registered mobile number to fetch customer details.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <label
          htmlFor="payout-mobile-input"
          className="block text-[12.5px] font-semibold text-inkPrimary mb-2"
        >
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
            onChange={(e) => onMobileChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Enter 10-digit number"
            className="w-full px-3.5 py-2.5 text-[13px] font-medium text-inkPrimary placeholder:text-inkMuted bg-transparent focus:outline-none disabled:cursor-default tabular-nums"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            disabled={!canClear}
            onClick={onClear}
            className="py-2.5 px-4 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[13px] font-semibold text-inkPrimary disabled:text-inkMuted disabled:opacity-60 disabled:hover:bg-surface transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Clear
          </button>

          <button
            type="submit"
            disabled={!canFetch}
            className={`py-2.5 px-4 rounded-lg text-[13px] font-semibold text-white transition-all ${
              canFetch
                ? 'bg-[#243C88] hover:bg-[#1E3A8A] cursor-pointer shadow-xs'
                : 'bg-[#93A3D1] dark:bg-[#243C88]/45 cursor-not-allowed'
            }`}
          >
            {isFetched ? 'Fetched' : 'Fetch Customer'}
          </button>
        </div>

        {isFetched && (
          <p className="text-[11.5px] text-inkMuted mt-3.5">
            Mobile number is locked. Click Clear to search another customer.
          </p>
        )}
      </form>
    </div>
  )
}
