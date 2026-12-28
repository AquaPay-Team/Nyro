import { useMemo, useState } from 'react'

const maskAccountNumber = (val = '') => {
  const clean = String(val).trim()
  if (clean.length <= 4) return clean
  return `${'X'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`
}

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'B'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

const getStatusMeta = (account) => {
  const rawStatus = String(account.status || '').trim().toUpperCase()
  const statusLabel = rawStatus || (account.verified ? 'ACTIVE' : 'Unverified')
  const isActive = statusLabel === 'ACTIVE' || Boolean(account.verified)
  const isPendingAuth = statusLabel === 'PENDING FOR AUTH'

  if (isActive) {
    return {
      key: 'active',
      label: statusLabel,
      accentColor: '#6EE7B7',
      dotClass: 'bg-[#10B981]',
      textClass: 'text-[#057A55] dark:text-emerald-400',
    }
  }
  if (isPendingAuth) {
    return {
      key: 'pending',
      label: statusLabel,
      accentColor: '#FCD34D',
      dotClass: 'bg-[#F59E0B]',
      textClass: 'text-[#B45309] dark:text-amber-400',
    }
  }
  return {
    key: 'unverified',
    label: statusLabel,
    accentColor: '#CBD5E1',
    dotClass: 'bg-slate-400',
    textClass: 'text-inkMuted',
  }
}

