import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { bbpsService } from '../services/services/bbpsService'

describe('bbpsService direct DigiPhonePay integration', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_BBPS_BASE_URL', 'https://digiphonepay.com/public/api')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('fetches and normalizes credit card billers directly from DigiPhonePay', async () => {
    vi.stubEnv('VITE_BBPS_TOKEN', 'test_token_123')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          data: [
            { id: 478, category: 'Credit Card', service_operator: 'Kotak Mahindra Bank Credit Card', api_operator_code: 'KKBK' },
          ],
        }),
    })

    const billers = await bbpsService.getCreditCardBillers()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://digiphonepay.com/public/api/service/bbps-billpay/creditcard',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer test_token_123',
        }),
      }),
    )
    expect(billers).toEqual([
      {
        id: '478',
        opcode: 'KKBK',
        category: 'Credit Card',
        name: 'Kotak Mahindra Bank Credit Card',
      },
    ])
  })

  it('posts FormData to fetch-bill and maps billDueDate + fetch_id', async () => {
    vi.stubEnv('VITE_BBPS_TOKEN', 'test_token_123')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'Transaction Successful',
          fetch_id: 'TSB123456',
          customerName: 'Cardholder',
          billDate: '2026-11-25',
          billDueDate: '2026-12-16',
          billAmount: '16426.78',
        }),
    })

    const bill = await bbpsService.fetchCreditCardBill({
      opcode: 'KKBK',
      billerName: 'Kotak Mahindra Bank Credit Card',
      mobile: '7738647711',
      cardLast4: '0345',
    })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://digiphonepay.com/public/api/service/bbps-billpay/fetch-bill')
    expect(options.method).toBe('POST')
    expect(options.body.get('param1')).toBe('0345')
    expect(options.body.get('param2')).toBe('KKBK')
    expect(options.body.get('biller_id')).toBe('CREDITCARD')
    expect(options.body.get('mobile')).toBe('7738647711')
    expect(bill.dueDate).toBe('2026-12-16')
    expect(bill.totalAmount).toBe(16426.78)
    expect(bill.fetchReference).toBe('TSB123456')
  })

  it('posts FormData to bill-payment with pan, fetch_id, and opcode', async () => {
    vi.stubEnv('VITE_BBPS_TOKEN', 'test_token_123')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          status: 'Success',
          txn_id: 'TXN-99',
          utr: 'UTR-77',
        }),
    })

    const res = await bbpsService.payCreditCardBill({
      opcode: 'KKBK',
      mobile: '7738647711',
      cardLast4: '0345',
      amount: '100',
      pan: 'abcde1234f',
      fetchReference: 'TSB123456',
    })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://digiphonepay.com/public/api/service/bbps-billpay/bill-payment')
    expect(options.body.get('biller_id')).toBe('CREDITCARD')
    expect(options.body.get('param1')).toBe('0345')
    expect(options.body.get('param2')).toBe('KKBK')
    expect(options.body.get('requestId')).toMatch(/^txn_\d+_\d+$/)
    expect(options.body.get('pan')).toBe('ABCDE1234F')
    expect(options.body.get('fetch_id')).toBe('TSB123456')
    expect(options.body.get('mobile')).toBe('7738647711')
    expect(options.body.get('amount')).toBe('100')
    expect(res.status).toBe('Success')
    expect(res.txnId).toBe('TXN-99')
    expect(res.utr).toBe('UTR-77')
  })
})
