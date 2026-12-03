import { apiClient, tokenStorage, isBackendConfigured } from '../../core/http/apiClient'
import { getDescendantRoles, getRoleById, normalizeRole, ROLE_META } from '../../constants/roles'
import { KYC_STATUSES } from '../../constants/kycStatus'

const MOCK_DIRECTORY_USERS = [
  {
    id: '201',
    name: 'Vikram Rathore',
    email: 'vikram.sa@nyro.in',
    phone: '9829011223',
    role: 'SA',
    roleId: 2,
    city: 'Jaipur',
    state: 'Rajasthan',
    shop: 'NYRO Regional Office',
    kycStatus: KYC_STATUSES.APPROVED,
    walletBalance: '₹1,45,000.00',
    status: 'Active',
  },
  {
    id: '202',
    name: 'Ananya Deshmukh',
    email: 'ananya.nsm@nyro.in',
    phone: '9820122334',
    role: 'NSM',
    roleId: 3,
    city: 'Mumbai',
    state: 'Maharashtra',
    shop: 'West Zone Desk',
    kycStatus: KYC_STATUSES.APPROVED,
    walletBalance: '₹92,340.00',
    status: 'Active',
  },
  {
    id: '203',
    name: 'Rajesh Verma',
    email: 'rajesh.sh@nyro.in',
    phone: '9811133445',
    role: 'SH',
    roleId: 4,
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    shop: 'UP State Hub',
    kycStatus: KYC_STATUSES.SUBMITTED,
    walletBalance: '₹54,120.00',
    status: 'Active',
  },
  {
    id: '204',
    name: 'Suresh Nair',
    email: 'suresh.cnf@nyro.in',
    phone: '9845044556',
    role: 'CNF',
    roleId: 5,
    city: 'Bengaluru',
    state: 'Karnataka',
    shop: 'South CNF Counter',
    kycStatus: KYC_STATUSES.APPROVED,
    walletBalance: '₹38,900.00',
    status: 'Active',
  },
  {
    id: '205',
    name: 'Mahesh Kulkarni',
    email: 'mahesh.md@nyro.in',
    phone: '9822055667',
    role: 'MD',
    roleId: 6,
    city: 'Pune',
    state: 'Maharashtra',
    shop: 'Kulkarni FinServe',
    kycStatus: KYC_STATUSES.UNDER_REVIEW,
    walletBalance: '₹24,580.00',
    status: 'Active',
  },
  {
    id: '206',
    name: 'Priya Sharma',
    email: 'priya.dt@nyro.in',
    phone: '9818066778',
    role: 'DT',
    roleId: 7,
    city: 'Vadodara',
    state: 'Gujarat',
    shop: 'Sharma Digital Hub',
    kycStatus: KYC_STATUSES.PENDING,
    walletBalance: '₹14,250.00',
    status: 'Active',
  },
  {
    id: '207',
    name: 'Rahul Sharma',
    email: 'rahul.rt@nyro.in',
    phone: '9876501234',
    role: 'RT',
    roleId: 8,
    city: 'Jodhpur',
    state: 'Rajasthan',
    shop: 'Sharma Telecom & Pay',
    kycStatus: KYC_STATUSES.UNDER_REVIEW,
    walletBalance: '₹7,581.50',
    status: 'Active',
  },
  {
    id: '208',
    name: 'Chirag Bambhaniya',
    email: 'chirag.rt@nyro.in',
    phone: '9724011890',
    role: 'RT',
    roleId: 8,
    city: 'Surat',
    state: 'Gujarat',
    shop: 'Chirag Point',
    kycStatus: KYC_STATUSES.REJECTED,
    rejectionReason: 'Aadhaar document scan is blurred. Please upload a clearer photo.',
    walletBalance: '₹1,240.00',
    status: 'Pending KYC',
  },
]

let inMemoryUsers = [...MOCK_DIRECTORY_USERS]

/**
 * Production User, Hierarchy & KYC Management Service
 */
