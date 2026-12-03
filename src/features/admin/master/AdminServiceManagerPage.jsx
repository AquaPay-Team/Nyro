import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, Settings2 } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'

const INITIAL_SERVICES = [
  { id: 1, name: 'Payout', category: 'Disbursement', enabled: true },
  { id: 2, name: 'Upi Payout', category: 'Disbursement', enabled: true },
  { id: 3, name: 'Qr Collection', category: 'Collection', enabled: true },
  { id: 4, name: 'Silver 1 (Nixa silver 1)', category: 'Payment Gateway', enabled: false },
  { id: 5, name: 'Silver 3 (Nixa silver 3)', category: 'Payment Gateway', enabled: false },
  { id: 6, name: 'Gold 1 (Nixa gold 1)', category: 'Payment Gateway', enabled: false },
  { id: 7, name: 'Platinum 1 (Nixa plat 1)', category: 'Payment Gateway', enabled: false },
  { id: 8, name: 'RuPay UPI', category: 'UPI Collection', enabled: true },
  { id: 9, name: 'DMT Express', category: 'Remittance', enabled: true },
  { id: 10, name: 'AEPS Cash Withdrawal', category: 'Banking', enabled: true },
  { id: 11, name: 'AEPS Balance Enquiry', category: 'Banking', enabled: true },
  { id: 12, name: 'Micro ATM', category: 'Banking', enabled: false },
  { id: 13, name: 'Mobile Recharge', category: 'Utility', enabled: true },
  { id: 14, name: 'DTH Recharge', category: 'Utility', enabled: true },
  { id: 15, name: 'FASTag Recharge', category: 'Utility', enabled: true },
  { id: 16, name: 'PAN Verification API', category: 'Verification', enabled: true },
  { id: 17, name: 'Instant Bank Verify', category: 'Verification', enabled: true },
  { id: 18, name: 'MTB', category: 'Merchant PG', enabled: false },
  { id: 19, name: 'Add Money', category: 'Wallet', enabled: true },
  { id: 20, name: 'QRMTB', category: 'Collection', enabled: false },
  { id: 21, name: 'Silver 4 (Nixa silver 4)', category: 'Payment Gateway', enabled: false },
  { id: 22, name: 'BBPS', category: 'Utility', enabled: true },
  { id: 23, name: 'CF PG 5', category: 'Payment Gateway', enabled: false },
  { id: 24, name: 'Premium PG 6', category: 'Payment Gateway', enabled: false },
  { id: 25, name: 'Premium 2 (Yana Cashfree pg 2)', category: 'Payment Gateway', enabled: false },
  { id: 26, name: 'FL Commission', category: 'Commission', enabled: false },
  { id: 27, name: 'Premium 4 (Yana Razorpay pg 3)', category: 'Payment Gateway', enabled: false },
  { id: 28, name: 'Silver 2 (Yanedu smartpg4 razorpay)', category: 'Payment Gateway', enabled: false },
  { id: 29, name: 'Diamond 2 (cruyana diamondpg1 razorpay)', category: 'Payment Gateway', enabled: false },
]

/**
 * Admin Service Manager (/admin/master/service-manager).
 */
export default function AdminServiceManagerPage() {
  const { showToast } = useToast()
  const [services, setServices] = useState(INITIAL_SERVICES)
  const [search, setSearch] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return services
    return services.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q),
    )
  }, [services, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * rowsPerPage
  const visibleRows = filtered.slice(startIndex, startIndex + rowsPerPage)
  const rangeStart = filtered.length === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(startIndex + rowsPerPage, filtered.length)

  const handleToggle = (service) => {
    const nextState = !service.enabled
    setServices((prev) =>
      prev.map((item) => (item.id === service.id ? { ...item, enabled: nextState } : item)),
    )
    showToast(`${service.name} ${nextState ? 'enabled' : 'disabled'}.`)
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
            Home / Master / Service Manager
          </p>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
            Service Manager
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            Control global rail availability and active payment gateways across Nyro.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-borderDefault text-xs font-semibold text-inkSecondary">
          <Settings2 className="w-3.5 h-3.5 text-brand" />
          <span>
            Active: {services.filter((s) => s.enabled).length} / {services.length}
          </span>
        </div>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[260px] flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search service name..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <span className="text-xs text-inkMuted tabular-nums">
            Showing {filtered.length} services
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6 w-28">Status</th>
                <th className="py-3 px-4">Service Details</th>
                <th className="py-3 px-6 text-right">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[13px]">
              {visibleRows.map((service) => (
                <tr key={service.id} className="hover:bg-subtle/40 transition-colors">
                  <td className="py-3 px-6">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={service.enabled}
                      aria-label={`Toggle ${service.name}`}
                      onClick={() => handleToggle(service)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        service.enabled ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          service.enabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-3 px-4 font-semibold text-inkPrimary">{service.name}</td>
                  <td className="py-3 px-6 text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-subtle text-[11px] font-semibold text-inkSecondary">
                      {service.category}
                    </span>
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-xs text-inkMuted">
                    No services match your search filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3.5 border-t border-borderSubtle flex flex-wrap items-center justify-end gap-4 text-xs text-inkSecondary">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value))
                setPage(1)
              }}
              className="h-8 px-2 rounded-md border border-borderDefault bg-surface text-xs text-inkPrimary"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <span className="tabular-nums font-medium">
            {rangeStart}-{rangeEnd} of {filtered.length}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
