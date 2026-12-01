export default function BeneficiaryList({
  beneficiaries = [],
  onAddBank,
  onVerifyBank,
  onPay,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-borderDefault bg-surface shadow-sm">
      {/* Table Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderDefault p-5">
        <div>
          <h2 className="text-base font-bold text-inkPrimary">
            Payouts Beneficiary List
          </h2>
          <p className="mt-1 text-xs text-inkMuted">
            Manage and verify customer bank accounts
          </p>
        </div>

        <button
          type="button"
          onClick={onAddBank}
          className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <span className="text-lg leading-none">+</span>
          Add Bank
        </button>
      </div>

      {/* Beneficiary Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead className="bg-subtle">
            <tr>
              {['ID', 'Name', 'Bank', 'Account Number', 'IFSC', 'Action'].map(
                (heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3 text-xs font-semibold text-inkMuted"
                  >
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-borderSubtle">
            {beneficiaries.length > 0 ? (
              beneficiaries.map((item, index) => (
                <tr key={item.id} className="hover:bg-subtle/50">
                  <td className="px-5 py-4 text-sm text-inkSecondary">
                    {item.id || index + 1}
                  </td>
                  <td className="px-5 py-4 text-sm font-semibold text-inkPrimary">
                    {item.name}
                  </td>
                  <td className="px-5 py-4 text-sm text-inkSecondary">
                    {item.bank}
                  </td>
                  <td className="px-5 py-4 text-sm text-inkSecondary">
                    {item.accountNumber}
                  </td>
                  <td className="px-5 py-4 text-sm text-inkSecondary">
                    {item.ifsc}
                  </td>
                  <td className="px-5 py-4">
                    {item.verified ? (
                      <button
                        type="button"
                        onClick={() => onPay?.(item)}
                        className="rounded-lg bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        Pay
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onVerifyBank?.(item)}
                        className="rounded-lg bg-amber-50 px-4 py-2 text-xs font-bold text-amber-700 hover:bg-amber-100"
                      >
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="px-5 py-12 text-center">
                  <p className="text-sm font-semibold text-inkSecondary">
                    No beneficiary accounts found
                  </p>
                  <p className="mt-1 text-xs text-inkMuted">
                    Add a bank account to get started.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Account Count */}
      <div className="border-t border-borderDefault px-5 py-3">
        <p className="text-xs text-inkMuted">
          Maximum 10 bank accounts allowed per mobile number.
        </p>
      </div>
    </section>
  )
}
