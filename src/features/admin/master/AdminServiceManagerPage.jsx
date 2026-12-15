import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, Search, Settings2 } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import { adminPortalService } from '../../../services/admin/adminPortalService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

function formatUpdatedAt(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Admin Service Manager (/admin/master/service-manager).
 */
export default function AdminServiceManagerPage() {
  const { showToast } = useToast()
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [page, setPage] = useState(1)

  const loadServices = useCallback(
    async ({ sync = false } = {}) => {
      if (sync) {
        setSyncing(true)
      } else {
        setLoading(true)
      }
      setLoadError('')
      try {
        const list = await adminPortalService.getServices({ sync })
        setServices(Array.isArray(list) ? list : [])
        if (sync) {
          showToast('Portal services synced.')
        }
      } catch (err) {
        const message = sanitizeErrorMessage(err, 'Failed to load portal services.')
        setLoadError(message)
        if (sync) {
          showToast(message)
        } else {
          setServices([])
        }
      } finally {
        setLoading(false)
        setSyncing(false)
      }
    },
    [showToast],
  )

  useEffect(() => {
    loadServices({ sync: false })
  }, [loadServices])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return services.filter((s) => {
      if (typeFilter !== 'all' && String(s.type || 'service').toLowerCase() !== typeFilter) {
        return false
      }
      if (statusFilter === 'active' && !s.enabled) return false
      if (statusFilter === 'inactive' && s.enabled) return false
      if (!q) return true

      return [s.name, s.code, s.label, s.category, s.type, s.value]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    })
  }, [services, search, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * rowsPerPage
  const visibleRows = filtered.slice(startIndex, startIndex + rowsPerPage)
  const rangeStart = filtered.length === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(startIndex + rowsPerPage, filtered.length)

  const handleToggle = async (service) => {
    const nextState = !service.enabled
    try {
      const updated = await adminPortalService.toggleService(service.id, nextState)
      setServices((prev) =>
        prev.map((item) =>
          item.id === service.id
            ? {
                ...item,
                enabled: nextState,
                value:
                  updated?.value !== undefined
                    ? String(updated.value)
                    : item.type === 'qr'
                      ? item.value
                      : nextState
                        ? '1'
                        : '0',
              }
            : item,
        ),
      )
      showToast(`${service.name} ${nextState ? 'enabled' : 'disabled'}.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, `Failed to update ${service.name}.`))
    }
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
            Control global rail availability, portal codes, and active payment gateways across Nyro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing || loading}
            onClick={() => loadServices({ sync: true })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-borderDefault hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Portal'}</span>
          </button>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-borderDefault text-xs font-semibold text-inkSecondary">
            <Settings2 className="w-3.5 h-3.5 text-brand" />
            <span>
              Active: {services.filter((s) => s.enabled).length} / {services.length}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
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

            <select
              aria-label="Filter by service type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="service">Services</option>
              {services.some((s) => String(s.type || '').toLowerCase() === 'qr') && (
                <option value="qr">QR Config</option>
              )}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs font-semibold text-inkPrimary cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active (1)</option>
              <option value="inactive">Inactive (0)</option>
            </select>
          </div>

          <span className="text-xs text-inkMuted tabular-nums">
            Showing {filtered.length} services
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6 w-24">Status</th>
                <th className="py-3 px-4 w-16">ID</th>
                <th className="py-3 px-4">Service Details</th>
                <th className="py-3 px-4">Code / Label</th>
                <th className="py-3 px-4">Type &amp; Value</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-6 text-right">Updated</th>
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
                  <td className="py-3 px-4 text-xs font-mono text-inkMuted tabular-nums">
                    #{service.id}
                  </td>
                  <td className="py-3 px-4 font-semibold text-inkPrimary">{service.name}</td>
                  <td className="py-3 px-4">
                    <div className="space-y-0.5">
                      {service.code ? (
                        <div className="font-mono text-[11.5px] font-semibold text-inkPrimary">
                          {service.code}
                        </div>
                      ) : null}
                      {service.label ? (
                        <div className="text-[11px] text-inkMuted">{service.label}</div>
                      ) : null}
                      {!service.code && !service.label && (
                        <span className="text-xs text-inkMuted">—</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-subtle text-[10.5px] font-semibold uppercase tracking-wide text-inkSecondary">
                        {service.type || 'service'}
                      </span>
                      <div className="font-mono text-[11px] text-inkMuted max-w-[200px] truncate" title={service.value}>
                        val: {service.value ?? (service.enabled ? '1' : '0')}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-subtle text-[11px] font-semibold text-inkSecondary">
                      {service.category}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-right text-[11.5px] text-inkMuted tabular-nums whitespace-nowrap">
                    {formatUpdatedAt(service.updatedAt)}
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-inkMuted">
                    Loading platform services...
                  </td>
                </tr>
              )}

              {!loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-inkMuted">
                    {loadError ? (
                      <div className="space-y-2">
                        <p className="font-semibold text-rose-600">{loadError}</p>
                        <button
                          type="button"
                          onClick={() => loadServices({ sync: false })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                      </div>
                    ) : services.length === 0 ? (
                      'No services configured yet.'
                    ) : (
                      'No services match your search filter.'
                    )}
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
