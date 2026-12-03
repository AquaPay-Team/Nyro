import { httpClient, isBackendConfigured, tokenStorage } from '../../../core/http/apiClient'
import { kycApi, parseApiError } from '../../kyc/api/kycApi'
import { KYC_STATUSES } from '../../../constants/kycStatus'
import { getRoleMeta } from '../../../constants/roles'
import { userService } from '../../../services/users/userService'

export { parseApiError }

function shouldUseOfflineFallback(err) {
  if (isBackendConfigured()) return false
  if (import.meta.env.DEV && (!err?.status || err.status === 404 || err.code === 'ERR_NETWORK')) {
    return true
  }
  return false
}

const ASSET_LABELS = {
  selfie: 'Signatory Selfie',
  consent_video: 'Live Consent Video',
  shop_image: 'Commercial Premise Photo',
}

function normalizeAdminKycDossier(raw) {
  if (!raw) return null
  const app = raw.application || raw
  const verifications = Array.isArray(raw.verifications) ? raw.verifications : []
  const aadhaarRow = verifications.find((v) => String(v.verification_type).toLowerCase() === 'aadhaar')
  const panRow = verifications.find((v) => String(v.verification_type).toLowerCase() === 'pan')
  const bank = raw.bankAccount || null
  const agreement = raw.agreement || (Array.isArray(raw.agreements) ? raw.agreements[0] : null) || null
  const mediaList = Array.isArray(raw.media) ? raw.media : Array.isArray(raw.assets) ? raw.assets : []

  return {
    ...raw,
    case_id: app.case_id || raw.case_id || raw.id,
    user_id: app.user_id || raw.user_id,
    status: app.kyc_status || app.status || raw.status || KYC_STATUSES.PENDING,
    rejection_reason: app.rejection_reason ?? raw.rejection_reason ?? '',
    submitted_at: app.submitted_at || raw.submitted_at || app.updated_at || '',
    aadhaar_masked: raw.aadhaar_masked || aadhaarRow?.masked_identifier || 'Not verified',
    aadhaar_name:
      raw.aadhaar_name || aadhaarRow?.verified_name || aadhaarRow?.full_name || app.full_name || '',
    aadhaar_verified: Boolean(
      aadhaarRow?.status === 'verified' ||
        (raw.aadhaar_masked && raw.aadhaar_masked !== 'Not verified') ||
        aadhaarRow?.masked_identifier,
    ),
    pan_masked: raw.pan_masked || panRow?.masked_identifier || 'Not verified',
    pan_name: raw.pan_name || panRow?.verified_name || panRow?.full_name || app.full_name || '',
    pan_verified: Boolean(
      panRow?.status === 'verified' ||
        (raw.pan_masked && raw.pan_masked !== 'Not verified') ||
        panRow?.masked_identifier,
    ),
    account_holder_name:
      raw.account_holder_name || bank?.account_holder_name || app.full_name || '—',
    bank_name: raw.bank_name || bank?.bank_name || bank?.account_holder_name || '—',
    account_masked:
      raw.account_masked ||
      (bank?.account_number_last4 ? `•••• ${bank.account_number_last4}` : '—'),
    ifsc: raw.ifsc || bank?.ifsc_code || '—',
    bank_verified: Boolean(
      raw.bank_verified ?? bank?.is_verified ?? (bank?.ifsc_code || (raw.ifsc && raw.ifsc !== '—')),
    ),
    agreement: agreement
      ? {
          code: agreement.agreement_code || agreement.code || 'NYRO_AGENT_AGREEMENT',
          version: agreement.version || 'v1.0',
          accepted_at: agreement.accepted_at || agreement.created_at || app.submitted_at || '',
        }
      : null,
    assets: mediaList.map((m) => ({
      id: m.id,
      asset_type: m.asset_type,
      label: m.label || ASSET_LABELS[m.asset_type] || String(m.asset_type || 'Document'),
      type: m.mime_type || m.type || '',
      status: m.status || 'uploaded',
      uploaded_at: m.uploaded_at || m.created_at || app.submitted_at || '',
    })),
  }
}

