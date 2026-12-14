import { LogOut } from 'lucide-react'
import { useTenant } from '../../../tenants/TenantProvider'

/**
 * Sticky Nyro-themed KYC Header ("Complete Your KYC" + Sign Out).
 */
export default function KycHeader({ userName, onLogout }) {
  const { tenant } = useTenant()

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--nyro-surface)',
        borderColor: 'var(--nyro-border)',
      }}
    >
      <div
        className="h-1 w-full"
        style={{
          background: 'linear-gradient(90deg, #0F1E3D 0%, var(--nyro-primary) 55%, var(--nyro-accent) 100%)',
        }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-xs"
            style={{
              backgroundColor: 'var(--nyro-elevated)',
              borderColor: 'var(--nyro-border)',
            }}
          >
            <svg className="w-5 h-5" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
              <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
              <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" className="dark:fill-[#4E76E6]" />
              <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1
                className="text-base sm:text-lg font-bold tracking-tight truncate"
                style={{ color: 'var(--nyro-text-primary)' }}
              >
                Complete Your KYC
              </h1>
              <span
                className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md border"
                style={{
                  borderColor: 'var(--nyro-border)',
                  color: 'var(--nyro-text-muted)',
                  backgroundColor: 'var(--nyro-elevated)',
                }}
              >
                {tenant?.shortName || 'NYRO'} Compliance
              </span>
            </div>
            {userName && (
              <p className="text-xs truncate" style={{ color: 'var(--nyro-text-muted)' }}>
                Applicant: {userName}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer hover:opacity-90"
          style={{
            borderColor: 'var(--nyro-danger)',
            color: 'var(--nyro-danger)',
            backgroundColor: 'transparent',
          }}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  )
}
