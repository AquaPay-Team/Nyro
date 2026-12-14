import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  FileCheck2,
  GitBranch,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Shield,
  Smartphone,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import { getRoleMeta } from '../../../constants/roles'
import { PATHS } from '../../../routes/paths'
import {
  fetchBackendUserById,
  getAdminKycDetailsByUserId,
  getCurrentUser,
  getKycStatus,
  parseApiError,
} from '../api/usersApi'
import {
  DeviceMappingTab,
  KycUploadTab,
  ParentMappingTab,
  PasswordUpdateForm,
  ProfileDetailsTab,
  SchemesTab,
  SecurityTab,
  UserProfileHeader,
  WalletLockTab,
} from '../components/profile-tabs'

const ADMIN_TABS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'schemes', label: 'Schemes', icon: Layers },
  { key: 'security', label: 'Security', icon: Shield },
  { key: 'kyc', label: 'KYC', icon: FileCheck2 },
  { key: 'wallet-lock', label: 'Wallet Lock', icon: Lock },
  { key: 'parent-mapping', label: 'Parent Mapping', icon: GitBranch },
  { key: 'device-mapping', label: 'Device Mapping', icon: Smartphone },
]

const USER_TABS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'security', label: 'Security', icon: Shield },
]

/**
 * Profile & User Inspection Console.
 * Uses Nyro's ProfilePage 2-column passport + tabbed card layout while preserving
 * all 7 Admin management tabs (`role_id === 1`) and 2 restricted tabs for normal users.
 */