export const userService = {
  async getProfile() {
    const res = await apiClient.get('/users/me')
    const profile = res?.data || res
    if (profile) tokenStorage.setUser(profile)
    return profile
  },

  async updateProfile(updates) {
    const res = await apiClient.put('/users/me', updates)
    const profile = res?.data || res
    if (profile) tokenStorage.setUser(profile)
    return profile
  },

  async fetchBackendDescendantRoles(actorRole) {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/users/roles/descendants')
      const data = res?.data || res
      return Array.isArray(data) ? data : data?.roles || data?.items || []
    }
    return getDescendantRoles(actorRole)
  },

  async listUsers({
    roleId,
    actorRole,
    search = '',
    status = '',
    kycStatus = '',
    page = 1,
    limit = 100,
  } = {}) {
    const result = await this.listUsersPaginated({
      roleId,
      actorRole,
      search,
      status,
      kycStatus,
      page,
      limit,
    })
    return result.items
  },

  async listUsersPaginated({
    roleId,
    actorRole,
    search = '',
    status = '',
    kycStatus = '',
    page = 1,
    limit = 10,
  } = {}) {
    if (isBackendConfigured()) {
      const res = await apiClient.get('/users', {
        params: {
          roleId: roleId || undefined,
          search: search || undefined,
          status: status || undefined,
          kycStatus: kycStatus || undefined,
          page: page || undefined,
          limit: limit || undefined,
        },
      })
      const data = res?.data || res
      const rawItems = Array.isArray(data)
        ? data
        : data?.users || data?.items || data?.data || []
      const items = rawItems.map((u) => {
        const meta = getRoleById(u.role_id || u.roleId) || ROLE_META[normalizeRole(u.role_slug || u.role)]
        return {
          ...u,
          role: u.role || u.role_slug || meta?.slug || 'RT',
          roleId: Number(u.roleId || u.role_id || meta?.id || 8),
          phone: u.phone || u.mobile || '',
          shop: u.shop || u.shopname || '',
          kycStatus: u.kycStatus || u.kyc_status || u.kyc?.status || 'pending',
        }
      })
      const pagination = data?.pagination || data?.meta || {}
      const total = Number(data?.total ?? pagination?.total ?? items.length)
      const safeLimit = Number(pagination?.limit ?? limit) || 10
      const safePage = Number(pagination?.page ?? page) || 1
      return {
        items,
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(
          1,
          Number(data?.totalPages ?? pagination?.totalPages ?? pagination?.last_page ?? Math.ceil(total / safeLimit)),
        ),
      }
    }

    const allowedIds = new Set(getDescendantRoles(actorRole).map((r) => String(r.id)))
    const filtered = inMemoryUsers.filter((u) => {
      if (actorRole && normalizeRole(actorRole) !== 'AD' && !allowedIds.has(String(u.roleId))) {
        return false
      }
      if (roleId && String(u.roleId) !== String(roleId)) {
        return false
      }
      if (status && String(u.status || '').toLowerCase() !== String(status).toLowerCase()) {
        return false
      }
      if (kycStatus && String(u.kycStatus || '').toLowerCase() !== String(kycStatus).toLowerCase()) {
        return false
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        return (
          String(u.name || '').toLowerCase().includes(q) ||
          String(u.email || '').toLowerCase().includes(q) ||
          String(u.phone || '').includes(q) ||
          String(u.shop || '').toLowerCase().includes(q)
        )
      }
      return true
    })

    const safeLimit = Math.max(1, Number(limit) || 10)
    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / safeLimit))
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages)
    const start = (safePage - 1) * safeLimit
    return {
      items: filtered.slice(start, start + safeLimit),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
    }
  },

  async getUserById(userId) {
    if (isBackendConfigured()) {
      const res = await apiClient.get(`/users/${userId}`)
      return res?.data || res
    }
    return inMemoryUsers.find((u) => String(u.id) === String(userId)) || null
  },

  async createUser(payload) {
    if (isBackendConfigured()) {
      const res = await apiClient.post('/users', payload)
      return res?.data || res
    }
    const roleMeta = getRoleById(payload.roleId) || (payload.roleSlug ? ROLE_META[normalizeRole(payload.roleSlug)] : ROLE_META.RT)
    const created = {
      id: String(Math.floor(300 + Math.random() * 600)),
      name: payload.name,
      email: String(payload.email || '').toLowerCase(),
      phone: payload.mobile || payload.phone,
      role: roleMeta.slug,
      roleId: roleMeta.id,
      city: payload.city || 'Jodhpur',
      state: payload.state || 'Rajasthan',
      address: payload.address || '',
      pincode: payload.pincode || '',
      shop: payload.shopname || payload.shop || `${payload.name} Desk`,
      kycStatus: KYC_STATUSES.PENDING,
      walletBalance: '₹0.00',
      status: 'Active',
    }
    inMemoryUsers = [created, ...inMemoryUsers]
    return created
  },

  async reviewKyc({ userId, decision, reason = '' }) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post(`/admin/kyc/${userId}/review`, {
          decision,
          reason,
        })
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    inMemoryUsers = inMemoryUsers.map((u) =>
      String(u.id) === String(userId)
        ? {
            ...u,
            kycStatus: decision,
            rejectionReason: decision === KYC_STATUSES.REJECTED ? reason : '',
            status: decision === KYC_STATUSES.APPROVED ? 'Active' : 'KYC Rejected',
          }
        : u
    )
    return inMemoryUsers.find((u) => String(u.id) === String(userId))
  },

  async submitKycOnboarding(kycPayload) {
    if (isBackendConfigured()) {
      try {
        const res = await apiClient.post('/kyc/submit', kycPayload)
        return res?.data || res
      } catch (err) {
        if (!import.meta.env.DEV) throw err
      }
    }
    return { status: KYC_STATUSES.UNDER_REVIEW, submittedAt: new Date().toISOString() }
  },
}
