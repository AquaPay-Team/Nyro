/**
 * Payouts Beneficiary List table card shown after customer verification.
 */
export default function BeneficiaryListCard({
  beneficiaries,
  maxAccounts = 10,
  onOpenAddBank,
  onVerifyBank,
  onPayBank,
}) {
  const isLimitReached = beneficiaries.length >= maxAccounts

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
      {/* Card Header */}
      <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b border-borderSubtle">
        <div>
          <h2 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
            Payouts Beneficiary List
          </h2>
          <p className="text-[12px] text-inkMuted mt-0.5">
            Manage and verify customer bank accounts ({beneficiaries.length} of {maxAccounts})
          </p>
        </div>

        <button
          type="button"
          disabled={isLimitReached}
          onClick={onOpenAddBank}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] disabled:opacity-50 text-white text-[12.5px] font-semibold transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed"
        >
          <span>+</span>
          <span>Add Bank</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
              <th className="py-3 px-6">ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Bank</th>
              <th className="py-3 px-4">Account Number</th>
              <th className="py-3 px-4">IFSC</th>
              <th className="py-3 px-6 text-left">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-borderSubtle text-[12.5px]">
            {beneficiaries.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-subtle/50 transition-colors"
              >
                <td className="py-3.5 px-6 text-inkSecondary tabular-nums">
                  {item.id}
                </td>
                <td className="py-3.5 px-4 font-semibold text-inkPrimary">
                  {item.name}
                </td>
                <td className="py-3.5 px-4 text-inkSecondary">
                  {item.bank}
                </td>
                <td className="py-3.5 px-4 text-inkPrimary font-medium tabular-nums">
                  {item.accountNumber}
                </td>
                <td className="py-3.5 px-4 text-inkSecondary font-medium tabular-nums">
                  {item.ifsc}
                </td>
                <td className="py-3.5 px-6">
                  {item.verified ? (
                    <button
                      type="button"
                      onClick={() => onPayBank(item)}
                      className="px-3 py-1 rounded-md text-[11.5px] font-semibold bg-[#D1FAE5] text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300 hover:brightness-95 transition-all cursor-pointer"
                    >
                      Pay
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onVerifyBank(item.id)}
                      className="px-3 py-1 rounded-md text-[11.5px] font-semibold bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/15 dark:text-amber-300 hover:brightness-95 transition-all cursor-pointer"
                    >
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer Note */}
      <div className="px-6 py-3.5 border-t border-borderSubtle text-[11.5px] text-inkMuted">
        Maximum {maxAccounts} bank accounts allowed per mobile number.
      </div>
    </div>
  )
}