// Normalize user objects from varied backend/mock shapes
export function normalizeUserProfile(raw = {}) {
  const roleMeta = getRoleMeta(raw.role_id || raw.roleId || raw.role)
  return {
    ...raw,
    id: String(raw.id || ''),
    name: raw.name || '',
    email: raw.email || '',
    mobile: raw.mobile || raw.phone || '',
    phone: raw.phone || raw.mobile || '',
    shopname: raw.shopname || raw.shop || '',
    shop: raw.shop || raw.shopname || '',
    address: raw.address || raw.street || '',
    street: raw.street || raw.address || '',
    city: raw.city || '',
    state: raw.state || '',
    pincode: raw.pincode || '',
    dob: raw.dob || '',
    status: raw.status || 'active',
    role_id: Number(raw.role_id || raw.roleId || roleMeta.id),
    roleId: Number(raw.roleId || raw.role_id || roleMeta.id),
    role: roleMeta.slug,
    parent_name: raw.parent_name || 'System Administrator',
    company_name: raw.company_name || 'Primary Node',
    wallet_locked: Boolean(raw.wallet_locked ?? false),
    daily_limit: Number(raw.daily_limit ?? raw.dailyLimit ?? 500000),
    kyc_status: raw.kyc_status || raw.kycStatus || raw.kyc?.status || KYC_STATUSES.NOT_SUBMITTED,
    kycStatus: raw.kycStatus || raw.kyc_status || raw.kyc?.status || KYC_STATUSES.NOT_SUBMITTED,
  }
}

// Offline/dev store for per-user KYC dossiers and updates
let mockAdminKycByUserId = {
  '201': {
    case_id: 'KYC-201',
    status: KYC_STATUSES.APPROVED,
    aadhaar_masked: 'XXXX-XXXX-8821',
    pan_masked: '••••••921A',
    bank_name: 'HDFC Bank',
    account_masked: 'XXXX XXXX 4412',
    ifsc: 'HDFC0000123',
    submitted_at: '2026-11-18 10:15 AM',
    assets: [
      { id: 'selfie', label: 'Signatory Selfie', type: 'image/jpeg', status: 'uploaded' },
      { id: 'consent_video', label: 'Live Consent Video', type: 'video/webm', status: 'uploaded' },
      { id: 'shop_image', label: 'Commercial Premise Photo', type: 'image/jpeg', status: 'uploaded' },
    ],
  },
  '203': {
    case_id: 'KYC-203',
    status: KYC_STATUSES.SUBMITTED,
    aadhaar_masked: 'XXXX-XXXX-4410',
    pan_masked: '••••••341K',
    bank_name: 'State Bank of India',
    account_masked: 'XXXX XXXX 7710',
    ifsc: 'SBIN0004343',
    submitted_at: '2026-11-28 02:40 PM',
    assets: [
      { id: 'selfie', label: 'Signatory Selfie', type: 'image/jpeg', status: 'uploaded' },
      { id: 'consent_video', label: 'Live Consent Video', type: 'video/webm', status: 'uploaded' },
      { id: 'shop_image', label: 'Commercial Premise Photo', type: 'image/jpeg', status: 'uploaded' },
    ],
  },
  '207': {
    case_id: 'KYC-207',
    status: KYC_STATUSES.UNDER_REVIEW,
    aadhaar_masked: 'XXXX-XXXX-1234',
    pan_masked: '••••••567B',
    bank_name: 'ICICI Bank',
    account_masked: 'XXXX XXXX 5678',
    ifsc: 'ICIC0005678',
    submitted_at: '2026-11-29 11:20 AM',
    assets: [
      { id: 'selfie', label: 'Signatory Selfie', type: 'image/jpeg', status: 'uploaded' },
      { id: 'consent_video', label: 'Live Consent Video', type: 'video/webm', status: 'uploaded' },
      { id: 'shop_image', label: 'Commercial Premise Photo', type: 'image/jpeg', status: 'uploaded' },
    ],
  },
  '208': {
    case_id: 'KYC-208',
    status: KYC_STATUSES.REJECTED,
    rejection_reason: 'Aadhaar document scan is blurred. Please upload a clearer photo.',
    aadhaar_masked: 'XXXX-XXXX-9981',
    pan_masked: '••••••811M',
    bank_name: 'Kotak Mahindra Bank',
    account_masked: 'XXXX XXXX 7890',
    ifsc: 'KKBK0001234',
    submitted_at: '2026-11-25 04:12 PM',
    assets: [
      { id: 'selfie', label: 'Signatory Selfie', type: 'image/jpeg', status: 'uploaded' },
      { id: 'consent_video', label: 'Live Consent Video', type: 'video/webm', status: 'uploaded' },
      { id: 'shop_image', label: 'Commercial Premise Photo', type: 'image/jpeg', status: 'uploaded' },
    ],
  },
}

