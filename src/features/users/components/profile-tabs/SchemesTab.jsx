import { useEffect, useState } from 'react'
import { Layers, Loader2 } from 'lucide-react'
import { adminPortalService } from '../../../../services/admin/adminPortalService'

/**
 * Tab 2 (Admin only): Commercial Commission & Surcharge Slabs fetched dynamically from backend.
 */
export default function SchemesTab() {
  const [schemes, setSchemes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    adminPortalService
      .getSchemes()
      .then((res) => {
        if (!active) return
        setSchemes(Array.isArray(res?.schemes) ? res.schemes : [])
      })
      .catch(() => {
        if (active) setSchemes([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="rounded-2xl border border-borderDefault bg-surface p-8 flex items-center justify-center gap-2 text-xs text-inkMuted">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        <span>Loading commission schemes...</span>
      </div>
    )
  }

  if (schemes.length === 0) {
    return (
      <div className="rounded-2xl border border-borderDefault bg-surface p-8 text-center space-y-1">
        <p className="text-sm font-bold text-inkPrimary">No Commission Schemes Assigned</p>
        <p className="text-xs text-inkMuted">
          Partner commission and surcharge slabs will appear here once configured on the backend.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {schemes.map((scheme) => {
        const rows = Array.isArray(scheme.rows) ? scheme.rows : []
        return (
          <div
            key={scheme.id || scheme.rail || scheme.name}
            className="rounded-2xl border border-borderDefault bg-surface p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-borderSubtle">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brandTint text-brand flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-inkPrimary">{scheme.rail || scheme.name}</h3>
                  <p className="text-[11px] text-inkMuted">{scheme.title || scheme.description || 'Partner Scheme'}</p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
                {scheme.status || 'Active Scheme'}
              </span>
            </div>

            {rows.length > 0 ? (
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-3 text-[11px] font-semibold text-inkMuted pb-1 border-b border-borderSubtle">
                  <span>Slab</span>
                  <span className="text-right">Commission</span>
                  <span className="text-right">Surcharge</span>
                </div>
                {rows.map((row) => (
                  <div key={row.slab} className="grid grid-cols-3 items-center py-1 text-inkSecondary">
                    <span className="font-medium text-inkPrimary">{row.slab}</span>
                    <span className="text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {row.commission}
                    </span>
                    <span className="text-right tabular-nums">{row.surcharge}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-inkMuted">No slab rules defined yet.</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
