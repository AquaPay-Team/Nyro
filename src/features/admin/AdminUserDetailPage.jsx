import { useNavigate, useParams } from 'react-router-dom'
import { getRoleMeta } from '../../constants/roles'
import { useUserDetailQuery } from '../../hooks/queries/useUsersQuery'
import { PATHS } from '../../routes/paths'

/**
 * Inspect single user profile in Admin portal (/admin/users/:id).
 */
export default function AdminUserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: userDetail, isLoading } = useUserDetailQuery(id)

  if (isLoading) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center text-xs text-inkMuted">
        Loading user details...
      </div>
    )
  }

  if (!userDetail) {
    return (
      <div className="bg-surface border border-borderDefault rounded-2xl p-8 text-center space-y-3">
        <h2 className="text-base font-bold text-inkPrimary">User Not Found</h2>
        <button
          type="button"
          onClick={() => navigate(PATHS.ADMIN_USERS)}
          className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer btn-brand"
        >
          Back to Users Directory
        </button>
      </div>
    )
  }

  const roleInfo = getRoleMeta(userDetail.role || userDetail.roleId)

  return (
    <section className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight">
            {userDetail.name}
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            {roleInfo.name} ({roleInfo.slug}) · User #{userDetail.id}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(PATHS.ADMIN_USERS)}
          className="px-4 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
        >
          Back to Users
        </button>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
        <div className="p-3.5 rounded-xl bg-subtle/70 border border-borderSubtle">
          <span className="block text-[11px] text-inkMuted">Email</span>
          <strong className="text-inkPrimary">{userDetail.email}</strong>
        </div>
        <div className="p-3.5 rounded-xl bg-subtle/70 border border-borderSubtle">
          <span className="block text-[11px] text-inkMuted">Mobile</span>
          <strong className="text-inkPrimary tabular-nums">{userDetail.phone}</strong>
        </div>
        <div className="p-3.5 rounded-xl bg-subtle/70 border border-borderSubtle">
          <span className="block text-[11px] text-inkMuted">Shop / Location</span>
          <strong className="text-inkPrimary">
            {userDetail.shop} · {userDetail.city}, {userDetail.state}
          </strong>
        </div>
        <div className="p-3.5 rounded-xl bg-subtle/70 border border-borderSubtle">
          <span className="block text-[11px] text-inkMuted">Wallet Balance &amp; KYC</span>
          <strong className="text-inkPrimary tabular-nums">
            {userDetail.walletBalance} · {String(userDetail.kycStatus || 'pending').toUpperCase()}
          </strong>
        </div>
      </div>
    </section>
  )
}
