import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { useToast } from '../../hooks/useToast'
import { ROLE_LIST } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'
import { PATHS } from '../../routes/paths'

/**
 * User Settings Page (/user/settings) — always accessible with requireKyc=false.
 */
export default function SettingsPage() {
  const { role, kycStatus, updateUser, updateKycStatus, verifySession } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const navigate = useNavigate()

  return (
    <section className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight">
            Account Settings
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            Manage workspace preferences, session sync, and portal access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(PATHS.USER_DASHBOARD)}
          className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>

      {/* Appearance & Session */}
      <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-borderSubtle">
          <div>
            <h2 className="text-[15px] font-bold text-inkPrimary">Theme Appearance</h2>
            <p className="text-xs text-inkMuted mt-0.5">
              Switch between NYRO Alabaster Light and Midnight Navy Dark mode.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleTheme()}
            className="px-4 py-2 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
          >
            {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-bold text-inkPrimary">Session Sync</h2>
            <p className="text-xs text-inkMuted mt-0.5">
              Active Role: <strong>{role}</strong> · KYC: <strong>{kycStatus}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await verifySession(true)
              showToast('Session state refreshed')
            }}
            className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
          >
            Verify Session (/auth/me)
          </button>
        </div>
      </div>

      {/* Dev Simulation Controls for Testing 8-Tier RBAC & KYC Gate */}
      {import.meta.env.DEV && (
        <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-[15px] font-bold text-inkPrimary">
              Role &amp; KYC Gate Simulator (Dev Only)
            </h2>
            <p className="text-xs text-inkMuted mt-0.5">
              Test /admin/* vs /user/* portals, downline Roles navigation, and KYC redirects live.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {ROLE_LIST.map((r) => (
              <button
                key={r.slug}
                type="button"
                onClick={() => {
                  updateUser({ role: r.slug })
                  showToast(`Switched active role to ${r.name} (${r.slug})`)
                  navigate(r.slug === 'AD' ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD)
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                  role === r.slug
                    ? 'bg-[#243C88] text-white border-[#243C88]'
                    : 'bg-subtle text-inkSecondary border-borderDefault hover:text-inkPrimary'
                }`}
              >
                {r.slug} · {r.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-borderSubtle">
            {[KYC_STATUSES.APPROVED, KYC_STATUSES.UNDER_REVIEW, KYC_STATUSES.NOT_SUBMITTED, KYC_STATUSES.REJECTED].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    updateKycStatus(
                      st,
                      st === KYC_STATUSES.REJECTED
                        ? 'Aadhaar photo was blurred. Please upload clear front/back images.'
                        : ''
                    )
                    showToast(`KYC status set to ${st}`)
                    if (st === KYC_STATUSES.NOT_SUBMITTED || st === KYC_STATUSES.REJECTED) {
                      navigate(PATHS.KYC)
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer uppercase"
                >
                  KYC: {st.replace('_', ' ')}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </section>
  )
}
