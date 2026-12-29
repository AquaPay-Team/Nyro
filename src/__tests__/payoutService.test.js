import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { payoutService } from '../services/payout/payoutService'

const MOCK_BASE_URL = 'https://provider.example.test/api'
const MOCK_ENDPOINT = '/payout-endpoint'
const MOCK_BENE_REGISTER_ENDPOINT = '/mock-bene-register'
const MOCK_TOKEN = 'test-provider-token-123'

function makeResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }
}

describe('payoutService', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', MOCK_BASE_URL)
    vi.stubEnv('VITE_PAYOUT_ENDPOINT', MOCK_ENDPOINT)
    vi.stubEnv('VITE_PAYOUT_BENE_REGISTER_ENDPOINT', MOCK_BENE_REGISTER_ENDPOINT)
    vi.stubEnv('VITE_PORTAL_TOKEN', MOCK_TOKEN)
    vi.restoreAllMocks()
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('sends POST FormData with Bearer token and does not clear tokenStorage on 401', async () => {
    const clearSpy = vi.spyOn(tokenStorage, 'clear')
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ statuscode: '401', message: 'Unauthorized provider token' }, 401),
    )

    await expect(payoutService.listBanks()).rejects.toThrow('Unauthorized provider token')

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, options] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_ENDPOINT}`)
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe(`Bearer ${MOCK_TOKEN}`)
    expect(options.body).toBeInstanceOf(FormData)
    expect(options.body.get('type')).toBe('allbanks')
    expect(clearSpy).not.toHaveBeenCalled()
  })

  it('rejects upstream ERR/FAL/FAIL and 500 responses instead of returning empty arrays', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ statuscode: 'ERR', message: 'Upstream bank error' }, 200),
    )
    await expect(payoutService.listBanks()).rejects.toThrow('Upstream bank error')

    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ statuscode: 'FAL', message: 'Request failed' }, 200),
    )
    await expect(payoutService.listBanks()).rejects.toThrow('Request failed')

    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ statuscode: 'FAIL', message: 'Hard failure' }, 200),
    )
    await expect(payoutService.listBanks()).rejects.toThrow('Hard failure')

    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({ message: 'Server error' }, 500),
    )
    await expect(payoutService.listBanks()).rejects.toThrow('Server error')
  })

  it('does not synthesize BNF-* fallback IDs when beneficiary ID is missing', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: [
          {
            name: 'Test Customer',
            mobile: '7738647711',
            bankname: 'STATE BANK OF INDIA',
            accountno: '123456789012',
            ifsccode: 'SBIN0004343',
            is_verified: false,
          },
        ],
      }),
    )

    const result = await payoutService.lookupCustomer('7738647711')
    expect(result.beneficiaries).toHaveLength(1)
    expect(result.beneficiaries[0].id).toBe('')
  })

  it('throws before calling fetch when beneficiary ID is missing in registerBeneficiary and initiatePayout', async () => {
    await expect(
      payoutService.registerBeneficiary({ payoutId: '', email: 'test@example.com' }),
    ).rejects.toThrow(/ID is missing/i)

    await expect(
      payoutService.initiatePayout({ payoutId: '', amount: 100, mode: 'IMPS' }),
    ).rejects.toThrow(/ID is missing/i)

    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it('calls env-configured beneficiary register endpoint with payout_id, email_id, and txnid and surfaces ERR messages', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Beneficiary registered successfully',
        data: {
          account_number: '7912985654',
          bank_name: 'KOTAK MAHINDRA BANK LTD',
          bene_code: 'NX1322009856546b9d578d',
          beneficiary_name: 'Shubham Diwakar',
          email_id: 'shubhamdiwakar005@gmail.com',
          ifsc: 'KKBK0RTGSMI',
          mobile: '7738647711',
        },
      }),
    )

    const registered = await payoutService.registerBeneficiary({
      payoutId: 20099,
      email: 'shubhamdiwakar005@gmail.com',
      profileId: 132,
    })

    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_BENE_REGISTER_ENDPOINT}`)
    expect(opts.method).toBe('POST')
    expect(opts.body.get('payout_id')).toBe('20099')
    expect(opts.body.get('email_id')).toBe('shubhamdiwakar005@gmail.com')
    expect(opts.body.get('txnid')).toMatch(/^NYR132\d+$/)
    expect(registered.beneCode).toBe('NX1322009856546b9d578d')

    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'ERR',
        message:
          'Beneficiary already exists with BeneCode: NX1322009856546b9d578d. Please use beneficiary enquiry to check the status.',
      }),
    )
    await expect(
      payoutService.registerBeneficiary({
        payoutId: 20099,
        email: 'shubhamdiwakar005@gmail.com',
      }),
    ).rejects.toThrow(/Beneficiary already exists with BeneCode/i)

    vi.stubEnv('VITE_PAYOUT_BENE_REGISTER_ENDPOINT', '')
    await expect(
      payoutService.registerBeneficiary({
        payoutId: 20099,
        email: 'shubhamdiwakar005@gmail.com',
      }),
    ).rejects.toThrow(/VITE_PAYOUT_BENE_REGISTER_ENDPOINT is missing/i)
  })

  it('uses lowercase mode, NYR<profileId> txnid, accepts TXP, and rejects inner TXF', async () => {
    vi.stubEnv('VITE_PAYOUT_INITIATE_ENDPOINT', '/payout/initiate-endpoint')
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXP',
        message: 'Transaction pending',
        data: {
          statuscode: 'TXP',
          data: {
            apiTxnId: 'API-TXN-999',
            utr: 'UTR123456789',
            amount: '250.00',
            beneficiaryName: 'Vibhor',
          },
        },
      }),
    )

    const res = await payoutService.initiatePayout({
      payoutId: 19517,
      profileId: 132,
      amount: 250,
      mode: 'IMPS',
    })

    const [, opts] = globalThis.fetch.mock.calls[0]
    expect(opts.body.get('transfer_mode')).toBe('IMPS')
    expect(opts.body.get('txnid')).toMatch(/^NYR132\d+$/)
    expect(res.outcome).toBe('initiated')
    expect(res.statuscode).toBe('TXP')
    expect(res.apiTxnId).toBe('API-TXN-999')
    expect(res.utr).toBe('UTR123456789')

    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: {
          statuscode: 'TXF',
          message: 'Bank rejected transfer',
        },
      }),
    )
    await expect(
      payoutService.initiatePayout({
        payoutId: 19517,
        profileId: 132,
        amount: 250,
        mode: 'IMPS',
      }),
    ).rejects.toThrow('Bank rejected transfer')
  })

  it('preserves customer limit fields from payoutlist', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: [
          {
            id: 19516,
            user_id: 132,
            name: 'Shubham diwakar',
            mobile: '7738647711',
            total_limit: 200000,
            used_limit: '500.00',
            remaining_limit: 199500,
          },
        ],
      }),
    )

    const result = await payoutService.lookupCustomer('7738647711')
    const [, lookupOpts] = globalThis.fetch.mock.calls[0]
    expect(lookupOpts.body.get('type')).toBe('payoutlist')
    expect(lookupOpts.body.get('mobile')).toBe('7738647711')
    expect(lookupOpts.body.get('payout_type')).toBe('nixafin_v3')
    expect(result.customer.totalLimit).toBe(200000)
    expect(result.customer.usedLimit).toBe(500)
    expect(result.customer.remainingLimit).toBe(199500)
  })
})
