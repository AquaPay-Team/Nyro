import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { addMoneyService } from '../services/wallet/addMoneyService'

const MOCK_BASE_URL = 'https://provider.example.test/api'
const MOCK_PORTAL = '/portal-endpoint'
const MOCK_SCHEME = '/scheme-endpoint'
const MOCK_TOKEN = 'test-provider-token-123'

function makeResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }
}

describe('addMoneyService', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', MOCK_BASE_URL)
    vi.stubEnv('VITE_PORTAL_MASTER_ENDPOINT', MOCK_PORTAL)
    vi.stubEnv('VITE_SCHEME_MASTER_ENDPOINT', MOCK_SCHEME)
    vi.stubEnv('VITE_PORTAL_TOKEN', MOCK_TOKEN)
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({ id: '132', authProvider: 'digiphonepay' })
    vi.spyOn(tokenStorage, 'getToken').mockReturnValue(MOCK_TOKEN)
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('loads only enabled Add Money gateways and formats live scheme charges', async () => {
    globalThis.fetch.mockImplementation(async (url, opts) => {
      if (url === `${MOCK_BASE_URL}${MOCK_PORTAL}`) {
        return makeResponse({
          statuscode: 'TXN',
          data: [
            { id: 4, code: 'payueducation', value: '1' },
            { id: 5, code: 'zwitch', value: '0' },
          ],
        })
      }
      if (url === `${MOCK_BASE_URL}${MOCK_SCHEME}`) {
        expect(opts.body.get('type')).toBe('getusercommission')
        expect(opts.body.get('provider_type')).toBe('payueducation')
        return makeResponse({
          statuscode: 'TXN',
          data: [
            {
              servicecharge: '1.6000',
              chargetype: 'percent',
              instantcharge: '0.0000',
              instantchargetype: 'percent',
              provider: { name: 'Debit Card' },
            },
          ],
        })
      }
      return makeResponse({}, 404)
    })

    const { plans } = await addMoneyService.getLivePlans()
    expect(plans).toHaveLength(1)
    expect(plans[0].name).toBe('Silver 1')
    expect(plans[0].categories).toEqual([
      {
        label: 'Debit Card',
        charge: '1.60%',
        tPlusOne: '1.60%',
        instantExtra: '0.00%',
      },
    ])
  })
})
