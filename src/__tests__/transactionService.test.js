import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { normalizeStatementRow, transactionService } from '../services/transactions/transactionService'

const MOCK_BASE_URL = 'https://provider.example.test/api'
const MOCK_ENDPOINT = '/statement-endpoint'
const MOCK_MAIN_ENDPOINT = '/statement-main-endpoint'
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
    vi.stubEnv('VITE_STATEMENT_MAIN_ENDPOINT', MOCK_MAIN_ENDPOINT)
    vi.stubEnv('VITE_BBPS_REPORT_ENDPOINT', '')
    vi.stubEnv('VITE_PAYOUT_REPORT_ENDPOINT', '')
    vi.stubEnv('VITE_ADD_MONEY_REPORT_ENDPOINT', '')
    vi.stubEnv('VITE_COMMISSION_REPORT_ENDPOINT', '')
    vi.stubEnv('VITE_RUPAY_REPORT_ENDPOINT', '')
    vi.stubEnv('VITE_UPI_PAYOUT_REPORT_ENDPOINT', '')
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
    expect(normalized.product).toBe('NIXAFIN_V3_PAYOUT')
    expect(JSON.stringify(normalized)).not.toContain('should-not-leak')
  })

  it('formats Add Money PG codes as Add Money (NYRO/Premium X) labels', () => {
    expect(
      normalizeStatementRow({ id: 1, product: 'payu-education', status: 'pending' }).product,
    ).toBe('Add Money (NYRO 1)')
    expect(
      normalizeStatementRow({ id: 2, product: 'zwitch', status: 'pending' }).product,
    ).toBe('Add Money (NYRO 2)')
    expect(
      normalizeStatementRow({ id: 3, product: 'easebuzz', status: 'pending' }).product,
    ).toBe('Add Money (NYRO 3)')
    expect(
      normalizeStatementRow({ id: 4, product: 'payucruise', status: 'pending' }).product,
    ).toBe('Add Money (NYRO 4)')
    expect(
      normalizeStatementRow({ id: 5, product: 'premiumpg4', status: 'pending' }).product,
    ).toBe('Add Money (Premium 3)')
    expect(
      normalizeStatementRow({ id: 6, product: 'premiumpg7', status: 'pending' }).product,
    ).toBe('Add Money (Premium 5)')
    expect(
      normalizeStatementRow({
        id: 7,
        product: 'dmt',
        provider: { name: 'Account Verify' },
        status: 'success',
      }).product,
    ).toBe('Account Verify')
    expect(
      normalizeStatementRow({
        id: 8,
        product: 'pos_fund_request',
        provider: { name: 'POS Fund request' },
        status: 'success',
      }).product,
    ).toBe('POS Fund request')
    expect(
      normalizeStatementRow({
        id: 9,
        product: 'nixafin_v3_payout',
        provider: { name: '100 - 10000' },
        status: 'success',
      }).product,
    ).toBe('NIXAFIN_V3_PAYOUT')
    expect(
      normalizeStatementRow({
        id: 10,
        product: 'settlement',
        provider: { name: '100 - 10000' },
        status: 'success',
      }).product,
    ).toBe('NIXAFIN_V3_PAYOUT')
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
      from_date: '2026-12-22',
      to_date: '2026-12-22',
      product: 'dmt',
    })
    expect(res.total).toBe(1)
    expect(res.items[0].txnId).toBe('NYR1321700000')
    expect(res.items[0].status).toBe('Pending')
  })

  it('calls POST FormData statement/main and parses nested Laravel paginator for listStatements(main)', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Main Statement fetched successfully',
        data: {
          current_page: 1,
          per_page: 10,
          last_page: 192,
          total: 1915,
          data: [
            {
              id: 397469,
              txnid: 'T1321798117681604',
              amount: '100.00',
              charge: '15.00',
              opening_balance: '124.68',
              closing_balance: '9.68',
              status: 'success',
              trans_type: 'debit',
              product: 'nixafin_v3_payout',
              created_at: '24/12/26 18:38',
              provider: { name: '100 - 10000', code: 'nixafin_v3_1', type: 'nixafin_v3' },
            },
          ],
        },
      }),
    )

    const res = await transactionService.listStatements({
      ledgerType: 'main',
      page: 1,
      limit: 10,
      fromDate: '2026-12-25',
      toDate: '2026-12-25',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_MAIN_ENDPOINT}`)
    expect(opts.method).toBe('POST')
    expect(opts.headers.Authorization).toBe(`Bearer ${MOCK_TOKEN}`)
    expect(opts.body).toBeInstanceOf(FormData)
    expect(opts.body.get('user_id')).toBe('132')
    expect(opts.body.get('settlement_type')).toBe('instant')
    expect(opts.body.get('page')).toBe('1')
    expect(opts.body.get('per_page')).toBe('10')
    expect(opts.body.get('date_from')).toBe('2026-12-25')
    expect(opts.body.get('date_to')).toBe('2026-12-25')
    expect(res.total).toBe(1915)
    expect(res.items[0].product).toBe('NIXAFIN_V3_PAYOUT')
    expect(res.items[0].debit).toBe('- 115')
    expect(res.items[0].isCredit).toBe(false)
  })

  it('uses statement/main for dashboard transactionService.list() when configured', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: {
          current_page: 1,
          per_page: 20,
          last_page: 1,
          total: 1,
          data: [
            {
              id: 397468,
              txnid: 'T1321798117346405',
              amount: '105.00',
              status: 'pending',
              trans_type: 'none',
              product: 'easebuzz',
              created_at: '24/12/26 18:32',
            },
          ],
        },
      }),
    )

    const res = await transactionService.list({ page: 1, limit: 20 })
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_MAIN_ENDPOINT}`)
    expect(opts.body).toBeInstanceOf(FormData)
    expect(res.total).toBe(1)
    expect(res.items[0].product).toBe('Add Money (NYRO 3)')
  })

  it('omits user_id when stored user id is a 10-digit mobile placeholder', async () => {
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: '9104202120',
      authProvider: 'digiphonepay',
    })
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        data: { current_page: 1, per_page: 10, last_page: 1, total: 0, data: [] },
      }),
    )

    await transactionService.listStatements({ ledgerType: 'main', page: 1, limit: 10 })
    const [, opts] = globalThis.fetch.mock.calls[0]
    expect(opts.body.get('user_id')).toBeNull()
  })

  it('calls POST FormData bbpscc/report for listReports(bbps) when VITE_BBPS_REPORT_ENDPOINT is configured', async () => {
    const mockBbpsReportUrl = 'https://example.test/api/service/bbpscc/report'
    vi.stubEnv('VITE_BBPS_REPORT_ENDPOINT', mockBbpsReportUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Reports fetched successfully',
        filters: { from_date: '2026-12-29', to_date: '2026-12-29', status: null, search: null, user_id: null },
        data: [],
        pagination: { current_page: 1, last_page: 1, per_page: 50, total: 0, next_page: null, prev_page: null },
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'bbps',
      page: 1,
      limit: 50,
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockBbpsReportUrl)
    expect(opts.method).toBe('POST')
    expect(opts.headers.Authorization).toBe(`Bearer ${MOCK_TOKEN}`)
    expect(opts.body).toBeInstanceOf(FormData)
    expect(opts.body.get('type')).toBe('report')
    expect(opts.body.get('page')).toBe('1')
    expect(opts.body.get('per_page')).toBe('50')
    expect(opts.body.get('from_date')).toBe('2026-12-29')
    expect(opts.body.get('to_date')).toBe('2026-12-29')
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
    expect(res.pagination?.per_page).toBe(50)
  })

  it('calls POST FormData dmt/report for listReports(payout) when VITE_PAYOUT_REPORT_ENDPOINT is configured', async () => {
    const mockPayoutReportUrl = 'https://example.test/api/service/dmt/report'
    vi.stubEnv('VITE_PAYOUT_REPORT_ENDPOINT', mockPayoutReportUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Reports fetched successfully',
        filters: { from_date: '2026-12-29', to_date: '2026-12-29', status: null, search: null, user_id: null },
        data: [],
        pagination: { current_page: 1, last_page: 1, per_page: 50, total: 0, next_page: null, prev_page: null },
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'payout',
      page: 1,
      limit: 50,
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockPayoutReportUrl)
    expect(opts.method).toBe('POST')
    expect(opts.body).toBeInstanceOf(FormData)
    expect(opts.body.get('type')).toBe('report')
    expect(opts.body.get('page')).toBe('1')
    expect(opts.body.get('per_page')).toBe('50')
    expect(opts.body.get('from_date')).toBe('2026-12-29')
    expect(opts.body.get('to_date')).toBe('2026-12-29')
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
    expect(res.pagination?.per_page).toBe(50)
  })

  it('sends product "credit-card" to statement/all for listReports(cc)', async () => {
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'All statement fetched successfully',
        filters: { from_date: '2026-12-29', to_date: '2026-12-29', product: 'credit-card', status: null, search: null, user_id: null },
        data: [],
        pagination: { current_page: 1, last_page: 1, per_page: 50, total: 0, next_page: null, prev_page: null },
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'cc',
      page: 1,
      limit: 50,
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(`${MOCK_BASE_URL}${MOCK_ENDPOINT}`)
    expect(opts.method).toBe('POST')
    expect(JSON.parse(opts.body)).toMatchObject({
      page: 1,
      per_page: 50,
      from_date: '2026-12-29',
      to_date: '2026-12-29',
      product: 'credit-card',
    })
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
  })

  it('calls POST FormData payin/payu-education/report (without type) for listReports(add)', async () => {
    const mockAddReportUrl = 'https://example.test/api/service/payin/payu-education/report'
    vi.stubEnv('VITE_ADD_MONEY_REPORT_ENDPOINT', mockAddReportUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Reports fetched successfully',
        filters: { from_date: '2026-12-29', to_date: '2026-12-29', product: null, status: null, search: null, user_id: null },
        data: [],
        pagination: { current_page: 1, last_page: 1, per_page: 20, total: 0, next_page: null, prev_page: null },
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'add',
      page: 1,
      limit: 20,
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockAddReportUrl)
    expect(opts.method).toBe('POST')
    expect(opts.body).toBeInstanceOf(FormData)
    expect(opts.body.get('type')).toBeNull()
    expect(opts.body.get('page')).toBe('1')
    expect(opts.body.get('per_page')).toBe('20')
    expect(opts.body.get('from_date')).toBe('2026-12-29')
    expect(opts.body.get('to_date')).toBe('2026-12-29')
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
    expect(res.pagination?.per_page).toBe(20)
  })

  it('calls POST JSON statement/commission for listReports(comm)', async () => {
    const mockCommUrl = 'https://example.test/api/statement/commission'
    vi.stubEnv('VITE_COMMISSION_REPORT_ENDPOINT', mockCommUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Commission statement fetched successfully',
        total_amount: 0,
        data: [],
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'comm',
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockCommUrl)
    expect(opts.method).toBe('POST')
    expect(opts.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(opts.body)).toEqual({
      from_date: '2026-12-29',
      to_date: '2026-12-29',
    })
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
    expect(res.totalAmount).toBe(0)
  })

  it('calls POST JSON statement/rupayupi for listReports(rupay)', async () => {
    const mockRupayUrl = 'https://example.test/api/statement/rupayupi'
    vi.stubEnv('VITE_RUPAY_REPORT_ENDPOINT', mockRupayUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'RuPay UPI Report Fetched Successfully',
        current_page: 1,
        total_pages: 1,
        total: 0,
        data: [],
      }),
    )

    const res = await transactionService.listReports({
      reportType: 'rupay',
      page: 1,
      limit: 100,
      fromDate: '2026-12-29',
      toDate: '2026-12-29',
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockRupayUrl)
    expect(opts.method).toBe('POST')
    expect(opts.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(opts.body)).toEqual({
      from_date: '2026-12-29',
      to_date: '2026-12-29',
      limit: 100,
      page: 1,
    })
    expect(res.items).toEqual([])
    expect(res.total).toBe(0)
    expect(res.pagination).toEqual({
      current_page: 1,
      last_page: 1,
      per_page: 100,
      total: 0,
    })
  })

  it('calls POST FormData upi-payout/report for listReports(upipayout)', async () => {
    const mockUpiReportUrl = 'https://example.test/api/service/upi-payout/report'
    vi.stubEnv('VITE_UPI_PAYOUT_REPORT_ENDPOINT', mockUpiReportUrl)
    globalThis.fetch.mockResolvedValueOnce(
      makeResponse({
        statuscode: 'TXN',
        message: 'Reports fetched successfully',
        data: [
          {
            id: 396658,
            txnid: 'T1321797943712051',
            amount: '100.00',
            charge: '15.00',
            utr: '720881413566',
            status: 'success',
            trans_type: 'debit',
            product: 'upipayout',
            created_at: '22/12/26 18:18',
          },
        ],
      }),
    )

    const res = await transactionService.listReports({ reportType: 'upipayout' })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, opts] = globalThis.fetch.mock.calls[0]
    expect(url).toBe(mockUpiReportUrl)
    expect(opts.method).toBe('POST')
    expect(opts.body).toBeInstanceOf(FormData)
    expect(opts.body.get('type')).toBe('report')
    expect(res.total).toBe(1)
    expect(res.items[0].txnId).toBe('T1321797943712051')
    expect(res.items[0].status).toBe('Success')
  })
})