export default function BeneficiaryListCard({
  beneficiaries = [],
  maxAccounts = 10,
  isLoading = false,
  error = '',
  onOpenAddBank,
  onPayBank,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)

  const isLimitReached = beneficiaries.length >= maxAccounts
  const remainingSlots = Math.max(0, maxAccounts - beneficiaries.length)

  const activeCount = useMemo(
    () => beneficiaries.filter((a) => getStatusMeta(a).key === 'active').length,
    [beneficiaries],
  )
  const unverifiedCount = beneficiaries.length - activeCount

  const visibleBeneficiaries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return beneficiaries.filter((account) => {
      const meta = getStatusMeta(account)
      if (statusFilter === 'active' && meta.key !== 'active') return false
      if (statusFilter === 'unverified' && meta.key === 'active') return false
      if (!q) return true
      const hay = `${account.id} ${account.name} ${account.bank} ${account.accountNumber} ${account.ifsc} ${account.email || ''} ${account.beneCode || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [beneficiaries, search, statusFilter])

  const handleCopyBeneCode = (code, rowId) => {
    if (!code) return
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedId(rowId)
    setTimeout(() => {
      setCopiedId((prev) => (prev === rowId ? null : prev))
    }, 1500)
  }

  return (
    <div className="bg-surface border border-borderDefault rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-borderSubtle">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/50 dark:text-blue-300 text-[13px] font-bold border border-[#243C88]/15">
            3
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold text-inkPrimary leading-snug">
                Payouts Beneficiary List
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/50 dark:text-blue-300 tabular-nums">
                {beneficiaries.length} / {maxAccounts}
              </span>
            </div>
            <p className="text-[12px] text-inkMuted mt-0.5">
              Search, manage, and initiate instant payouts to linked accounts.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLimitReached}
          onClick={onOpenAddBank}
          className={`px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150 whitespace-nowrap active:scale-[0.97] ${
            isLimitReached
              ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
              : 'btn-brand text-white cursor-pointer shadow-sm shadow-[#243C88]/20 hover:shadow-md'
          }`}
        >
          + Add Bank
        </button>
      </div>

      {/* Interactive Search & Filter Toolbar */}
      {beneficiaries.length > 0 && (
        <div className="px-5 sm:px-6 py-3 border-b border-borderSubtle bg-surface flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <svg
              className="w-4 h-4 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, bank, IFSC, email..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:border-[#243C88] focus:ring-2 focus:ring-[#243C88]/10 transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: `All (${beneficiaries.length})` },
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'unverified', label: `Unverified (${unverifiedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition-all duration-150 cursor-pointer border ${
                  statusFilter === tab.id
                    ? 'bg-[#243C88] text-white border-[#243C88] shadow-xs'
                    : 'bg-surface text-inkSecondary border-borderDefault hover:border-[#243C88]/40 hover:text-[#243C88]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="px-6 py-3 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/50 text-[12px] font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Floating Card Table */}
      <div className="overflow-x-auto px-3 sm:px-4 py-3 bg-[#F6F8FC] dark:bg-[#0B162E]/50">
        <table className="w-full text-left min-w-[960px] border-separate border-spacing-y-2.5">
          <thead>
            <tr className="bg-surface text-inkSecondary text-[11.5px] font-semibold">
              <th className="py-3 pl-5 pr-3 rounded-l-xl border-y border-l border-borderSubtle">Beneficiary</th>
              <th className="py-3 px-3 border-y border-borderSubtle">Account &amp; Bank</th>
              <th className="py-3 px-3 border-y border-borderSubtle">IFSC Code</th>
              <th className="py-3 px-3 border-y border-borderSubtle">Email</th>
              <th className="py-3 px-3 border-y border-borderSubtle">Bene Code</th>
              <th className="py-3 px-3 border-y border-borderSubtle">Status</th>
              <th className="py-3 pl-3 pr-5 text-right rounded-r-xl border-y border-r border-borderSubtle">Action</th>
            </tr>
          </thead>
          <tbody className="text-[13px]">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-inkMuted bg-surface rounded-xl border border-borderSubtle">
                  Loading beneficiary bank accounts...
                </td>
              </tr>
            ) : beneficiaries.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-inkMuted bg-surface rounded-xl border border-borderSubtle">
                  No bank accounts linked yet. Click <span className="font-semibold text-[#243C88]">+ Add Bank</span> to add one.
                </td>
              </tr>
            ) : visibleBeneficiaries.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-inkMuted bg-surface rounded-xl border border-borderSubtle">
                  No beneficiaries match your current search or filter.
                </td>
              </tr>
            ) : (
              visibleBeneficiaries.map((account) => {
                const rowKey = account.id || `${account.accountNumber}-${account.ifsc}`
                const meta = getStatusMeta(account)
                const isCopied = copiedId === rowKey

                return (
                  <tr
                    key={rowKey}
                    className="group bg-surface hover:bg-[#F9FBFF] dark:hover:bg-white/[0.04] transition-all duration-200 shadow-[0_2px_6px_rgba(15,30,61,0.04)] hover:shadow-[0_8px_20px_rgba(36,60,136,0.10)]"
                  >
                    {/* Beneficiary Avatar + Name + ID */}
                    <td
                      style={{ boxShadow: `inset 4px 0 0 0 ${meta.accentColor}` }}
                      className="py-4 pl-5 pr-3 rounded-l-xl border-y border-l border-borderSubtle whitespace-nowrap"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#243C88] dark:bg-blue-950/60 dark:text-blue-300 border border-[#243C88]/15 flex items-center justify-center text-[12px] font-bold shrink-0">
                          {getInitials(account.name)}
                        </div>
                        <div>
                          <div className="font-semibold text-inkPrimary text-[13.5px] leading-snug group-hover:text-[#243C88] dark:group-hover:text-blue-300 transition-colors">
                            {account.name || '—'}
                          </div>
                          <div className="text-[11px] text-inkMuted tabular-nums mt-0.5">
                            ID: {account.id || '—'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Account Number + Bank Name */}
                    <td className="py-4 px-3 border-y border-borderSubtle whitespace-nowrap">
                      <div className="font-semibold text-inkPrimary text-[13px] tabular-nums">
                        {maskAccountNumber(account.accountNumber)}
                      </div>
                      <div className="text-[11.5px] text-inkSecondary mt-0.5">
                        {account.bank || '—'}
                      </div>
                    </td>

                    {/* IFSC */}
                    <td className="py-4 px-3 border-y border-borderSubtle whitespace-nowrap">
                      <span className="font-mono text-[12px] font-medium text-inkSecondary uppercase">
                        {account.ifsc || '—'}
                      </span>
                    </td>

                    {/* Email */}
                    <td className="py-4 px-3 border-y border-borderSubtle whitespace-nowrap">
                      <span className="text-[12.5px] text-inkSecondary">
                        {account.email || '—'}
                      </span>
                    </td>

                    {/* Bene Code with Copy */}
                    <td className="py-4 px-3 border-y border-borderSubtle whitespace-nowrap">
                      {account.beneCode ? (
                        <button
                          type="button"
                          onClick={() => handleCopyBeneCode(account.beneCode, rowKey)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-inkPrimary hover:text-[#243C88] transition-colors cursor-pointer"
                          title="Copy Bene Code"
                        >
                          <span>{account.beneCode}</span>
                          {isCopied ? (
                            <span className="text-[10px] font-sans font-semibold text-[#057A55]">Copied</span>
                          ) : (
                            <svg className="w-3.5 h-3.5 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                          )}
                        </button>
                      ) : (
                        <span className="text-inkMuted">—</span>
                      )}
                    </td>

                    {/* Status dot + label (no bulky pill) */}
                    <td className="py-4 px-3 border-y border-borderSubtle whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${meta.textClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                        <span>{meta.label}</span>
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-4 pl-3 pr-5 text-right rounded-r-xl border-y border-r border-borderSubtle whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onPayBank?.(account)}
                        className="px-4 py-1.5 rounded-lg bg-[#E6F7EF] hover:bg-[#057A55] text-[#057A55] hover:text-white border border-emerald-200 hover:border-[#057A55] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60 dark:hover:bg-emerald-600 dark:hover:text-white text-[12.5px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer"
                      >
                        Pay
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-3.5 bg-surface border-t border-borderSubtle text-[12px] text-inkMuted">
        <span>Registered beneficiary accounts are ready for instant payout transfer.</span>
        <span className="font-semibold text-[#243C88] dark:text-blue-300 tabular-nums">
          {remainingSlots} {remainingSlots === 1 ? 'slot' : 'slots'} remaining
        </span>
      </div>
    </div>
  )
}