let mockProfilePatches = {}

export async function fetchBackendUserById(id) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.get(`/users/${id}`)
      const raw = res?.user || res?.data || res
      return normalizeUserProfile(raw)
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  const found = await userService.getUserById(id)
  if (!found) {
    const authUser = tokenStorage.getUser()
    if (authUser && String(authUser.id) === String(id)) {
      return normalizeUserProfile({ ...authUser, ...(mockProfilePatches[id] || {}) })
    }
    const err = new Error('User profile not found.')
    err.status = 404
    throw err
  }
  return normalizeUserProfile({ ...found, ...(mockProfilePatches[id] || {}) })
}

export async function getCurrentUser() {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.get('/auth/me')
      const raw = res?.user || res?.data || res
      if (raw) {
        tokenStorage.setUser(raw)
        return normalizeUserProfile(raw)
      }
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  const cached = tokenStorage.getUser() || {}
  return normalizeUserProfile({ ...cached, ...(mockProfilePatches[cached?.id] || {}) })
}

export async function updateBackendUser(userId, payload) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.patch(`/users/${userId}`, payload)
      const raw = res?.user || res?.data || res
      return normalizeUserProfile(raw)
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  mockProfilePatches = {
    ...mockProfilePatches,
    [String(userId)]: {
      ...(mockProfilePatches[String(userId)] || {}),
      ...payload,
      phone: payload.mobile || payload.phone,
      shop: payload.shopname || payload.shop,
      street: payload.address || payload.street,
    },
  }
  const existing = await fetchBackendUserById(userId).catch(() => ({ id: userId }))
  return normalizeUserProfile({ ...existing, ...mockProfilePatches[String(userId)] })
}

export async function resetBackendUserPassword(targetUserId, payload) {
  if (isBackendConfigured()) {
    try {
      if (targetUserId) {
        const res = await httpClient.post(`/users/${targetUserId}/reset-password`, payload)
        return res?.data || res
      }
      const res = await httpClient.post('/auth/change-password', payload)
      return res?.data || res
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  return { success: true }
}

export async function getKycStatus() {
  try {
    const res = await kycApi.getStatus()
    const data = res?.data || res
    if (!data || data.hasCase === false) return null
    const rawAadhaar = data?.formData?.aadhaar || ''
    return {
      case_id: data.referenceId || data.case_id || 'KYC-SELF',
      status: data.status || KYC_STATUSES.PENDING,
      aadhaar_masked:
        data.aadhaar?.maskedIdentifier ||
        data.aadhaar_masked ||
        (rawAadhaar ? `XXXX-XXXX-${String(rawAadhaar).slice(-4)}` : 'Not verified'),
      pan_masked:
        data.pan?.maskedIdentifier ||
        data.pan_masked ||
        data?.formData?.panMasked ||
        'Not verified',
      bank_name: data?.formData?.bankName || '—',
      ifsc: data?.formData?.ifscCode || '',
      assets: [],
    }
  } catch (err) {
    if (err?.status === 404) return null
    throw err
  }
}

export async function listAdminKycApplications({ status = '', search = '' } = {}) {
  if (isBackendConfigured()) {
    const res = await httpClient.get('/admin/kyc', {
      params: {
        status: status || undefined,
      },
    })
    const data = res?.data || res
    const rawList = Array.isArray(data)
      ? data
      : data?.applications || data?.items || data?.cases || data?.data || []

    const normalized = rawList.map((item) => ({
      ...item,
      case_id: item.case_id || item.id,
      user_id: item.user_id || item.userId,
      applicant_name: item.applicant_name || item.name || `User #${item.user_id || ''}`,
      email: item.email || '',
      phone: item.phone || item.mobile || '',
      status: item.kyc_status || item.status || KYC_STATUSES.PENDING,
    }))

    if (!search.trim()) return normalized
    const q = search.trim().toLowerCase()
    return normalized.filter(
      (item) =>
        String(item.applicant_name || '').toLowerCase().includes(q) ||
        String(item.case_id || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q) ||
        String(item.phone || '').includes(q),
    )
  }

  const users = await userService.listUsers({ actorRole: 'AD' })
  const userById = new Map(users.map((u) => [String(u.id), u]))

  const records = Object.entries(mockAdminKycByUserId).map(([uid, dossier]) => {
    const u = userById.get(String(uid)) || {}
    return {
      ...dossier,
      id: dossier.case_id,
      user_id: uid,
      applicant_name: u.name || `User #${uid}`,
      email: u.email || '',
      phone: u.phone || u.mobile || '',
      role: u.role || 'RT',
      role_id: u.roleId || 8,
      shop: u.shop || '',
      city: u.city || '',
    }
  })

  return records.filter((item) => {
    if (status && String(item.status || '').toLowerCase() !== String(status).toLowerCase()) {
      return false
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      return (
        String(item.applicant_name || '').toLowerCase().includes(q) ||
        String(item.case_id || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q) ||
        String(item.phone || '').includes(q)
      )
    }
    return true
  })
}

export async function getAdminKycCaseById(caseId) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.get(`/admin/kyc/${caseId}`)
      const data = res?.data || res
      return normalizeAdminKycDossier(data)
    } catch (err) {
      if (err?.status === 404) return null
      throw err
    }
  }

  const found = Object.entries(mockAdminKycByUserId).find(
    ([, val]) => String(val.case_id) === String(caseId)
  )
  if (!found) return null
  const [uid, record] = found
  return {
    ...record,
    user_id: uid,
    assets: [...(record.assets || [])],
  }
}

