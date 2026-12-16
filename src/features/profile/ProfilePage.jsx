import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../../components/common/Icon'
import ErrorBoundary from '../../components/common/ErrorBoundary'
import ProfileSummary from './ProfileSummary'
import GeneralTab from './GeneralTab'
import SecurityTab from './SecurityTab'
import FormFooter from '../../components/forms/FormFooter'
import { sanitizeErrorMessage } from '../../utils/errorHandler'
import { useAuth } from '../../hooks/useAuth'
import { isBackendConfigured } from '../../core/http/apiClient'
import { getRoleMeta, isAdminRole } from '../../constants/roles'
import { KYC_STATUSES, isKycApproved, isKycRejected, normalizeKycStatus } from '../../constants/kycStatus'
import { PATHS } from '../../routes/paths'
import { userService } from '../../services/users/userService'
import { fetchBackendUserById, getCurrentUser, updateBackendUser } from '../users/api/usersApi'
import { isDigiPhoneAuthEnabled } from '../../services/auth/authService'

const buildInitial = (u = {}) => ({
  name: u?.name || '',
  email: u?.email || '',
  phone: u?.phone || u?.mobile || '',
  dob: u?.dob || '',
  shop: u?.shop || u?.shopname || '',
  street: u?.street || u?.address || '',
  city: u?.city || '',
  state: u?.state || '',
  pincode: u?.pincode || '',
  avatar: u?.avatar || null,
})

const tabs = [
  { id: 'general', label: 'General Profile', icon: 'user' },
  { id: 'security', label: 'Security & Password', icon: 'lock' },
]

const validate = (f) => {
  const e = {}
  if (!f.name?.trim()) e.name = 'Enter your full name'
  if (!/^\S+@\S+\.\S+$/.test(f.email || '')) e.email = 'Enter a valid email address'
  if (!/^\d{10}$/.test(f.phone || '')) e.phone = 'Enter a 10-digit mobile number'
  if (f.pincode && !/^\d{6}$/.test(f.pincode)) e.pincode = 'Pincode must be 6 digits'
  return e
}

const nowLabel = () =>
  'Today, ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }).toUpperCase()

