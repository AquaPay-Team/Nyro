import { Building2, Network } from 'lucide-react'

/**
 * Tab 6 (Admin only): Parent / Sponsor Hierarchy & Assigned Company Node.
 */
export default function ParentMappingTab({ profile }) {
  const parentName = profile?.parent_name || 'System Administrator'
  const companyName = profile?.company_name || 'Primary Node'

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
      <div className="rounded-2xl border border-borderDefault bg-subtle/60 p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-inkMuted">
          <Network className="w-4 h-4 text-brand" />
          <span>Parent / Sponsor Node</span>
        </div>
        <div className="text-base font-bold text-inkPrimary">{parentName}</div>
        <p className="text-xs text-inkMuted">
          Immediate upline hierarchy sponsor responsible for commercial supervision.
        </p>
      </div>

      <div className="rounded-2xl border border-borderDefault bg-subtle/60 p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-inkMuted">
          <Building2 className="w-4 h-4 text-brand" />
          <span>Assigned Company / Tenant Node</span>
        </div>
        <div className="text-base font-bold text-inkPrimary">{companyName}</div>
        <p className="text-xs text-inkMuted">
          Primary settlement entity &amp; white-label tenant routing assignment.
        </p>
      </div>
    </div>
  )
}
