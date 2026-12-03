import { Fingerprint, Laptop, Smartphone } from 'lucide-react'

/**
 * Tab 7 (Admin only): Bound Device Types & Biometric RD Service Status.
 */
export default function DeviceMappingTab({ profile }) {
  const devices = [
    {
      name: 'Primary Web Terminal',
      identifier: `WEB-DESK-${profile?.id || '001'}`,
      status: 'Bound · Trusted',
      icon: Laptop,
    },
    {
      name: 'Mobile POS / Field App',
      identifier: `ANDROID-POS-${profile?.id || '001'}`,
      status: 'Active',
      icon: Smartphone,
    },
    {
      name: 'Biometric RD Service (Mantra / Morpho)',
      identifier: 'UIDAI L1 Certified RD Service',
      status: 'Connected · Ready',
      icon: Fingerprint,
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {devices.map((dev) => {
        const Icon = dev.icon
        return (
          <div
            key={dev.name}
            className="rounded-2xl border border-borderDefault bg-subtle/60 p-5 space-y-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-brandTint text-brand flex items-center justify-center">
              <Icon className="w-4 h-4" />
            </div>
            <div className="text-sm font-bold text-inkPrimary">{dev.name}</div>
            <div className="text-xs font-mono text-inkMuted">{dev.identifier}</div>
            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {dev.status}
            </div>
          </div>
        )
      })}
    </div>
  )
}
