import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import { adminPortalService } from '../../../services/admin/adminPortalService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

const REGISTRY_CONFIGS = {
  'api-manager': {
    title: 'API Manager',
    subtitle: 'Manage upstream payout, collection, and KYC verification endpoints.',
    itemLabel: 'API Endpoint',
    columns: ['Integration Name', 'Base Endpoint', 'Mode'],
  },
  'sms-master': {
    title: 'SMS Master',
    subtitle: 'Configure OTP and transactional DLT SMS templates & sender IDs.',
    itemLabel: 'SMS Template',
    columns: ['Template Name', 'Sender ID', 'DLT Template ID'],
  },
  'bank-account': {
    title: 'Bank Account',
    subtitle: 'Company pool and settlement collection bank accounts.',
    itemLabel: 'Bank Account',
    columns: ['Bank & Branch', 'Account Number', 'IFSC Code'],
  },
  'provider-master': {
    title: 'Provider Master',
    subtitle: 'Control active banking aggregators and biller service providers.',
    itemLabel: 'Provider',
    columns: ['Provider Name', 'Service Line', 'Routing Priority'],
  },
  'portal-master': {
    title: 'Portal Master',
    subtitle: 'White-label portal domains, tenant configurations, and maintenance flags.',
    itemLabel: 'Portal Tenant',
    columns: ['Portal Name', 'Tenant Domain', 'Environment'],
  },
}

/**
 * Parameterized Admin Master registry view for Scheme, API, SMS, Bank, Provider, and Portal masters.
 */
export default function AdminMasterRegistryPage({ kind = 'api-manager' }) {
  const { showToast } = useToast()
  const config = REGISTRY_CONFIGS[kind] || REGISTRY_CONFIGS['api-manager']

  const [rowsByKind, setRowsByKind] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [formState, setFormState] = useState({ col1: '', col2: '', col3: '' })

  useEffect(() => {
    let active = true
    setLoading(true)
    adminPortalService
      .getMasterRegistry(kind)
      .then((list) => {
        if (!active) return
        setRowsByKind((prev) => ({
          ...prev,
          [kind]: Array.isArray(list) ? list : [],
        }))
      })
      .catch(() => {
        if (active) {
          setRowsByKind((prev) => ({ ...prev, [kind]: [] }))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [kind])

  const rows = rowsByKind[kind] || []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) =>
      [r.col1, r.col2, r.col3].some((val) => String(val).toLowerCase().includes(q)),
    )
  }, [rows, search])

  const toggleStatus = async (id) => {
    const target = rows.find((r) => r.id === id)
    if (!target) return
    const nextActive = !target.active
    try {
      await adminPortalService.toggleMasterRegistryItem(kind, id, nextActive)
      setRowsByKind((prev) => ({
        ...prev,
        [kind]: (prev[kind] || []).map((row) =>
          row.id === id ? { ...row, active: nextActive } : row,
        ),
      }))
      showToast(`${config.itemLabel} status updated.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, `Failed to update ${config.itemLabel} status.`))
    }
  }

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    if (!formState.col1.trim()) {
      showToast(`Enter ${config.columns[0]}.`)
      return
    }
    const payload = {
      col1: formState.col1.trim(),
      col2: formState.col2.trim() || 'Standard',
      col3: formState.col3.trim() || 'Active',
    }
    try {
      const created = await adminPortalService.createMasterRegistryItem(kind, payload)
      const newRow = {
        id: created?.id ?? Date.now(),
        col1: created?.col1 ?? payload.col1,
        col2: created?.col2 ?? payload.col2,
        col3: created?.col3 ?? payload.col3,
        active: created?.active ?? true,
      }
      setRowsByKind((prev) => ({
        ...prev,
        [kind]: [newRow, ...(prev[kind] || [])],
      }))
      setFormState({ col1: '', col2: '', col3: '' })
      setIsAddOpen(false)
      showToast(`${config.itemLabel} created successfully.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, `Failed to create ${config.itemLabel}.`))
    }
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
              {loading && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-inkMuted">
                    Loading {config.title.toLowerCase()} records...
                  </td>
                </tr>
              )}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-inkMuted">
                    No {config.title.toLowerCase()} records configured on backend yet.
                  </td>
                </tr>
              )}

              {!loading && filtered.map((row) => (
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
