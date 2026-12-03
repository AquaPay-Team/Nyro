import { useMemo, useState } from 'react'
import { Check, Download, Search, X } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'

const INITIAL_LEDGER = [
  {
    id: 'TR-9041',
    type: 'transfer',
    member: 'Nasit Bhavin Jaysukhbhai (1441)',
    mobile: '9999999999',
    walletType: 'Main',
    amount: 25000,
    remark: 'Float top-up via HDFC Pool',
    date: '2026-02-12 11:20',
    status: 'Success',
  },
  {
    id: 'RT-9040',
    type: 'return',
    member: 'RT VIRAL (1389)',
    mobile: '7412932564',
    walletType: 'Settlement',
    amount: 4500,
    remark: 'Excess settlement reversal',
    date: '2026-02-12 10:05',
    status: 'Success',
  },
  {
    id: 'TR-9039',
    type: 'transfer',
    member: 'Rachhadiya Ishvar Jayantibhai (1393)',
    mobile: '7069046670',
    walletType: 'Main',
    amount: 50000,
    remark: 'Distributor working balance',
    date: '2026-02-11 17:42',
    status: 'Success',
  },
]

const INITIAL_RUPAY_PENDING = [
  {
    id: 'RUP-7801',
    member: 'payCyst (1386)',
    mobile: '9001291012',
    utr: 'UTR604391827411',
    amount: 15000,
    requestedAt: '2026-02-12 12:14',
    status: 'Pending',
  },
  {
    id: 'RUP-7802',
    member: 'ANURAG RADADIYA (1452)',
    mobile: '9879644845',
    utr: 'UTR604391829944',
    amount: 24500,
    requestedAt: '2026-02-12 12:30',
    status: 'Pending',
  },
]

const MODE_META = {
  'transfer-return': {
    title: 'Transfer / Return',
    subtitle: 'Credit (Transfer) or Debit (Return) partner wallet balances directly.',
  },
  'transfer-report': {
    title: 'Transfer Report',
    subtitle: 'Audit log of admin wallet credit transfers across the network.',
  },
  'return-report': {
    title: 'Return Report',
    subtitle: 'Audit log of wallet return / reversal adjustments.',
  },
  'transfer-return-report': {
    title: 'Transfer Return Report',
    subtitle: 'Combined wallet transfer and return transaction ledger.',
  },
  'rupay-upi-pending': {
    title: 'Rupay UPI Pending',
    subtitle: 'Verify UTR references and approve or reject pending RuPay UPI load requests.',
  },
}

