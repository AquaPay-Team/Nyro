import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, tokenStorage } from '../core/http/apiClient'
import { walletService } from '../services/wallet/walletService'
import { getCurrentUser } from '../features/users/api/usersApi'
import { digiPhoneDashboardService } from '../services/dashboard/digiPhoneDashboardService'

describe('digiPhoneDashboardService (User Dashboard & Profile endpoints)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    tokenStorage.clear()
  })

  it('fetches User Dashboard balances & member profile from env-configured profile endpoint', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_DASHBOARD_PROFILE_ENDPOINT', '/member/profile-endpoint')
    vi.stubEnv('VITE_DASHBOARD_BUSINESS_ENDPOINT', '/business-endpoint')
    tokenStorage.setToken('178111|live-sanctum-token')
    tokenStorage.setUser({ id: '9104202120', role: 'RT', authProvider: 'digiphonepay' })
    const apiGetSpy = vi.spyOn(apiClient, 'get')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'Profile fetched',
          data: {
            id: 132,
            name: 'Chirag Bambhaniya',
            email: 'chiragbambhaniya2002@gmail.com',
            mobile: '9104202120',
            shopname: 'chiragartist',
            address: 'dss',
            city: 'vadoadat',
            state: 'Rajasthan',
            pincode: 390044,
            pancard: 'COCPJ1598C',
            aadharcard: '306643611995',
            kyc: 'verified',
            status: 'active',
            mainbalance: '376.00',
            settlementwallet: '125.50',
            qrbalance: '193.60',
          },
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const balances = await walletService.getBalances()
    expect(apiGetSpy).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example.test/api/member/profile-endpoint')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer 178111|live-sanctum-token')
    expect(init.body.get('type')).toBe('profile')

    expect(balances.map((b) => ({ id: b.id, value: b.value, accountId: b.accountId }))).toEqual([
      { id: 'main', value: '₹376.00', accountId: 'NYR-M-132' },
      { id: 'settlement', value: '₹125.50', accountId: 'NYR-S-132' },
      { id: 'upi', value: '₹193.60', accountId: 'NYR-U-132' },
    ])

    const profile = await getCurrentUser()
    expect(profile).toMatchObject({
      id: '132',
      name: 'Chirag Bambhaniya',
      email: 'chiragbambhaniya2002@gmail.com',
      mobile: '9104202120',
      shopname: 'chiragartist',
      city: 'vadoadat',
      state: 'Rajasthan',
      pincode: '390044',
      pan: 'COCPJ1598C',
      aadhaar: '306643611995',
      role: 'RT',
      kyc_status: 'approved',
    })
    expect(apiGetSpy).not.toHaveBeenCalled()
  })

  it('fetches User Dashboard Summary metrics from env-configured business endpoint', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_DASHBOARD_PROFILE_ENDPOINT', '/member/profile-endpoint')
    vi.stubEnv('VITE_DASHBOARD_BUSINESS_ENDPOINT', '/business-endpoint')
    tokenStorage.setToken('178111|live-sanctum-token')
    tokenStorage.setUser({ id: '132', role: 'RT', authProvider: 'digiphonepay' })
    const apiGetSpy = vi.spyOn(apiClient, 'get')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'Downline Member Business fetched successfully',
          data: {
            today_business: 0,
            this_month_business: 375574.81,
            last_month_business: 341262.78,
            this_year_business: 9773947.72,
          },
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const metrics = await walletService.getMetrics()
    expect(apiGetSpy).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example.test/api/business-endpoint')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer 178111|live-sanctum-token')

    expect(metrics.primaryMetric.title).toBe('MTD')
    expect(metrics.primaryMetric.amount).toBe('₹3,75,574.81')
    expect(metrics.primaryMetric.growth).toBe('+10.1%')
    expect(metrics.benchmarks.map((b) => [b.title, b.amount])).toEqual([
      ['TODAY', '₹0.00'],
      ['LMTD', '₹3,41,262.78'],
      ['YTD', '₹97,73,947.72'],
      expect.arrayContaining(['AVG MO']),
    ])
    expect(digiPhoneDashboardService.hasCredentials()).toBe(true)
  })
})
