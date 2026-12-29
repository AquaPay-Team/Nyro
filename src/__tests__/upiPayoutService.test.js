import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { isValidUpiVpa, upiPayoutService } from '../services/services/upiPayoutService'

const MOCK_ENDPOINT = 'https://example.test/api/v2/service/axis/upi-payout'
const MOCK_TOKEN = 'test-token-upi-123'

describe('upiPayoutService', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_UPI_PAYOUT_ENDPOINT', MOCK_ENDPOINT)
    vi.stubEnv('VITE_PORTAL_TOKEN', MOCK_TOKEN)
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: 2578,
      email: 'abc@gmail.com',
      mobile: '8949012308',
      authProvider: 'digiphonepay',
    })
    vi.spyOn(tokenStorage, 'getToken').mockReturnValue(MOCK_TOKEN)
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('validates UPI VPA format', () => {
    expect(isValidUpiVpa('karangehlot5686-2@okicici')).toBe(true)
    expect(isValidUpiVpa('invalid-upi')).toBe(false)
    expect(isValidUpiVpa('')).toBe(false)
  })

  it('posts JSON payload with auto-populated purpose, email_id, mobile, and NYR txnid', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'UPI Payout initiated successfully',
          data: { status: 'Success', utr: 'UTR999888' },
        }),
    })

    const res = await upiPayoutService.initiateUpiPayout({
      amount: '100',
      upiVpa: 'karangehlot5686-2@okicici',
      beneficiaryName: 'BOB',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(MOCK_ENDPOINT)
    expect(opts.method).toBe('POST')
    expect(opts.headers.Authorization).toBe(`Bearer ${MOCK_TOKEN}`)
    expect(opts.headers['Content-Type']).toBe('application/json')

    const sent = JSON.parse(opts.body)
    expect(sent.amount).toBe('100')
    expect(sent.upi_vpa).toBe('karangehlot5686-2@okicici')
    expect(sent.beneficiary_name).toBe('BOB')
    expect(sent.purpose).toBe('UPI Payout')
    expect(sent.email_id).toBe('abc@gmail.com')
    expect(sent.mobile).toBe('8949012308')
    expect(sent.txnid).toMatch(/^NYR2578\d+$/)

    expect(res.status).toBe('Success')
    expect(res.utr).toBe('UTR999888')
  })

  it('throws on upstream ERR response', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'ERR',
          message: 'Insufficient wallet balance',
        }),
    })

    await expect(
      upiPayoutService.initiateUpiPayout({
        amount: '100',
        upiVpa: 'test@okicici',
        beneficiaryName: 'Test User',
      }),
    ).rejects.toThrow('Insufficient wallet balance')
  })
})
