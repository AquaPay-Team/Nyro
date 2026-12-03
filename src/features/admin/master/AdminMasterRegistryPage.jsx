import { useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'

const REGISTRY_CONFIGS = {
  'scheme-manager': {
    title: 'Scheme Manager',
    subtitle: 'Configure commission & surcharge slabs assigned to partner tiers.',
    itemLabel: 'Scheme',
    columns: ['Scheme Name', 'Tier Scope', 'Settlement Cycle'],
    initialRows: [
      { id: 1, col1: 'Silver Partner Plan', col2: 'Retailer / Distributor', col3: 'T+1 / Instant', active: true },
      { id: 2, col1: 'Gold Enterprise Slab', col2: 'Master Distributor / CNF', col3: 'Instant', active: true },
      { id: 3, col1: 'Platinum Zero-MDR', col2: 'State Head / NSM', col3: 'Same Day', active: false },
    ],
  },
  'api-manager': {
    title: 'API Manager',
    subtitle: 'Manage upstream payout, collection, and KYC verification endpoints.',
    itemLabel: 'API Endpoint',
    columns: ['Integration Name', 'Base Endpoint', 'Mode'],
    initialRows: [
      { id: 1, col1: 'Nyro Payout Rail v2', col2: 'https://api.nyropay.in/v2/payout', col3: 'LIVE', active: true },
      { id: 2, col1: 'RuPay UPI Collect', col2: 'https://api.nyropay.in/v1/rupay-qr', col3: 'LIVE', active: true },
      { id: 3, col1: 'DigiLocker KYC Sandbox', col2: 'https://kyc.nyropay.in/digilocker', col3: 'ACTIVE', active: true },
    ],
  },
  'sms-master': {
    title: 'SMS Master',
    subtitle: 'Configure OTP and transactional DLT SMS templates & sender IDs.',
    itemLabel: 'SMS Template',
    columns: ['Template Name', 'Sender ID', 'DLT Template ID'],
    initialRows: [
      { id: 1, col1: 'KYC Login OTP', col2: 'NYROPY', col3: '110716982001428', active: true },
      { id: 2, col1: 'Wallet Credit Alert', col2: 'NYROTX', col3: '110716982009911', active: true },
      { id: 3, col1: 'Settlement Disbursed', col2: 'NYROPY', col3: '110716982012450', active: false },
    ],
  },
  'bank-account': {
    title: 'Bank Account',
    subtitle: 'Company pool and settlement collection bank accounts.',
    itemLabel: 'Bank Account',
    columns: ['Bank & Branch', 'Account Number', 'IFSC Code'],
    initialRows: [
      { id: 1, col1: 'HDFC Bank · Corporate Pool', col2: '50200084719201', col3: 'HDFC0000240', active: true },
      { id: 2, col1: 'ICICI Bank · Nodal T+1', col2: '00040519283741', col3: 'ICIC0000004', active: true },
      { id: 3, col1: 'Yes Bank · UPI Escrow', col2: '018281400009122', col3: 'YESB0000182', active: true },
    ],
  },
  'provider-master': {
    title: 'Provider Master',
    subtitle: 'Control active banking aggregators and biller service providers.',
    itemLabel: 'Provider',
    columns: ['Provider Name', 'Service Line', 'Routing Priority'],
    initialRows: [
      { id: 1, col1: 'YesBank Payout Switch', col2: 'IMPS / NEFT', col3: 'Primary (P1)', active: true },
      { id: 2, col1: 'Cashfree Collect Switch', col2: 'UPI / PG', col3: 'Primary (P1)', active: true },
      { id: 3, col1: 'Razorpay SmartPG', col2: 'UPI Intent', col3: 'Failover (P2)', active: false },
    ],
  },
  'portal-master': {
    title: 'Portal Master',
    subtitle: 'White-label portal domains, tenant configurations, and maintenance flags.',
    itemLabel: 'Portal Tenant',
    columns: ['Portal Name', 'Tenant Domain', 'Environment'],
    initialRows: [
      { id: 1, col1: 'Nyro Main Portal', col2: 'portal.nyropay.in', col3: 'Production', active: true },
      { id: 2, col1: 'Nyro Partner Sandbox', col2: 'uat.nyropay.in', col3: 'Staging', active: true },
    ],
  },
}

/**
 * Parameterized Admin Master registry view for Scheme, API, SMS, Bank, Provider, and Portal masters.
 */
export default function AdminMasterRegistryPage({ kind = 'scheme-manager' }) {
  const { showToast } = useToast()
  const config = REGISTRY_CONFIGS[kind] || REGISTRY_CONFIGS['scheme-manager']

  const [rowsByKind, setRowsByKind] = useState(() =>
    Object.fromEntries(
      Object.entries(REGISTRY_CONFIGS).map(([k, v]) => [k, v.initialRows]),
    ),
  )
  const [search, setSearch] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [formState, setFormState] = useState({ col1: '', col2: '', col3: '' })

  const rows = rowsByKind[kind] || []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) =>
      [r.col1, r.col2, r.col3].some((val) => String(val).toLowerCase().includes(q)),
    )
  }, [rows, search])

  const toggleStatus = (id) => {
    setRowsByKind((prev) => ({
      ...prev,
      [kind]: (prev[kind] || []).map((row) =>
        row.id === id ? { ...row, active: !row.active } : row,
      ),
    }))
    showToast(`${config.itemLabel} status updated.`)
  }

  const handleAddSubmit = (e) => {
    e.preventDefault()
    if (!formState.col1.trim()) {
      showToast(`Enter ${config.columns[0]}.`)
      return
    }
    const newRow = {
      id: Date.now(),
      col1: formState.col1.trim(),
      col2: formState.col2.trim() || 'Standard',
      col3: formState.col3.trim() || 'Active',
      active: true,
    }
    setRowsByKind((prev) => ({
      ...prev,
      [kind]: [newRow, ...(prev[kind] || [])],
    }))
    setFormState({ col1: '', col2: '', col3: '' })
    setIsAddOpen(false)
    showToast(`${config.itemLabel} created successfully.`)
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
            Home / Master / {config.title}
          </p>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
            {config.title}
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">{config.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-semibold btn-brand cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add {config.itemLabel}</span>
        </button>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}...`}
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
            />
          </div>
          <span className="text-xs text-inkMuted tabular-nums">
            Showing {filtered.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6 w-28">Status</th>
                <th className="py-3 px-4">{config.columns[0]}</th>
                <th className="py-3 px-4">{config.columns[1]}</th>
                <th className="py-3 px-6">{config.columns[2]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[13px]">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-subtle/40 transition-colors">
                  <td className="py-3.5 px-6">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={row.active}
                      aria-label={`Toggle ${row.col1}`}
                      onClick={() => toggleStatus(row.id)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        row.active ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          row.active ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-inkPrimary">{row.col1}</td>
                  <td className="py-3.5 px-4 text-inkSecondary">{row.col2}</td>
                  <td className="py-3.5 px-6 text-inkSecondary tabular-nums">{row.col3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-[2px] p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-borderDefault rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
              <h3 className="text-[15px] font-bold text-inkPrimary">Add {config.itemLabel}</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded-lg text-inkMuted hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  {config.columns[0]}
                </label>
                <input
                  type="text"
                  value={formState.col1}
                  onChange={(e) => setFormState((s) => ({ ...s, col1: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  {config.columns[1]}
                </label>
                <input
                  type="text"
                  value={formState.col2}
                  onChange={(e) => setFormState((s) => ({ ...s, col2: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1">
                  {config.columns[2]}
                </label>
                <input
                  type="text"
                  value={formState.col3}
                  onChange={(e) => setFormState((s) => ({ ...s, col3: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold btn-brand cursor-pointer"
                >
                  Save {config.itemLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
