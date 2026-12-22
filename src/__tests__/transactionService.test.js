import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { normalizeStatementRow, transactionService } from '../services/transactions/transactionService'

const MOCK_BASE_URL = 'https://provider.example.test/api'
const MOCK_ENDPOINT = '/statement-endpoint'
const MOCK_TOKEN = 'test-provider-token-xyz'

function makeResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  }
}

describe('transactionService statement/all integration', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', MOCK_BASE_URL)
    vi.stubEnv('VITE_STATEMENT_ALL_ENDPOINT', MOCK_ENDPOINT)
    vi.stubEnv('VITE_PORTAL_TOKEN', MOCK_TOKEN)
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: '132',
      authProvider: 'digiphonepay',
    })
    vi.spyOn(tokenStorage, 'getToken').mockReturnValue(MOCK_TOKEN)
    globalThis.fetch = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('normalizes statement rows and drops sensitive nested user fields', () => {
    const normalized = normalizeStatementRow({
      id: 396495,
      mobile: '8949012308',
      txnid: 'NYR19701132MXYH9RQEBIB6',
      amount: '100.00',
      charge: '15.00',
      utr: '635614693953',
      optional2: 'Vibhor',
      optional3: 'PUNJAB NATIONAL BANK',
      optional4: '9922000100063271',
      optional5: 'PUNB0244200',
      status: 'success',
      wallet_type: 'main',
      trans_type: 'debit',
      product: 'dmt',
      opening_balance: '289.40',
      closing_balance: '174.40',
      description: 'Transaction was Successfull',
      created_at: '22/12/26 14:34',
      user: {
        name: 'Test Merchant',
        mobile: '9100000000',
        password_old: 'should-not-leak',
        tpin: 1234,
        role: { name: 'Retailer' },
      },
      provider: { name: '100 - 10000', type: 'dmt' },
    })

    expect(normalized.txnId).toBe('NYR19701132MXYH9RQEBIB6')
    expect(normalized.utr).toBe('635614693953')
    expect(normalized.status).toBe('Success')
    expect(normalized.txnDetails).toEqual({
      type: 'bank',
      name: 'Vibhor',
      bank: 'PUNJAB NATIONAL BANK',
      acNo: '9922000100063271',
      ifsc: 'PUNB0244200',
    })
    expect(normalized.date).toBe('22/12/26')
    expect(normalized.time).toBe('14:34')
    expect(JSON.stringify(normalized)).not.toContain('should-not-leak')
  })

  it('calls POST JSON statement/all with Bearer token for listReports', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: [
          {
            id: 1,
            txnid: 'NYR1321700000',
            amount: '100.00',
            status: 'pending',
            product: 'dmt',
            created_at: '22/12/26 14:34',
          },
        ],
        pagination: { total: 1, current_page: 1, last_page: 1, per_page: 50 },
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'payout',
      fromDate: '2026-12-22',
      toDate: '2026-12-22',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_ENDPOINT}`)
    expect(opts.method).toBe('POST')
    expect(opts.headers.Authorization).toBe(`Bearer ${MOCK_TOKEN}`)
    expect(JSON.parse(opts.body)).toEqual({
      page: 1,
      per_page: 50,
      settlement_type: 'all',
      from_date: '2026-12-22',
      to_date: '2026-12-22',
      product: 'dmt',
    })
    expect(res.total).toBe(1)
    expect(res.items[0].txnId).toBe('NYR1321700000')
    expect(res.items[0].status).toBe('Pending')
  })
})
