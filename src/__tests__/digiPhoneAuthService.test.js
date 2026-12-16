import { afterEach, describe, expect, it, vi } from 'vitest'
import { digiPhoneAuthService } from '../services/auth/digiPhoneAuthService'
import { authService } from '../services/auth/authService'
import { apiClient, tokenStorage } from '../core/http/apiClient'

describe('digiPhoneAuthService (Frontend-only DigiPhonePay /auth/login with RT role)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    tokenStorage.clear()
  })

  it('sends OTP via POST /auth/login (FormData: mobile, password, via=otp) without calling backend /api', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    const apiPostSpy = vi.spyOn(apiClient, 'post')
    const apiGetSpy = vi.spyOn(apiClient, 'get')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 1300,
          message: 'OTP sent successfully via SMS, WhatsApp and Email.',
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const step1 = await authService.authenticateWithMe({
      identifier: '9104202120',
      password: 'secret-password',
    })

    expect(apiPostSpy).not.toHaveBeenCalled()
    expect(apiGetSpy).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://digiphonepay.com/public/api/auth/login')
    expect(init.method).toBe('POST')
    expect(init.body.get('mobile')).toBe('9104202120')
    expect(init.body.get('password')).toBe('secret-password')
    expect(init.body.get('via')).toBe('otp')

    expect(step1.requiresOtp).toBe(true)
    expect(step1.otpAlreadySent).toBe(true)
    expect(step1.user.role).toBe('RT')
  })

  it('verifies OTP via POST /auth/login (value=otp), returns token + RT role, and skips /me & /logout API hits', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    const apiPostSpy = vi.spyOn(apiClient, 'post')
    const apiGetSpy = vi.spyOn(apiClient, 'get')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 200,
          token: '178111|ZxUQdua1P0GksxufsSJELBU1dlzsprPHiwHj6hqLff5f3796',
          message: 'You are logged in successfully.',
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await digiPhoneAuthService.verifyLoginOtp({
      mobile: '9104202120',
      password: 'secret-password',
      otp: '261911',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://digiphonepay.com/public/api/auth/login')
    expect(init.body.get('mobile')).toBe('9104202120')
    expect(init.body.get('password')).toBe('secret-password')
    expect(init.body.get('via')).toBe('otp')
    expect(init.body.get('value')).toBe('261911')

    expect(res.token).toBe('178111|ZxUQdua1P0GksxufsSJELBU1dlzsprPHiwHj6hqLff5f3796')
    expect(res.user).toMatchObject({
      mobile: '9104202120',
      role: 'RT',
      role_slug: 'RT',
      role_id: 8,
      kyc_status: 'approved',
      authProvider: 'digiphonepay',
    })
    expect(tokenStorage.getToken()).toBe('178111|ZxUQdua1P0GksxufsSJELBU1dlzsprPHiwHj6hqLff5f3796')

    const meUser = await authService.getMe()
    expect(meUser.role).toBe('RT')
    await authService.logout()
    expect(tokenStorage.getToken()).toBeNull()

    expect(apiPostSpy).not.toHaveBeenCalled()
    expect(apiGetSpy).not.toHaveBeenCalled()
  })
})
