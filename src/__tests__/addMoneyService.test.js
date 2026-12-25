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
    expect(plans[0].name).toBe('NYRO 1')
    expect(plans[0].categories).toEqual([
      {
        label: 'Debit Card',
        charge: '1.60%',
        tPlusOne: '1.60%',
        instantExtra: '0.00%',
      },
    ])
  })

  it('rejects amounts below ₹100 in initiatePayment', async () => {
    vi.stubEnv('VITE_PG_PAYU_EDUCATION_ENDPOINT', '/pg/payu-edu')
    await expect(
      addMoneyService.initiatePayment({
        planCode: 'payueducation',
        portalId: 4,
        amount: 99,
        settlementType: 'INSTANT',
      }),
    ).rejects.toThrow('Minimum amount is ₹100.')
  })

  it('sends beneficiary fields, furl, and reads payment_link for payueducation', async () => {
    vi.stubEnv('VITE_PG_PAYU_EDUCATION_ENDPOINT', '/pg/payu-edu')
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: '132',
      name: 'Chirag Bambhaniya',
      mobile: '9104202120',
      email: 'test@example.com',
      authProvider: 'digiphonepay',
    })
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Payment Link has been generated',
        payment_link: 'https://pg.example.test/pay/abc123',
      }),
    )

    const res = await addMoneyService.initiatePayment({
      planCode: 'payueducation',
      portalId: 4,
      amount: 150,
      settlementType: 'INSTANT',
    })

    const [, opts] = globalThis.fetch.mock.calls[0]
    expect(opts.body.get('beneficiaryName')).toBe('Chirag Bambhaniya')
    expect(opts.body.get('mobileNumber')).toBe('9104202120')
    expect(opts.body.get('emailId')).toBe('test@example.com')
    expect(opts.body.get('redirectUrl')).toContain('/user/services/add-money')
    expect(opts.body.get('furl')).toBe(opts.body.get('redirectUrl'))
    expect(opts.body.get('txnid')).toMatch(/^NYR132\d+$/)
    expect(res.redirectUrl).toBe('https://pg.example.test/pay/abc123')
  })

  it('sends redirect_url for zwitch and appends ?txnid= for payucruise', async () => {
    vi.stubEnv('VITE_PG_ZWITCH_ENDPOINT', '/pg/zwitch')
    vi.stubEnv('VITE_PG_PAYU_CRUISE_ENDPOINT', '/pg/payu-cruise')
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: '132',
      name: 'Chirag',
      mobile: '9104202120',
      email: 'test@example.com',
      authProvider: 'digiphonepay',
    })
    globalThis.fetch.mockResolvedValue(
      makeResponse({ statuscode: 'TXN', payment_link: 'https://pg.example.test/pay/ok' }),
    )

    await addMoneyService.initiatePayment({
      planCode: 'zwitch',
      portalId: 5,
      amount: 100,
      settlementType: 'INSTANT',
    })
    const zwitchBody = globalThis.fetch.mock.calls[0][1].body
    expect(zwitchBody.get('redirect_url')).toContain('/user/services/add-money')
    expect(zwitchBody.get('furl')).toBeNull()

    await addMoneyService.initiatePayment({
      planCode: 'payucruise',
      portalId: 12,
      amount: 100,
      settlementType: 'INSTANT',
    })
    const cruiseBody = globalThis.fetch.mock.calls[1][1].body
    expect(cruiseBody.get('redirectUrl')).toMatch(/\?txnid=NYR132\d+$/)
  })

  it('sends customer_* fields and redirect_url for premiumpg4', async () => {
    vi.stubEnv('VITE_PG_PREMIUM_4_ENDPOINT', '/pg/premium4')
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: '132',
      name: 'Chirag',
      mobile: '9104202120',
      email: 'test@example.com',
      authProvider: 'digiphonepay',
    })
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ statuscode: 'TXN', payment_link: 'https://pg.example.test/pay/p4' }),
    )

    await addMoneyService.initiatePayment({
      planCode: 'premiumpg4',
      portalId: 24,
      amount: 120,
      settlementType: 'INSTANT',
    })

    const body = globalThis.fetch.mock.calls[0][1].body
    expect(body.get('customer_name')).toBe('Chirag')
    expect(body.get('customer_phone')).toBe('9104202120')
    expect(body.get('customer_email')).toBe('test@example.com')
    expect(body.get('redirect_url')).toContain('/user/services/add-money')
  })

  it('fetches and normalizes invoice via verifyPaymentStatus without leaking sensitive fields', async () => {
    vi.stubEnv('VITE_ADD_MONEY_STATUS_ENDPOINT', '/invoice-endpoint')
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Report Fetch successfully!',
        data: {
          id: 397852,
          txnid: 'T1321798195560767',
          amount: '103.00',
          charge: '0.00',
          status: 'pending',
          product: 'payu-education',
          created_at: '25/12/26 16:16',
          user: {
            name: 'Chirag Bambhaniya',
            shopname: 'chiragartist',
            mobile: '9104202120',
            password_old: 'should-not-leak',
            tpin: 1234,
          },
        },
      }),
    )

    const invoice = await addMoneyService.verifyPaymentStatus('T1321798195560767')
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}/invoice-endpoint`)
    expect(opts.body.get('txnid')).toBe('T1321798195560767')
    expect(invoice.txnId).toBe('T1321798195560767')
    expect(invoice.product).toBe('Add Money (NYRO 1)')
    expect(invoice.shopName).toBe('chiragartist')
    expect(invoice.status).toBe('Pending')
    expect(JSON.stringify(invoice)).not.toContain('should-not-leak')
  })
})