const formatInr = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * Admin Fund Console (/admin/fund/*).
 */
export default function AdminFundConsolePage({ mode = 'transfer-return' }) {
  const { showToast } = useToast()
  const meta = MODE_META[mode] || MODE_META['transfer-return']

  const [ledger, setLedger] = useState(INITIAL_LEDGER)
  const [rupayQueue, setRupayQueue] = useState(INITIAL_RUPAY_PENDING)
  const [search, setSearch] = useState('')
  const [formState, setFormState] = useState({
    member: '',
    type: 'transfer',
    walletType: 'Main',
    amount: '',
    remark: '',
  })

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ledger.filter((entry) => {
      if (mode === 'transfer-report' && entry.type !== 'transfer') return false
      if (mode === 'return-report' && entry.type !== 'return') return false
      if (!q) return true
      return (
        entry.member.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q) ||
        entry.remark.toLowerCase().includes(q)
      )
    })
  }, [ledger, mode, search])

  const handleTransferSubmit = (e) => {
    e.preventDefault()
    const numericAmount = Number(formState.amount)
    if (!formState.member.trim()) {
      showToast('Enter member name or ID.')
      return
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast('Enter a valid positive amount.')
      return
    }
    const prefix = formState.type === 'transfer' ? 'TR' : 'RT'
    const newEntry = {
      id: `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`,
      type: formState.type,
      member: formState.member.trim(),
      mobile: '—',
      walletType: formState.walletType,
      amount: numericAmount,
      remark: formState.remark.trim() || 'Admin manual adjustment',
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'Success',
    }
    setLedger((prev) => [newEntry, ...prev])
    setFormState({ member: '', type: formState.type, walletType: 'Main', amount: '', remark: '' })
    showToast(
      `${formState.type === 'transfer' ? 'Transferred' : 'Returned'} ${formatInr(numericAmount)} (${newEntry.member}).`,
    )
  }

  const handleRupayDecision = (row, decision) => {
    setRupayQueue((prev) =>
      prev.map((item) => (item.id === row.id ? { ...item, status: decision } : item)),
    )
    showToast(`RuPay UPI request ${row.id} ${decision.toLowerCase()}.`)
  }

  const handleExportCsv = () => {
    const header = ['Reference', 'Type', 'Member', 'Wallet', 'Amount', 'Remark', 'Date', 'Status']
    const rows = filteredLedger.map((r) =>
      [r.id, r.type, r.member, r.walletType, r.amount, r.remark, r.date, r.status]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(','),
    )
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `nyro-${mode}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast(`Exported ${filteredLedger.length} records.`)
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
            Home / Fund / {meta.title}
          </p>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
            {meta.title}
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">{meta.subtitle}</p>
        </div>

        {mode !== 'rupay-upi-pending' && mode !== 'transfer-return' && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {mode === 'transfer-return' && (
        <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs">
          <h2 className="text-[15px] font-bold text-inkPrimary mb-4">
            Execute Wallet Transfer / Return
          </h2>
          <form onSubmit={handleTransferSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Member Name or ID
              </label>
              <input
                type="text"
                value={formState.member}
                onChange={(e) => setFormState((s) => ({ ...s, member: e.target.value }))}
                placeholder="e.g. RT VIRAL (1389)"
                className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Action Type
              </label>
              <select
                aria-label="Action Type"
                value={formState.type}
                onChange={(e) => setFormState((s) => ({ ...s, type: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              >
                <option value="transfer">Transfer (Credit)</option>
                <option value="return">Return (Debit)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Wallet
              </label>
              <select
                aria-label="Wallet"
                value={formState.walletType}
                onChange={(e) => setFormState((s) => ({ ...s, walletType: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              >
                <option value="Main">Main</option>
                <option value="Settlement">Settlement</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={formState.amount}
                onChange={(e) => setFormState((s) => ({ ...s, amount: e.target.value }))}
                placeholder="5000"
                className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-inkSecondary mb-1">
                Remark
              </label>
              <input
                type="text"
                value={formState.remark}
                onChange={(e) => setFormState((s) => ({ ...s, remark: e.target.value }))}
                placeholder="Reason or UTR reference..."
                className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              />
            </div>

            <button
              type="submit"
              className="h-9 px-4 rounded-lg text-xs font-semibold btn-brand cursor-pointer"
            >
              Submit Adjustment
            </button>
          </form>
        </div>
      )}

      {mode === 'rupay-upi-pending' ? (
        <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                  <th className="py-3 px-6">Request ID</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">UTR Reference</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle text-[13px]">
                {rupayQueue.map((row) => (
                  <tr key={row.id} className="hover:bg-subtle/40 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-inkPrimary tabular-nums">
                      {row.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-inkPrimary">{row.member}</div>
                      <div className="text-[11px] text-inkMuted tabular-nums">{row.mobile}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-inkSecondary">{row.utr}</td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-inkPrimary">
                      {formatInr(row.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-700'
                            : row.status === 'Rejected'
                              ? 'bg-rose-500/15 text-rose-700'
                              : 'bg-amber-500/15 text-amber-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {row.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRupayDecision(row, 'Approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRupayDecision(row, 'Rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-inkMuted font-medium">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, member, remark..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              />
            </div>
            <span className="text-xs text-inkMuted tabular-nums">
              Showing {filteredLedger.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                  <th className="py-3 px-6">Reference</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Wallet</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Remark</th>
                  <th className="py-3 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle text-[13px]">
                {filteredLedger.map((row) => (
                  <tr key={row.id} className="hover:bg-subtle/40 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-inkPrimary tabular-nums">
                      {row.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                          row.type === 'transfer'
                            ? 'bg-emerald-500/15 text-emerald-700'
                            : 'bg-rose-500/15 text-rose-700'
                        }`}
                      >
                        {row.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-inkPrimary">{row.member}</td>
                    <td className="py-3.5 px-4 text-inkSecondary">{row.walletType}</td>
                    <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-inkPrimary">
                      {formatInr(row.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-inkSecondary">{row.remark}</td>
                    <td className="py-3.5 px-6 text-right text-xs text-inkMuted tabular-nums">
                      {row.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
