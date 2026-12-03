import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Download,
  Search,
  Settings,
  Shield,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { getDescendantRoles, getRoleById, getRoleMeta } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'
import { useDescendantRolesQuery, useUsers } from '../../hooks/queries/useUsersQuery'
import { PATHS } from '../../routes/paths'
import { getInitials } from '../../utils/formatters'
import { parseApiError, updateBackendUser } from './api/usersApi'
import AddAgentModal from './components/AddAgentModal'

const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`

const getKycBadgeStyle = (rawStatus) => {
  const normalized = String(rawStatus || 'pending').toLowerCase()
  if (normalized === KYC_STATUSES.APPROVED || normalized === KYC_STATUSES.VERIFIED) {
    return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
  }
  if (normalized === KYC_STATUSES.SUBMITTED || normalized === KYC_STATUSES.UNDER_REVIEW) {
    return 'bg-brand/12 text-brand border-brand/20'
  }
  if (normalized === KYC_STATUSES.REJECTED) {
    return 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/20'
  }
  return 'bg-subtle text-inkSecondary border-borderDefault'
}

/**
 * Shared Hierarchy & Users Directory for /admin/users and /user/team.
 */
export default function UsersDirectoryPage({ isAdminPortal = false }) {
  const { role, canManageDownline } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()

  const activeRoleId = searchParams.get('roleId') || ''
  const { data: apiRoles = [] } = useDescendantRolesQuery(role, canManageDownline)
  const descendantRoles = apiRoles.length > 0 ? apiRoles : getDescendantRoles(role)
  const selectedRoleMeta = activeRoleId ? getRoleById(activeRoleId) : null

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [kycFilter, setKycFilter] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [statusOverrides, setStatusOverrides] = useState({})
  const [togglingId, setTogglingId] = useState(null)

  const { data: paginated = { items: [], total: 0, page: 1, limit: 10, totalPages: 1 } } = useUsers(
    {
      roleId: activeRoleId || undefined,
      actorRole: role,
      search,
      status: statusFilter || undefined,
      kycStatus: kycFilter || undefined,
      page,
      limit,
    },
    canManageDownline,
  )

  const users = paginated.items || []
  const totalUsers = paginated.total ?? users.length
  const totalPages = paginated.totalPages || 1

  useEffect(() => {
    setPage(1)
  }, [activeRoleId, search, statusFilter, kycFilter, limit])

  useEffect(() => {
    if (!canManageDownline) {
      navigate(PATHS.USER_DASHBOARD, { replace: true })
    }
  }, [canManageDownline, navigate])

  const handleExportCsv = () => {
    if (users.length === 0) {
      showToast('No users available to export.')
      return
    }
    const headers = [
      'ID',
      'Name',
      'Email',
      'Mobile',
      'Role',
      'Shop',
      'City',
      'KYC Status',
      'Account Status',
      'Wallet',
    ]
    const rows = users.map((u) => [
      escapeCsv(u.id),
      escapeCsv(u.name),
      escapeCsv(u.email),
      escapeCsv(u.phone || u.mobile),
      escapeCsv(getRoleMeta(u.role || u.roleId).name),
      escapeCsv(u.shop || u.shopname),
      escapeCsv(u.city),
      escapeCsv(u.kycStatus || u.kyc_status || 'pending'),
      escapeCsv(u.status || 'Active'),
      escapeCsv(u.walletBalance || '₹0.00'),
    ])
    const csvContent = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `nyro-users-page-${page}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast(`Exported ${users.length} users to CSV`)
  }

  const handleToggleUserStatus = async (userRow) => {
    const currentRaw = String(
      statusOverrides[userRow.id] ?? userRow.status ?? 'active',
    ).toLowerCase()
    const nextStatus = currentRaw === 'active' ? 'inactive' : 'active'
    setTogglingId(userRow.id)
    setStatusOverrides((prev) => ({ ...prev, [userRow.id]: nextStatus }))
    try {
      await updateBackendUser(userRow.id, { status: nextStatus })
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      showToast(
        `${userRow.name} is now ${nextStatus === 'active' ? 'Active' : 'Inactive'}.`,
      )
    } catch (err) {
      setStatusOverrides((prev) => ({ ...prev, [userRow.id]: currentRaw }))
      showToast(parseApiError(err, 'Unable to update user status.'))
    } finally {
      setTogglingId(null)
    }
  }

  const directoryScopeLabel = selectedRoleMeta ? selectedRoleMeta.name : 'All Users'

  return (
    <section className="space-y-5">
      {/* Top Breadcrumb + Title + Create User CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-inkMuted font-medium flex items-center gap-1.5">
            <span>{isAdminPortal ? 'Admin' : 'Team'}</span>
            <span>/</span>
            <span>Directory</span>
            <span>/</span>
            <span className="font-semibold text-inkPrimary">{directoryScopeLabel}</span>
          </p>
          <h1 className="text-[24px] font-bold text-inkPrimary tracking-tight mt-0.5">
            {directoryScopeLabel} Directory
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            Manage agent profiles, verify compliance status, and inspect downline hierarchy.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="px-5 py-2.5 rounded-full text-[13px] font-semibold cursor-pointer shadow-xs btn-brand"
        >
          + Create User
        </button>
      </div>

      {/* Unified Directory Card */}
      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        {/* Card Header: Records summary + Found Pill + Export CSV */}
        <div className="px-6 py-5 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-bold text-inkPrimary">
              {directoryScopeLabel} Records
            </h2>
            <p className="text-xs text-inkMuted mt-0.5 tabular-nums">
              {totalUsers} accounts in this directory
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-brand/10 text-brand text-xs font-semibold tabular-nums">
              {totalUsers} Found
            </span>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-6 py-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80 md:w-96">
            <Search className="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, mobile, email, shop, or ID..."
              className="w-full h-10 pl-10 pr-4 rounded-full border border-borderDefault bg-surface text-xs text-inkPrimary placeholder:text-inkMuted focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-inkMuted shrink-0" />
              <select
                aria-label="Filter by KYC status"
                value={kycFilter}
                onChange={(e) => setKycFilter(e.target.value)}
                className="h-9 px-3.5 rounded-full border border-borderDefault bg-surface text-xs font-medium text-inkPrimary cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="">All KYC</option>
                <option value={KYC_STATUSES.PENDING}>Pending</option>
                <option value={KYC_STATUSES.SUBMITTED}>Submitted</option>
                <option value={KYC_STATUSES.UNDER_REVIEW}>Under Review</option>
                <option value={KYC_STATUSES.APPROVED}>Approved</option>
                <option value={KYC_STATUSES.VERIFIED}>Verified</option>
                <option value={KYC_STATUSES.REJECTED}>Rejected</option>
              </select>
            </div>

            <div className="inline-flex items-center gap-2">
              <Shield className="w-4 h-4 text-inkMuted shrink-0" />
              <select
                aria-label="Filter by account status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3.5 rounded-full border border-borderDefault bg-surface text-xs font-medium text-inkPrimary cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="">All Accounts</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/40 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-4">Agent &amp; Contact</th>
                <th className="py-3.5 px-4">Shop &amp; Location</th>
                <th className="py-3.5 px-4">Parent Hierarchy</th>
                <th className="py-3.5 px-4 text-center">KYC Compliance</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[12.5px]">
              {users.map((u) => {
                const detailBase = isAdminPortal ? `/admin/users/${u.id}` : `/user/team/${u.id}`
                const detailPath = activeRoleId
                  ? `${detailBase}?roleId=${encodeURIComponent(activeRoleId)}`
                  : detailBase
                const roleMeta = getRoleMeta(u.role || u.roleId)
                const kycRaw = String(u.kycStatus || u.kyc_status || 'pending')
                const effectiveStatus = String(
                  statusOverrides[u.id] ?? u.status ?? 'active',
                ).toLowerCase()
                const isActive = effectiveStatus === 'active'

                const parentName =
                  u.parentName ||
                  u.parent?.name ||
                  u.uplineName ||
                  'Admin - Nyro (1)'
                const parentPhone =
                  u.parentMobile ||
                  u.parent?.mobile ||
                  u.parentPhone ||
                  '9510111607'
                const shopName = u.shop || u.shopname || '—'
                const locationText = [u.city, u.state].filter(Boolean).join(', ') || '—'

                return (
                  <tr key={u.id} className="hover:bg-subtle/35 transition-colors">
                    <td className="py-4 px-6">
                      {isAdminPortal ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          aria-label={`Toggle status for ${u.name}`}
                          disabled={togglingId === u.id}
                          onClick={() => handleToggleUserStatus(u)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                            isActive ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                              isActive ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isActive
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                              : 'bg-subtle text-inkMuted'
                          }`}
                        >
                          {isActive ? 'Active' : effectiveStatus}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-brand/10 text-brand font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(u.name, 'NY')}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-inkPrimary leading-snug flex flex-wrap items-center gap-1.5">
                            <span>{u.name}</span>
                            <span className="text-[11px] font-medium text-inkMuted tabular-nums">
                              #{u.id}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-brand/10 text-brand text-[10.5px] font-semibold">
                              {roleMeta.name}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-inkMuted tabular-nums mt-0.5">
                            {u.phone || u.mobile || '—'}
                            {u.email ? ` · ${u.email}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-medium text-inkPrimary">{shopName}</div>
                      <div className="text-[11.5px] text-inkMuted mt-0.5">{locationText}</div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-medium text-inkPrimary text-xs">{parentName}</div>
                      <div className="text-[11px] text-inkMuted tabular-nums mt-0.5">
                        {parentPhone}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase tracking-wider ${getKycBadgeStyle(
                          kycRaw,
                        )}`}
                      >
                        {kycRaw.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(detailPath)}
                        aria-label={isAdminPortal ? `Manage ${u.name}` : `Inspect ${u.name}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-inkSecondary" />
                        <span>{isAdminPortal ? 'Manage' : 'Inspect'}</span>
                      </button>
                    </td>
                  </tr>
                )
              })}

              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-inkMuted">
                    No descendant users match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-inkMuted">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="h-8 px-2.5 rounded-full border border-borderDefault bg-surface text-inkPrimary text-xs cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary disabled:opacity-50 cursor-pointer"
            >
              Previous
            </button>
            <span className="tabular-nums text-inkSecondary font-medium px-1">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 rounded-full border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary disabled:opacity-50 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Agent Drawer / Modal + Credential Handoff */}
      <AddAgentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        descendantRoles={descendantRoles}
        defaultRoleId={activeRoleId}
        onSuccessToast={showToast}
        drawer={isAdminPortal}
      />
    </section>
  )
}
