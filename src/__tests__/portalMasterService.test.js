import { afterEach, describe, expect, it, vi } from 'vitest'
import { portalMasterService } from '../services/admin/portalMasterService'

describe('portalMasterService', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    window.localStorage.clear()
  })

  it('calls env-configured portal endpoint with FormData type=list and filters to allowed IDs (1,2,7,8,10,13,29)', async () => {
    vi.stubEnv('VITE_PORTAL_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_PORTAL_MASTER_ENDPOINT', '/portal-endpoint')
    vi.stubEnv('VITE_PORTAL_TOKEN', 'Bearer sample-portal-token')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'Portal setting list is fetched successfully.',
          data: [
            {
              id: 1,
              name: 'Domestic Remittance',
              type: 'service',
              label: 'domestic-remittance',
              code: 'domesticrem',
              value: '0',
              created_at: '2025-01-17T22:24:15.000000Z',
              updated_at: '2026-12-15T09:19:52.000000Z',
            },
            {
              id: 4,
              name: 'Payu Education',
              type: 'service',
              label: 'add-money',
              code: 'payueducation',
              value: '1',
            },
            {
              id: 7,
              name: 'BBPS',
              type: 'service',
              label: 'bbps',
              code: 'bbps',
              value: '1',
            },
            {
              id: 23,
              name: 'qr_image',
              type: 'qr',
              label: 'QR Image',
              code: 'qr_image',
              value: 'QR.jpeg',
            },
            {
              id: 29,
              name: 'Rupay QR',
              type: 'service',
              label: 'rupay-qr',
              code: 'rupayqr',
              value: '0',
            },
          ],
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const list = await portalMasterService.listServices()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example.test/api/portal-endpoint')
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer sample-portal-token')
    expect(init.body.get('type')).toBe('list')

    expect(list.map((s) => s.id)).toEqual([1, 7, 29])
    expect(list[0]).toMatchObject({
      id: 1,
      name: 'Domestic Remittance',
      code: 'domesticrem',
      label: 'domestic-remittance',
      enabled: false,
      value: '0',
      category: 'Disbursement',
    })
    expect(list[1]).toMatchObject({
      id: 7,
      enabled: true,
      category: 'Utility & Cards',
    })
  })

  it('persists local toggles for testing and clears overrides on sync=true', async () => {
    vi.stubEnv('VITE_PORTAL_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_PORTAL_MASTER_ENDPOINT', '/portal-endpoint')
    vi.stubEnv('VITE_BBPS_TOKEN', 'fallback-token')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          data: [
            { id: 2, name: 'Upi Payout', type: 'service', label: 'upi-transfer', code: 'upipayout', value: '0' },
          ],
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const toggled = await portalMasterService.toggleService(2, true)
    expect(toggled).toEqual({
      id: 2,
      code: 'upipayout',
      enabled: true,
      value: '1',
      success: true,
    })

    const withOverride = await portalMasterService.listServices({ sync: false })
    expect(withOverride[0].enabled).toBe(true)
    expect(withOverride[0].value).toBe('1')

    const synced = await portalMasterService.listServices({ sync: true })
    expect(synced[0].enabled).toBe(false)
    expect(synced[0].value).toBe('0')
  })

  it('throws clear error when token or endpoint is missing', async () => {
    vi.stubEnv('VITE_PORTAL_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_PORTAL_MASTER_ENDPOINT', '/portal-endpoint')
    vi.stubEnv('VITE_PORTAL_TOKEN', '')
    vi.stubEnv('VITE_BBPS_TOKEN', '')

    await expect(portalMasterService.listServices()).rejects.toThrow(/Portal token is missing/i)

    vi.stubEnv('VITE_PORTAL_MASTER_ENDPOINT', '')
    await expect(portalMasterService.listServices()).rejects.toThrow(/Portal endpoint is not configured/i)
  })
})