export default function ProfilePage({ onBack }) {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user: authUser, updateUser } = useAuth()

  const inspectedId = params.id
  const isInspectingOther = Boolean(inspectedId && String(inspectedId) !== String(authUser?.id))

  const [inspectedUser, setInspectedUser] = useState(null)
  const [liveOwnUser, setLiveOwnUser] = useState(null)
  const [inspectLoading, setInspectLoading] = useState(Boolean(inspectedId))
  const [inspectError, setInspectError] = useState('')

  const user = inspectedId ? inspectedUser || {} : liveOwnUser || authUser || {}
  const adminAccount = isAdminRole(user)
  const isReadOnlyProfile = isInspectingOther || !isAdminRole(authUser)

  const [tab, setTab] = useState('general')
  const [saved, setSaved] = useState(() => buildInitial(user))
  const [form, setForm] = useState(() => buildInitial(user))
  const [errors, setErrors] = useState({})
  const [updated, setUpdated] = useState('Today, 09:30 AM')
  const [notice, setNotice] = useState('')

  // Hydrate own profile directly from DigiPhonePay member/transaction or GET /auth/me
  useEffect(() => {
    const useDigiPhoneProfile =
      authUser?.authProvider === 'digiphonepay' || isDigiPhoneAuthEnabled()
    if (inspectedId || (!isBackendConfigured() && !useDigiPhoneProfile)) return undefined
    let cancelled = false
    getCurrentUser()
      .then((fresh) => {
        if (cancelled || !fresh) return
        setLiveOwnUser(fresh)
        const initial = buildInitial(fresh)
        setSaved(initial)
        setForm(initial)
      })
      .catch(() => {
        // Retain auth context user if background fetch fails
      })
    return () => {
      cancelled = true
    }
  }, [inspectedId, authUser?.authProvider])

  useEffect(() => {
    if (!inspectedId) {
      setInspectedUser(null)
      setInspectLoading(false)
      setInspectError('')
      const source = liveOwnUser || authUser || {}
      const initial = buildInitial(source)
      setSaved(initial)
      setForm(initial)
      return
    }

    let cancelled = false
    setInspectLoading(true)
    setInspectError('')
    setTab('general')

    fetchBackendUserById(inspectedId)
      .then((data) => {
        if (cancelled) return
        setInspectedUser(data)
        const initial = buildInitial(data)
        setSaved(initial)
        setForm(initial)
      })
      .catch((err) => {
        if (cancelled) return
        setInspectError(sanitizeErrorMessage(err, 'Unable to load user profile.'))
      })
      .finally(() => {
        if (!cancelled) setInspectLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [inspectedId, authUser, liveOwnUser])

  const dirty = !isInspectingOther && JSON.stringify(form) !== JSON.stringify(saved)

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(t)
  }, [notice])

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const onSave = async (ev) => {
    ev.preventDefault()
    if (isInspectingOther) return
    const e = validate(form)
    setErrors(e)
    if (Object.keys(e).length) return
    try {
      let updatedUser
      if (isBackendConfigured() && adminAccount && user?.id) {
        const patchPayload = {
          name: form.name.trim(),
          mobile: form.phone.trim(),
          shopname: form.shop.trim(),
          address: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
        }
        if (form.email.trim() !== String(user?.email || '').trim()) {
          patchPayload.email = form.email.trim()
        }
        updatedUser = await updateBackendUser(user.id, patchPayload)
        setLiveOwnUser(updatedUser)
      } else {
        updatedUser = await userService.updateProfile(form)
      }
      updateUser(updatedUser)
      setSaved(form)
      setUpdated(nowLabel())
      setNotice('Changes saved')
    } catch (err) {
      setNotice(sanitizeErrorMessage(err, 'Failed to save changes. Please try again.'))
    }
  }

  const onCancel = () => {
    setForm(saved)
    setErrors({})
  }

  const visibleTabs = isInspectingOther ? tabs.filter((t) => t.id === 'general') : tabs

  const onTabKey = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const i = visibleTabs.findIndex((t) => t.id === tab)
    const next = visibleTabs[(i + (e.key === 'ArrowRight' ? 1 : visibleTabs.length - 1)) % visibleTabs.length]
    if (!next) return
    setTab(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  const roleIdParam = searchParams.get('roleId')
  const handleBackClick = () => {
    if (inspectedId) {
      const backTarget = roleIdParam
        ? `${PATHS.USER_TEAM}?roleId=${encodeURIComponent(roleIdParam)}`
        : PATHS.USER_TEAM
      navigate(backTarget)
      return
    }
    if (typeof onBack === 'function') {
      onBack()
      return
    }
    navigate(adminAccount ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD)
  }

  if (inspectLoading) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-10 text-center text-sm text-muted">
        Loading profile…
      </div>
    )
  }

  if (inspectError) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-neg">{inspectError}</p>
        <button
          type="button"
          onClick={handleBackClick}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel px-4 text-sm font-semibold text-ink hover:bg-bg"
        >
          <Icon name="arrowLeft" size={16} />
          Back to Directory
        </button>
      </div>
    )
  }

  const roleMeta = getRoleMeta(user)
  const kycNorm = normalizeKycStatus(user?.kycStatus || user?.kyc_status || user?.kyc?.status || KYC_STATUSES.APPROVED)
  const kycBadgeText = adminAccount
    ? 'Administrator'
    : !inspectedId
      ? 'KYC Verified'
      : isKycApproved(kycNorm)
        ? 'KYC Verified'
        : isKycRejected(kycNorm)
          ? 'KYC Rejected'
          : `KYC ${String(kycNorm).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`

  const kycBadgeClass = adminAccount
    ? 'bg-accent-soft text-accent'
    : isKycRejected(kycNorm)
      ? 'bg-neg/12 text-neg'
      : isKycApproved(kycNorm)
        ? 'bg-pos/12 text-pos'
        : 'bg-warn/12 text-warn'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-muted">
            <Icon name="home" size={16} />
            <Icon name="right" size={14} />
            <span className="font-medium text-ink">Profile page</span>
          </nav>
          <h1 className="m-0 text-[26px] font-bold tracking-tight">
            {isInspectingOther ? user?.name || 'Profile page' : 'Profile page'}
          </h1>
          <p className="m-0 mt-1 text-muted">
            {roleMeta.name} account &amp; verification settings
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2"> 
          {/* <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${kycBadgeClass}`}>
            {kycBadgeText}
          </span> */}
          {/* <span className="rounded-full border border-line bg-panel px-3 py-1 font-mono text-xs text-muted">
            ID: #{user.id}
          </span> */}
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel px-4 text-sm font-semibold text-ink hover:bg-bg transition-colors"
          >
            <Icon name="arrowLeft" size={16} />
            {inspectedId ? 'Directory' : 'Dashboard'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ErrorBoundary
          name="ProfileSummaryBoundary"
          fallback={
            <div className="rounded-2xl border border-line bg-panel p-6 text-center text-xs text-muted">
              Profile summary temporarily unavailable.
            </div>
          }
        >
          <ProfileSummary
            data={saved}
            inspectedUser={inspectedId ? inspectedUser : liveOwnUser}
          />
        </ErrorBoundary>

        <section className="self-start rounded-2xl border border-line bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line px-5">
            <div role="tablist" aria-label="Profile sections" onKeyDown={onTabKey} className="flex gap-6">
              {visibleTabs.map((t) => {
                const on = tab === t.id
                return (
                  <button
                    key={t.id}
                    id={`tab-${t.id}`}
                    role="tab"
                    aria-selected={on}
                    aria-controls={`panel-${t.id}`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(t.id)}
                    className={`relative flex h-14 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-sm font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 ${
                      on ? 'text-ink after:bg-accent' : 'text-muted after:bg-transparent hover:text-ink'
                    }`}
                  >
                    <Icon name={t.icon} size={16} />
                    {t.label}
                  </button>
                )
              })}
            </div>
            <span className="py-2 text-xs text-muted">Last updated: {updated}</span>
          </div>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            <ErrorBoundary
              name="ProfileTabBoundary"
              fallback={
                <div className="p-8 text-center text-xs text-muted">
                  This settings section is temporarily unavailable.
                </div>
              }
            >
              {tab === 'general' ? (
                <form onSubmit={onSave} noValidate>
                  <GeneralTab
                    form={form}
                    errors={errors}
                    setField={setField}
                    inspectedUser={inspectedId ? inspectedUser : liveOwnUser}
                    readOnly={isReadOnlyProfile}
                  />
                  {!isReadOnlyProfile && (
                    <FormFooter
                      note="Updates sync immediately across your NYRO merchant sessions."
                      notice={notice}
                      canSave={dirty}
                      canCancel={dirty}
                      onCancel={onCancel}
                    />
                  )}
                </form>
              ) : (
                <SecurityTab />
              )}
            </ErrorBoundary>
          </div>
        </section>
      </div>
    </div>
  )
}
