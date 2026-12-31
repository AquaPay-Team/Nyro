import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tokenStorage } from '../core/http/apiClient'
import { walletService } from '../services/wallet/walletService'

describe('walletService RuPay UPI integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', 'https://provider.example/public/api')
    vi.stubEnv('VITE_RUPAY_QR_ENDPOINT', '/service/payin/rupayqr/qr')
    vi.stubEnv('VITE_RUPAY_LOAD_ENDPOINT', '/service/payin/rupayqr')
    vi.spyOn(tokenStorage, 'getUser').mockReturnValue({
      id: 2578,
      authProvider: 'digiphonepay',
    })
    vi.spyOn(tokenStorage, 'getToken').mockReturnValue('test-bearer-token')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('fetches RuPay QR image via POST with Bearer token and resolves relative path', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        statuscode: 'TXN',
        message: 'QR fetched successfully',
        qr_image: 'uploads/rupay-qr.jpg',
      }),
    })

    const res = await walletService.getRupayQr()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example/public/api/service/payin/rupayqr/qr')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer test-bearer-token')
    expect(options.body).toBeUndefined()
    expect(res.qr_image).toBe('https://provider.example/public/uploads/rupay-qr.jpg')
  })

  it('returns absolute qr_image URL unchanged and surfaces ERR responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          statuscode: 'TXN',
          data: { qr_image: 'https://cdn.example/qr/admin.png' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          statuscode: 'ERR',
          message: 'QR unavailable',
        }),
      })

    const res = await walletService.getRupayQr()
    expect(res.qr_image).toBe('https://cdn.example/qr/admin.png')

    await expect(walletService.getRupayQr()).rejects.toThrow('QR unavailable')
  })

  it('submits RuPay load request as multipart FormData with required fields', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        statuscode: 'TXN',
        message: 'Load request submitted successfully',
        data: { id: 12 },
      }),
    })

    const receiptFile = new File(['png-bytes'], 'slip.png', { type: 'image/png' })
    const res = await walletService.submitRupayLoad({
      amount: '500.00',
      utr: '123456789012',
      slipFile: receiptFile,
      slipFileName: 'slip.png',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example/public/api/service/payin/rupayqr')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer test-bearer-token')
    expect(options.headers['Content-Type']).toBeUndefined()
    expect(options.body).toBeInstanceOf(FormData)

    expect(options.body.get('txnid')).toMatch(/^NYR2578\d+$/)
    expect(options.body.get('amount')).toBe('500.00')
    expect(options.body.get('utr')).toBe('123456789012')
    expect(options.body.get('settlement_type')).toBe('instant')
    expect(options.body.get('receipt')).toBeInstanceOf(File)
    expect(options.body.get('receipt').name).toBe('slip.png')
    expect(res).toEqual({ id: 12 })
  })

  it('throws upstream error message when RuPay load submission returns ERR', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        statuscode: 'ERR',
        message: 'Duplicate UTR reference',
      }),
    })

    const receiptFile = new File(['png-bytes'], 'slip.png', { type: 'image/png' })
    await expect(
      walletService.submitRupayLoad({
        amount: '100.00',
        utr: '999999999999',
        slipFile: receiptFile,
        slipFileName: 'slip.png',
      }),
    ).rejects.toThrow('Duplicate UTR reference')
  })

  it('rejects RuPay load submission when receipt file is missing', async () => {
    await expect(
      walletService.submitRupayLoad({
        amount: '100.00',
        utr: '123456789012',
        slipFile: null,
      }),
    ).rejects.toThrow('Please attach the payment slip screenshot.')
  })
})
