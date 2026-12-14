import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  Filter,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import {
  decideRupayLoadRequest,
  getRupayLoadRequests,
} from '../../wallet/rupayLoadStore'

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
    id: '89280',
    date: '02/12/26',
    time: '16:04',
    isoDate: '2026-02-12',
    userName: 'NAKARANI VIRALBHAI (1440)',
    userMobile: '9624405060',
    userRole: 'Retailer',
    payeeName: 'RATHOD',
    payeeMobile: '9624405060',
    product: 'RupayUpi',
    txnId: 'RUPAYUPISLUVX9LZXA',
    utr: '670262472930',
    amount: 70914,
    charge: 460.94,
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
    heading: 'Rupay Upi Pending Request',
    subtitle: 'Verify UTR references, payment slips, and approve or reject RuPay UPI requests.',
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
  const [rupayQueue, setRupayQueue] = useState(() => getRupayLoadRequests())

  useEffect(() => {
    const syncQueue = () => setRupayQueue(getRupayLoadRequests())
    window.addEventListener('nyro:wallet-updated', syncQueue)
    window.addEventListener('storage', syncQueue)
    return () => {
      window.removeEventListener('nyro:wallet-updated', syncQueue)
      window.removeEventListener('storage', syncQueue)
    }
  }, [])
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('2026-02-12')
  const [toDate, setToDate] = useState('2026-02-12')
  const [rupayStatusFilter, setRupayStatusFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [rupayRowsPerPage, setRupayRowsPerPage] = useState(50)
  const [rupayPage, setRupayPage] = useState(1)
  const [slipModalRow, setSlipModalRow] = useState(null)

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

  const filteredRupay = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rupayQueue.filter((row) => {
      if (rupayStatusFilter && row.status.toLowerCase() !== rupayStatusFilter.toLowerCase()) {
        return false
      }
      if (!q) return true
      return [
        row.id,
        row.userName,
        row.userMobile,
        row.payeeName,
        row.txnId,
        row.utr,
      ].some((val) => String(val || '').toLowerCase().includes(q))
    })
  }, [rupayQueue, rupayStatusFilter, search])

  const rupayTotalPages = Math.max(1, Math.ceil(filteredRupay.length / rupayRowsPerPage))
  const safeRupayPage = Math.min(rupayPage, rupayTotalPages)
  const rupayStartIdx = (safeRupayPage - 1) * rupayRowsPerPage
  const visibleRupay = filteredRupay.slice(rupayStartIdx, rupayStartIdx + rupayRowsPerPage)
  const totalRupayApproved = useMemo(
    () =>
      rupayQueue
        .filter((r) => r.status === 'Approved')
        .reduce((acc, r) => acc + Number(r.amount || 0), 0),
    [rupayQueue],
  )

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
    const { list, creditedAmount } = decideRupayLoadRequest(row.id, decision)
    setRupayQueue(list)
    if (decision === 'Approved' && creditedAmount > 0) {
      setLedger((prev) => [
        {
          id: `RUPAY-${row.id}`,
          type: 'transfer',
          member: row.userName,
          mobile: row.userMobile || '—',
          walletType: 'Main',
          amount: creditedAmount,
          remark: `Approved Rupay UPI Load (UTR: ${row.utr})`,
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          status: 'Success',
        },
        ...prev,
      ])
      showToast(
        `Approved ${formatInr(creditedAmount)} and added to ${row.userName}'s Main Wallet.`,
      )
    } else {
      showToast(`RuPay UPI request #${row.id} ${decision.toLowerCase()}.`)
    }
    setSlipModalRow((curr) => (curr && curr.id === row.id ? null : curr))
  }

  const handleExportCsv = () => {
    const isRupay = mode === 'rupay-upi-pending'
    const header = isRupay
      ? ['ID', 'Date', 'Time', 'User', 'Mobile', 'Role', 'Payee', 'Product', 'TXN ID', 'UTR', 'Amount', 'Charge', 'Status']
      : ['Reference', 'Type', 'Member', 'Wallet', 'Amount', 'Remark', 'Date', 'Status']
    const sourceRows = isRupay
      ? filteredRupay.map((r) => [
          r.id,
          r.date,
          r.time,
          r.userName,
          r.userMobile,
          r.userRole,
          r.payeeName,
          r.product,
          r.txnId,
          r.utr,
          r.amount,
          r.charge,
          r.status,
        ])
      : filteredLedger.map((r) => [
          r.id,
          r.type,
          r.member,
          r.walletType,
          r.amount,
          r.remark,
          r.date,
          r.status,
        ])

    const rows = sourceRows.map((arr) =>
      arr.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','),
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
    showToast(`Exported ${sourceRows.length} records.`)
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
            Home / Fund / {meta.title}
          </p>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
            {meta.heading || meta.title}
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            {mode === 'rupay-upi-pending'
              ? `${filteredRupay.length} total records`
              : meta.subtitle}
          </p>
        </div>

        {mode === 'rupay-upi-pending' ? (
          <div className="flex flex-wrap items-end gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-inkMuted mb-1" htmlFor="rupay-from">
                From
              </label>
              <input
                id="rupay-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-inkMuted mb-1" htmlFor="rupay-to">
                To
              </label>
              <input
                id="rupay-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const latest = getRupayLoadRequests()
                setRupayQueue(latest)
                showToast(`Fetched ${latest.length} records (${fromDate} to ${toDate}).`)
              }}
              className="h-9 px-4 rounded-lg text-xs font-semibold btn-brand cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Fetch</span>
            </button>
          </div>
        ) : (
          mode !== 'transfer-return' && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )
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
          {/* Toolbar matching reference */}
          <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setRupayPage(1)
                }}
                placeholder="Search (press Enter)..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-3 h-9 rounded-lg border border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums">
                ₹ {totalRupayApproved.toLocaleString('en-IN')}
              </span>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
              <button
                type="button"
                onClick={() => showToast('Refreshed RuPay UPI queue.')}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                  showFilters
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-borderDefault bg-surface hover:bg-subtle text-inkPrimary'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="px-4 py-3 border-b border-borderSubtle bg-subtle/40 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-semibold text-inkSecondary">Status:</span>
              {['', 'Pending', 'Approved', 'Rejected'].map((st) => (
                <button
                  key={st || 'all'}
                  type="button"
                  onClick={() => {
                    setRupayStatusFilter(st)
                    setRupayPage(1)
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    rupayStatusFilter === st
                      ? 'btn-brand'
                      : 'bg-surface border border-borderDefault text-inkSecondary'
                  }`}
                >
                  {st || 'All'}
                </button>
              ))}
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">User Details</th>
                  <th className="py-3 px-4">Transaction Details</th>
                  <th className="py-3 px-4">Reference Details</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4 text-center">Slip</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle text-[12.5px]">
                {visibleRupay.map((row) => (
                  <tr key={row.id} className="hover:bg-subtle/40 transition-colors">
                    <td className="py-3.5 px-4 tabular-nums">
                      <div className="font-semibold text-inkPrimary">{row.id}</div>
                      <div className="text-[11px] text-inkSecondary">{row.date}</div>
                      <div className="text-[11px] text-inkMuted">{row.time}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-inkPrimary">{row.userName}</div>
                      <div className="text-[11px] text-inkMuted tabular-nums mt-0.5">
                        {row.userMobile}
                      </div>
                      <div className="text-[11px] font-semibold text-brand mt-0.5">
                        {row.userRole}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 space-y-0.5 text-xs">
                      <div className="text-inkPrimary">
                        <span className="text-inkMuted">Name:</span>{' '}
                        <span className="font-medium">{row.payeeName}</span>
                      </div>
                      <div className="text-inkPrimary tabular-nums">
                        <span className="text-inkMuted">Mobile:</span> {row.payeeMobile}
                      </div>
                      <div className="text-inkPrimary">
                        <span className="text-inkMuted">Product:</span>{' '}
                        <span className="font-semibold">{row.product}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 space-y-0.5 font-mono text-[11.5px]">
                      <div className="text-inkPrimary">
                        <span className="text-inkMuted font-sans">TXN ID:</span> {row.txnId}
                      </div>
                      <div className="text-inkPrimary">
                        <span className="text-inkMuted font-sans">UTR:</span> {row.utr}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 tabular-nums space-y-0.5">
                      <div className="font-bold text-inkPrimary">
                        Amount: {Number(row.amount || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11.5px] text-inkMuted">
                        Charge: {Number(row.charge || 0).toFixed(2)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => setSlipModalRow(row)}
                        aria-label={`View slip for ${row.id}`}
                        className="inline-flex flex-col items-center justify-center w-11 h-11 rounded-lg border border-borderDefault bg-subtle/60 hover:bg-subtle text-brand cursor-pointer transition-colors"
                        title="Preview Payment Slip"
                      >
                        <FileImage className="w-4 h-4" />
                        <span className="text-[9px] font-semibold mt-0.5">Slip</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : row.status === 'Rejected'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-right">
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

                {visibleRupay.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-xs text-inkMuted">
                      No RuPay UPI pending requests match your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer matching reference */}
          <div className="px-6 py-3.5 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-4 text-xs text-inkSecondary">
            <span className="tabular-nums">
              Page {safeRupayPage} of {rupayTotalPages} · {filteredRupay.length} records
            </span>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  aria-label="Rows per page"
                  value={rupayRowsPerPage}
                  onChange={(e) => {
                    setRupayRowsPerPage(Number(e.target.value))
                    setRupayPage(1)
                  }}
                  className="h-8 px-2 rounded-md border border-borderDefault bg-surface text-xs text-inkPrimary"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <span className="tabular-nums font-medium">
                {filteredRupay.length === 0 ? 0 : rupayStartIdx + 1}-
                {Math.min(rupayStartIdx + rupayRowsPerPage, filteredRupay.length)} of{' '}
                {filteredRupay.length}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safeRupayPage <= 1}
                  onClick={() => setRupayPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safeRupayPage >= rupayTotalPages}
                  onClick={() => setRupayPage((p) => Math.min(rupayTotalPages, p + 1))}
                  className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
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

      {slipModalRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
          onClick={() => setSlipModalRow(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-borderDefault rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
              <h3 className="text-[15px] font-bold text-inkPrimary">
                Payment Slip — #{slipModalRow.id}
              </h3>
              <button
                type="button"
                aria-label="Close slip preview"
                onClick={() => setSlipModalRow(null)}
                className="p-1 rounded-lg text-inkMuted hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Uploaded Slip Screenshot Preview */}
            {slipModalRow.slipDataUrl ? (
              <div className="rounded-xl border border-borderDefault bg-slate-950/90 p-2 flex items-center justify-center overflow-hidden">
                <img
                  src={slipModalRow.slipDataUrl}
                  alt={`Payment slip for ${slipModalRow.utr}`}
                  className="max-h-72 w-auto object-contain rounded-lg"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-borderDefault bg-subtle/40 p-4 text-center text-xs text-inkMuted space-y-1">
                <FileImage className="w-6 h-6 mx-auto text-inkMuted" />
                <p className="font-medium text-inkPrimary">
                  {slipModalRow.slipFileName || 'No image preview attached'}
                </p>
                <p className="text-[11px]">
                  Verify UTR reference {slipModalRow.utr} against Admin bank/UPI statement before approving.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-borderDefault bg-subtle/40 p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">User</span>
                <span className="font-semibold text-inkPrimary text-right">{slipModalRow.userName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">Payee / Admin UPI</span>
                <span className="font-medium text-inkPrimary text-right">
                  {slipModalRow.payeeName}
                  {slipModalRow.payeeUpi ? ` (${slipModalRow.payeeUpi})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">TXN ID</span>
                <span className="font-mono text-inkPrimary">{slipModalRow.txnId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">UTR</span>
                <span className="font-mono font-semibold text-inkPrimary">{slipModalRow.utr}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">Amount to Credit (Main Wallet)</span>
                <span className="font-bold text-inkPrimary tabular-nums">
                  {formatInr(slipModalRow.amount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-inkMuted">Charge</span>
                <span className="font-semibold text-inkSecondary tabular-nums">
                  {formatInr(slipModalRow.charge)}
                </span>
              </div>
            </div>

            {slipModalRow.status === 'Pending' && (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-borderSubtle">
                <button
                  type="button"
                  onClick={() => handleRupayDecision(slipModalRow, 'Rejected')}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRupayDecision(slipModalRow, 'Approved')}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Verify &amp; Add to Main Wallet</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
