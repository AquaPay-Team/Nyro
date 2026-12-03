import { Layers } from 'lucide-react'

const SCHEME_SLABS = [
  {
    rail: 'AePS',
    title: 'Aadhaar Enabled Payment System',
    rows: [
      { slab: '₹500 – ₹999', commission: '0.25% (Max ₹2.50)', surcharge: '₹0.00' },
      { slab: '₹1,000 – ₹2,999', commission: '₹4.50 Flat', surcharge: '₹0.00' },
      { slab: '₹3,000 – ₹10,000', commission: '₹10.00 Flat', surcharge: '₹0.00' },
    ],
  },
  {
    rail: 'DMT',
    title: 'Domestic Money Transfer',
    rows: [
      { slab: '₹100 – ₹1,000', commission: '₹2.00', surcharge: '₹10.00 Flat' },
      { slab: '₹1,001 – ₹5,000', commission: '0.18%', surcharge: '0.85%' },
      { slab: '₹5,001 – ₹25,000', commission: '0.22%', surcharge: '0.90%' },
    ],
  },
  {
    rail: 'BBPS',
    title: 'Bharat Bill Payment System',
    rows: [
      { slab: 'Electricity / Gas', commission: '₹1.50 – ₹3.50', surcharge: '₹0.00' },
      { slab: 'Broadband / Postpaid', commission: '0.40%', surcharge: '₹0.00' },
      { slab: 'FASTag Recharge', commission: '0.30%', surcharge: '₹0.00' },
    ],
  },
]

/**
 * Tab 2 (Admin only): Commercial Commission & Surcharge Slabs.
 */
export default function SchemesTab() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {SCHEME_SLABS.map((scheme) => (
        <div
          key={scheme.rail}
          className="rounded-2xl border border-borderDefault bg-surface p-5 space-y-4 shadow-2xs"
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-borderSubtle">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brandTint text-brand flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-inkPrimary">{scheme.rail}</h3>
                <p className="text-[11px] text-inkMuted">{scheme.title}</p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
              Active Scheme
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 text-[11px] font-semibold text-inkMuted pb-1 border-b border-borderSubtle">
              <span>Slab</span>
              <span className="text-right">Commission</span>
              <span className="text-right">Surcharge</span>
            </div>
            {scheme.rows.map((row) => (
              <div key={row.slab} className="grid grid-cols-3 items-center py-1 text-inkSecondary">
                <span className="font-medium text-inkPrimary">{row.slab}</span>
                <span className="text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {row.commission}
                </span>
                <span className="text-right tabular-nums">{row.surcharge}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