export default function UserProfile({ targetUserId }) {
  const params = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user: authenticatedUser, updateUser } = useAuth()

  const id = targetUserId || params.id
  const admin =
    Number(authenticatedUser?.role_id || getRoleMeta(authenticatedUser?.role)?.id) === 1
  const ownProfile = !id || String(authenticatedUser?.id) === String(id)

  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')

  const [kycData, setKycData] = useState(null)
  const [kycLoading, setKycLoading] = useState(false)
  const [kycError, setKycError] = useState('')

  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const tabRefs = useRef({})

  const tabs = useMemo(() => (admin ? ADMIN_TABS : USER_TABS), [admin])
  const allowedTabKeys = useMemo(() => tabs.map((t) => t.key), [tabs])

  const requestedTab = searchParams.get('tab') || 'profile'
  const activeTab = allowedTabKeys.includes(requestedTab) ? requestedTab : 'profile'

  useEffect(() => {
    const rawTab = searchParams.get('tab')
    if (rawTab && !allowedTabKeys.includes(rawTab)) {
      const next = new URLSearchParams(searchParams)
      next.set('tab', 'profile')
      setSearchParams(next, { replace: true })
    }
  }, [allowedTabKeys, searchParams, setSearchParams])

  const handleTabChange = useCallback(
    (tabKey) => {
      if (!allowedTabKeys.includes(tabKey)) return
      const next = new URLSearchParams(searchParams)
      next.set('tab', tabKey)
      setSearchParams(next, { replace: true })
    },
    [allowedTabKeys, searchParams, setSearchParams],
  )

  const handleTabKeyDown = (e, index) => {
    let nextIndex = index
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') nextIndex = 0
    else if (e.key === 'End') nextIndex = tabs.length - 1
    else return

    e.preventDefault()
    const nextTab = tabs[nextIndex]
    handleTabChange(nextTab.key)
    tabRefs.current[nextTab.key]?.focus()
  }

  const backPath = useMemo(() => {
    if (ownProfile) return null
    const roleFilter = searchParams.get('roleId')
    const base = admin ? PATHS.ADMIN_USERS : PATHS.USER_TEAM
    return roleFilter ? `${base}?roleId=${encodeURIComponent(roleFilter)}` : base
  }, [admin, ownProfile, searchParams])

  const loadProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError('')
    try {
      const data = id ? await fetchBackendUserById(id) : (await getCurrentUser()) || authenticatedUser
      setProfile(data)
      return data
    } catch (err) {
      const { message } = parseApiError(err, 'Could not load this profile.')
      setProfileError(message)
      return null
    } finally {
      setProfileLoading(false)
    }
  }, [authenticatedUser, id])

  const loadKycDetails = useCallback(async () => {
    if (!admin && !ownProfile) return
    setKycLoading(true)
    setKycError('')
    try {
      if (admin && !ownProfile && id) {
        const dossier = await getAdminKycDetailsByUserId(id)
        setKycData(dossier)
      } else {
        const selfKyc = await getKycStatus()
        setKycData(selfKyc)
      }
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to load KYC details.')
      setKycError(message)
    } finally {
      setKycLoading(false)
    }
  }, [admin, id, ownProfile])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  useEffect(() => {
    loadKycDetails()
  }, [loadKycDetails])

  const targetRoleId = Number(profile?.role_id || getRoleMeta(profile?.role)?.id || 0)
  const canResetTargetPassword = admin && !ownProfile && targetRoleId !== 1

  const handleProfileSaved = async () => {
    const fresh = await loadProfile()
    if (fresh && ownProfile) {
      updateUser({
        name: fresh.name,
        email: fresh.email,
        phone: fresh.phone,
        shop: fresh.shop_name || fresh.shop,
      })
    }
  }

  const handleKycDecisionComplete = () => {
    loadKycDetails()
    loadProfile()
  }

  if (profileLoading) {
    return (
      <div className="max-w-5xl mx-auto py-12 px-4 flex flex-col items-center justify-center text-inkMuted gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-brand" />
        <p className="text-sm font-medium">Loading profile…</p>
      </div>
    )
  }

  if (profileError || !profile) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div
          role="alert"
          className="bg-surface border border-rose-500/30 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-inkPrimary">Could not load this profile.</h2>
              {profileError && profileError !== 'Could not load this profile.' && (
                <p className="text-xs text-inkMuted mt-1">{profileError}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={loadProfile}
            className="px-4 py-2 rounded-lg btn-brand text-xs font-semibold cursor-pointer self-start sm:self-auto"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const roleMeta = getRoleMeta(profile)

  return (
    <div className="space-y-6">
      {/* Top Header matching ProfilePage */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="mb-1.5 flex items-center gap-1.5 text-xs text-inkMuted font-medium"
          >
            <span>{admin ? 'Admin' : 'Portal'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-inkPrimary">Profile page</span>
          </nav>
          <h1 className="m-0 text-[24px] font-bold text-inkPrimary tracking-tight">
            Profile page
          </h1>
          <p className="m-0 mt-0.5 text-[13px] text-inkMuted">
            {roleMeta.name} account &amp; verification settings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile?.id && (
            <span className="rounded-full border border-borderDefault bg-surface px-3 py-1 font-mono text-xs text-inkMuted tabular-nums">
              ID: #{profile.id}
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              navigate(backPath || (admin ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD))
            }
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle px-4 text-xs font-semibold text-inkPrimary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backPath ? 'Directory' : 'Dashboard'}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Passport + Card Layout matching ProfilePage */}
      <div className="grid gap-6 lg:grid-cols-[310px_minmax(0,1fr)]">
        <UserProfileHeader
          profile={profile}
          kycData={kycData}
          admin={admin}
          onViewVerifyKyc={() => handleTabChange('kyc')}
        />

        <section className="self-start rounded-2xl border border-borderDefault bg-surface shadow-xs overflow-hidden">
          {/* Underline Tab Bar inside the card */}
          <div className="border-b border-borderSubtle px-5 overflow-x-auto">
            <div
              role="tablist"
              aria-label="User profile sections"
              className="flex items-center gap-6 min-w-max"
            >
              {tabs.map((tab, index) => {
                const Icon = tab.icon
                const selected = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[tab.key] = el
                    }}
                    id={`profile-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`profile-panel-${tab.key}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => handleTabChange(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`relative flex h-14 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px] font-semibold whitespace-nowrap after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 transition-colors ${
                      selected
                        ? 'text-inkPrimary after:bg-brand'
                        : 'text-inkMuted after:bg-transparent hover:text-inkPrimary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tab Panel Content inside the white surface card */}
          <div
            id={`profile-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`profile-tab-${activeTab}`}
            className="p-5 sm:p-6"
          >
            {activeTab === 'profile' && (
              <ProfileDetailsTab
                userId={profile.id}
                profile={profile}
                kycData={kycData}
                admin={admin}
                onSaved={handleProfileSaved}
              />
            )}

            {activeTab === 'schemes' && admin && <SchemesTab />}

            {activeTab === 'security' && (
              <SecurityTab
                profile={profile}
                admin={admin}
                ownProfile={ownProfile}
                onOpenResetDialog={() => setResetDialogOpen(true)}
              />
            )}

            {activeTab === 'kyc' && admin && (
              <KycUploadTab
                kycData={kycData}
                isLoading={kycLoading}
                error={kycError}
                onRetry={loadKycDetails}
                onDecisionComplete={handleKycDecisionComplete}
              />
            )}

            {activeTab === 'wallet-lock' && admin && (
              <WalletLockTab
                userId={profile.id}
                profile={profile}
                onUpdated={loadProfile}
              />
            )}

            {activeTab === 'parent-mapping' && admin && <ParentMappingTab profile={profile} />}

            {activeTab === 'device-mapping' && admin && <DeviceMappingTab profile={profile} />}
          </div>
        </section>
      </div>

      {/* Admin Reset User Password Dialog */}
      {resetDialogOpen && canResetTargetPassword && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setResetDialogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-password-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-borderDefault rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-borderSubtle flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="reset-password-dialog-title" className="text-sm font-semibold text-inkPrimary">
                    Reset Password for {profile.name}
                  </h2>
                  <p className="text-[11px] text-inkMuted">
                    Assign a new credential directly to this account.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetDialogOpen(false)}
                aria-label="Close dialog"
                className="p-1.5 rounded-lg text-inkMuted hover:text-inkPrimary hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              <PasswordUpdateForm
                targetUserId={profile.id}
                compact
                onSuccess={() => setResetDialogOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
