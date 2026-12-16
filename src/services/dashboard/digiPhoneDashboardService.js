import { KYC_STATUSES } from '../../constants/kycStatus'
import { ROLES } from '../../constants/roles'
import { tokenStorage } from '../../core/http/apiClient'

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
}

function resolveEndpointUrl(endpointEnvValue) {
  const endpoint = cleanEnvValue(endpointEnvValue)
  if (!endpoint) return ''
  if (/^https?:\/\//i.test(endpoint)) return endpoint

  const baseUrl = cleanEnvValue(
    import.meta.env.VITE_DIGIPHONE_BASE_URL ||
      import.meta.env.VITE_PORTAL_BASE_URL ||
      import.meta.env.VITE_BBPS_BASE_URL,
  ).replace(/\/+$/, '')

  if (!baseUrl) return ''
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  return `${baseUrl}${normalizedPath}`
}

function getDashboardToken() {
  const storedUser = tokenStorage.getUser()
  const sessionToken =
    storedUser?.authProvider === 'digiphonepay' ? tokenStorage.getToken() || '' : ''

  return cleanEnvValue(
    sessionToken ||
      import.meta.env.VITE_PORTAL_TOKEN ||
      import.meta.env.VITE_BBPS_TOKEN ||
      '',
  )
    .replace(/^Bearer\s+/i, '')
    .trim()
}

export function formatRupee(value) {
  const numeric = Number(value)
  const safe = Number.isFinite(numeric) ? numeric : 0
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

async function postDashboardForm({ endpointEnvValue, envKeyName, formFields = null }) {
  const url = resolveEndpointUrl(endpointEnvValue)
  if (!url) {
    throw new Error(`Dashboard endpoint is not configured. Set ${envKeyName} in .env.local.`)
  }

  const token = getDashboardToken()
  if (!token) {
    throw new Error('Authentication token is required for dashboard APIs.')
  }

  const options = {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  }

  if (formFields) {
    const formData = new FormData()
    Object.entries(formFields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value))
      }
    })
    options.body = formData
  }

  let response
  let rawText = ''
  try {
    response = await fetch(url, options)
    rawText = await response.text()
  } catch {
    throw new Error('Unable to reach dashboard service right now.')
  }

  let payload = {}
  try {
    payload = rawText ? JSON.parse(rawText) : {}
  } catch {
    throw new Error('Dashboard service returned an invalid response.')
  }

  const statusCode = String(payload?.statuscode || payload?.statusCode || '')
    .trim()
    .toUpperCase()
  if (!response.ok || (statusCode && statusCode !== 'TXN' && statusCode !== '200')) {
    throw new Error(payload?.message || payload?.error || 'Dashboard request failed.')
  }

  return payload
}

export function mapProfileToBalances(profile = {}) {
  const idSuffix = profile?.id ? String(profile.id) : ''
  return [
    {
      id: 'main',
      label: 'MAIN BALANCE',
      accountId: idSuffix ? `NYR-M-${idSuffix}` : '—',
      value: formatRupee(profile?.mainbalance),
      numericValue: Number(profile?.mainbalance) || 0,
      primaryAction: 'Add Funds',
      serviceModal: 'Add Money',
      icon: 'wallet',
      cardClass: 'balance-card-main bal-card-1',
      iconBg: 'bg-white/12 border-white/20',
    },
    {
      id: 'settlement',
      label: 'SETTLEMENT BALANCE',
      accountId: idSuffix ? `NYR-S-${idSuffix}` : '—',
      value: formatRupee(profile?.settlementwallet),
      numericValue: Number(profile?.settlementwallet) || 0,
      primaryAction: 'Settle Now',
      serviceModal: 'Payout',
      icon: 'bank',
      cardClass: 'balance-card-settlement bal-card-2',
      iconBg: 'bg-white/14 border-white/25',
    },
    {
      id: 'upi',
      label: 'UPI BALANCE',
      accountId: idSuffix ? `NYR-U-${idSuffix}` : '—',
      value: formatRupee(profile?.qrbalance),
      numericValue: Number(profile?.qrbalance) || 0,
      assured: true,
      primaryAction: 'Load',
      serviceModal: 'Rupay UPI Load',
      icon: 'phone',
      cardClass: 'balance-card-upi bal-card-3',
      iconBg: 'bg-white/15 border-white/25',
    },
  ]
}