export async function getAdminKycDetailsByUserId(userId) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.get(`/admin/kyc/user/${userId}`)
      const data = res?.data || res
      return normalizeAdminKycDossier(data)
    } catch (err) {
      if (err?.status === 404) return null
      throw err
    }
  }
  const record = mockAdminKycByUserId[String(userId)]
  if (!record) return null
  return { ...record, assets: [...(record.assets || [])] }
}

export async function getAdminKycDocument(caseId, assetId) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.get(`/admin/kyc/${caseId}/documents/${assetId}`)
      return res?.data || res
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  return {
    documentUrl: `https://example.com/kyc-preview/${encodeURIComponent(caseId)}/${encodeURIComponent(assetId)}`,
  }
}

export async function approveAdminKyc(caseId) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.patch(`/admin/kyc/${caseId}/approve`)
      return res?.data || res
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  const matchingEntry = Object.entries(mockAdminKycByUserId).find(
    ([, val]) => String(val.case_id) === String(caseId)
  )
  if (matchingEntry) {
    const [uid, record] = matchingEntry
    mockAdminKycByUserId[uid] = {
      ...record,
      status: KYC_STATUSES.APPROVED,
      rejection_reason: '',
    }
    await userService.reviewKyc({ userId: uid, decision: KYC_STATUSES.APPROVED })
  }
  return { status: KYC_STATUSES.APPROVED }
}

export async function rejectAdminKyc(caseId, reason) {
  if (isBackendConfigured()) {
    try {
      const res = await httpClient.patch(`/admin/kyc/${caseId}/reject`, {
        rejectionReason: reason,
      })
      return res?.data || res
    } catch (err) {
      if (!shouldUseOfflineFallback(err)) throw err
    }
  }
  const matchingEntry = Object.entries(mockAdminKycByUserId).find(
    ([, val]) => String(val.case_id) === String(caseId)
  )
  if (matchingEntry) {
    const [uid, record] = matchingEntry
    mockAdminKycByUserId[uid] = {
      ...record,
      status: KYC_STATUSES.REJECTED,
      rejection_reason: reason,
    }
    await userService.reviewKyc({ userId: uid, decision: KYC_STATUSES.REJECTED, reason })
  }
  return { status: KYC_STATUSES.REJECTED, rejectionReason: reason }
}
