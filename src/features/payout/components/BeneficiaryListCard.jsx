const maskAccountNumber = (val = '') => {
  const clean = String(val).trim()
  if (clean.length <= 4) return clean
  return `${'X'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`
}

export default function BeneficiaryListCard({
  beneficiaries = [],
  maxAccounts = 10,
  isLoading = false,
  error = '',
  onOpenAddBank,
  onVerifyBank,
  onPayBank,
}) {
  const isLimitReached = beneficiaries.length >= maxAccounts
  const remainingSlots = Math.max(0, maxAccounts - beneficiaries.length)

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-borderSubtle">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#243C88]/10 text-[#243C88] dark:text-blue-400 text-[12px] font-bold">
            3
          </span>
          <div>
            <h2 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
              Payouts Beneficiary List
            </h2>
            <p className="text-[12px] text-inkMuted tabular-nums">
              Manage and verify customer bank accounts ({beneficiaries.length} of {maxAccounts})
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLimitReached}
          onClick={onOpenAddBank}
          className={`px-5 py-2.5 rounded-xl text-[13px] font-semibold text-white transition-all whitespace-nowrap ${
            isLimitReached
              ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
              : 'btn-brand cursor-pointer shadow-xs'
          }`}
        >
          + Add Bank
        </button>
      </div>

      {error && (
        <div className="px-6 py-3 bg-rose-50 border-b border-rose-100 text-[12px] font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[980px]">
          <thead>
            <tr className="bg-subtle/60 border-b border-borderSubtle text-[11px] font-bold uppercase tracking-wider text-inkMuted">
              <th className="px-4 py-3.5">ID</th>
              <th className="px-4 py-3.5">Beneficiary Name</th>
              <th className="px-4 py-3.5">Account Number</th>
              <th className="px-4 py-3.5">Bank Name</th>
              <th className="px-4 py-3.5">IFSC Code</th>
              <th className="px-4 py-3.5">Email</th>
              <th className="px-4 py-3.5">Bene Code</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderSubtle text-[13px]">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-6 py-10 text-center text-inkMuted">
                  Loading beneficiary bank accounts...
                </td>
              </tr>
            ) : beneficiaries.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-10 text-center text-inkMuted">
                  No bank accounts linked yet. Click <span className="font-semibold text-inkPrimary">+ Add Bank</span> to add one.
                </td>
              </tr>
            ) : (
              beneficiaries.map((account) => {
                const isVerified = Boolean(account.verified)
                const rawStatus = String(account.status || '').trim().toUpperCase()
                const statusLabel =
                  rawStatus || (isVerified ? 'ACTIVE' : 'Unverified')
                const isActive = statusLabel === 'ACTIVE' || isVerified
                const isPendingAuth = statusLabel === 'PENDING FOR AUTH'

                return (
                  <tr
                    key={account.id}
                    className="hover:bg-subtle/40 transition-colors"
                  >
                    <td className="px-4 py-4 text-inkSecondary tabular-nums whitespace-nowrap">
                      {account.id}
                    </td>
                    <td className="px-4 py-4 font-semibold text-inkPrimary whitespace-nowrap">
                      {account.name}
                    </td>
                    <td className="px-4 py-4 font-semibold text-inkPrimary tabular-nums whitespace-nowrap">
                      {maskAccountNumber(account.accountNumber)}
                    </td>
                    <td className="px-4 py-4 text-inkSecondary whitespace-nowrap">
                      {account.bank}
                    </td>
                    <td className="px-4 py-4 text-inkSecondary tabular-nums uppercase whitespace-nowrap">
                      {account.ifsc}
                    </td>
                    <td className="px-4 py-4 text-inkSecondary whitespace-nowrap">
                      {account.email || '—'}
                    </td>
                    <td className="px-4 py-4 font-mono text-[12px] text-inkSecondary whitespace-nowrap">
                      {account.beneCode || '—'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`text-[12px] font-semibold ${
                          isActive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isPendingAuth
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-inkMuted'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      {isVerified ? (
                        <button
                          type="button"
                          onClick={() => onPayBank?.(account)}
                          className="px-4 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[12.5px] font-semibold transition-colors cursor-pointer"
                        >
                          Pay
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onVerifyBank?.(account.id)}
                          className="px-4 py-1.5 rounded-lg bg-[#243C88]/10 hover:bg-[#243C88]/20 text-[#243C88] dark:text-blue-400 border border-[#243C88]/20 text-[12.5px] font-semibold transition-colors cursor-pointer"
                        >
                          Verify
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 bg-subtle/30 border-t border-borderSubtle text-[12px] text-inkMuted">
        <span>Verify bank account before initiating a payout transfer.</span>
        <span className="font-semibold text-inkSecondary tabular-nums">
          {remainingSlots} {remainingSlots === 1 ? 'slot' : 'slots'} remaining
        </span>
      </div>
    </div>
  )
}