export function mapBusinessToMetrics(business = {}) {
  const today = Number(business?.today_business) || 0
  const thisMonth = Number(business?.this_month_business) || 0
  const lastMonth = Number(business?.last_month_business) || 0
  const thisYear = Number(business?.this_year_business) || 0

  const momDelta =
    lastMonth > 0
      ? ((thisMonth - lastMonth) / lastMonth) * 100
      : thisMonth > 0
        ? 100
        : 0
  const growthText = `${momDelta >= 0 ? '+' : ''}${momDelta.toFixed(1)}%`
  const targetVal = Math.max(lastMonth, thisMonth, 1)
  const progress = Math.min(100, Math.round((thisMonth / targetVal) * 100))
  const monthsElapsed = Math.max(new Date().getMonth() + 1, 1)
  const monthlyAvg = thisYear / monthsElapsed

  return {
    primaryMetric: {
      title: 'MTD',
      subtitle: 'This Month Business',
      amount: formatRupee(thisMonth),
      growth: growthText,
      target: formatRupee(lastMonth || thisMonth),
      progress,
      color: '#10B981',
      light: '#E4F8F1',
      icon: 'calendar',
      description: 'Total business volume recorded during the current month.',
    },
    benchmarks: [
      {
        title: 'TODAY',
        subtitle: 'Today Business',
        amount: formatRupee(today),
        growth: today > 0 ? 'Live' : '0%',
        color: '#2878EA',
        light: '#E8F1FF',
        icon: 'wallet',
        description: 'Total business volume recorded today.',
      },
      {
        title: 'LMTD',
        subtitle: 'Last Month',
        amount: formatRupee(lastMonth),
        growth: 'Prev',
        color: '#8B5CF6',
        light: '#F0E9FF',
        icon: 'calendar-clock',
        description: 'Total business volume recorded during last month.',
      },
      {
        title: 'YTD',
        subtitle: 'This Year',
        amount: formatRupee(thisYear),
        growth: 'YTD',
        color: '#F59E0B',
        light: '#FFF1D9',
        icon: 'trending',
        description: 'Total business volume recorded for the current year.',
      },
      {
        title: 'AVG MO',
        subtitle: 'Monthly Avg',
        amount: formatRupee(monthlyAvg),
        growth: growthText,
        color: '#10B981',
        light: '#E4F8F1',
        icon: 'currency',
        description: 'Average monthly business volume across the current year.',
      },
    ],
    transactionStatus: [
      { label: 'This Month', amount: formatRupee(thisMonth), percentage: `${progress}%`, color: '#2878EA' },
      { label: 'Last Month', amount: formatRupee(lastMonth), percentage: lastMonth > 0 ? '100%' : '0%', color: '#8B5CF6' },
      { label: 'Today', amount: formatRupee(today), percentage: today > 0 ? 'Live' : '0%', color: '#43C6A7' },
    ],
    successRate: `${progress}%`,
    growthDelta: growthText,
    chartData: {},
  }
}

export function mapMemberProfileToUser(profile = {}) {
  const resolvedKycStatus = KYC_STATUSES.APPROVED

  return {
    id: String(profile?.id || ''),
    name: profile?.name || '',
    email: profile?.email || '',
    mobile: profile?.mobile || '',
    phone: profile?.mobile || '',
    shopname: profile?.shopname || '',
    shop: profile?.shopname || '',
    businesstype: profile?.businesstype || '',
    address: profile?.address || '',
    street: profile?.address || '',
    city: profile?.city || '',
    state: profile?.state || '',
    pincode: profile?.pincode ? String(profile.pincode) : '',
    dob: profile?.dob || '',
    pan: profile?.pancard || '',
    pancard: profile?.pancard || '',
    pan_name: profile?.pan_name || '',
    aadhaar: profile?.aadharcard ? String(profile.aadharcard) : '',
    aadharcard: profile?.aadharcard ? String(profile.aadharcard) : '',
    bankname: profile?.bankname || '',
    accountnumber: profile?.accountnumber || '',
    ifsccode: profile?.ifsccode || '',
    status: profile?.status || 'active',
    role: ROLES.RT,
    role_slug: ROLES.RT,
    role_id: 8,
    kyc_status: resolvedKycStatus,
    kycStatus: resolvedKycStatus,
    kyc: { status: resolvedKycStatus },
    mainbalance: profile?.mainbalance,
    settlementwallet: profile?.settlementwallet,
    qrbalance: profile?.qrbalance,
    pgbalance: profile?.pgbalance,
    aepsbalance: profile?.aepsbalance,
    authProvider: 'digiphonepay',
  }
}

/**
 * Frontend-only User Dashboard & Member Profile service.
 * All upstream endpoint URLs and paths are configured in .env.local.
 */
export const digiPhoneDashboardService = {
  hasCredentials() {
    return Boolean(
      getDashboardToken() &&
        (resolveEndpointUrl(import.meta.env.VITE_DASHBOARD_PROFILE_ENDPOINT) ||
          resolveEndpointUrl(import.meta.env.VITE_DASHBOARD_BUSINESS_ENDPOINT)),
    )
  },

  async fetchMemberProfile() {
    const payload = await postDashboardForm({
      endpointEnvValue: import.meta.env.VITE_DASHBOARD_PROFILE_ENDPOINT,
      envKeyName: 'VITE_DASHBOARD_PROFILE_ENDPOINT',
      formFields: { type: 'profile' },
    })
    return payload?.data || {}
  },

  async fetchDownlineBusiness() {
    const payload = await postDashboardForm({
      endpointEnvValue: import.meta.env.VITE_DASHBOARD_BUSINESS_ENDPOINT,
      envKeyName: 'VITE_DASHBOARD_BUSINESS_ENDPOINT',
    })
    return payload?.data || {}
  },

  async getBalances() {
    const profile = await this.fetchMemberProfile()
    return mapProfileToBalances(profile)
  },

  async getMetrics() {
    const business = await this.fetchDownlineBusiness()
    return mapBusinessToMetrics(business)
  },

  async getProfile() {
    const profile = await this.fetchMemberProfile()
    const mapped = mapMemberProfileToUser(profile)
    tokenStorage.setUser(mapped)
    return mapped
  },
}
