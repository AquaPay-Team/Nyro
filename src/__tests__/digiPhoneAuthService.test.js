import { afterEach, describe, expect, it, vi } from 'vitest'
import { digiPhoneAuthService } from '../services/auth/digiPhoneAuthService'
import { authService } from '../services/auth/authService'
import { apiClient, tokenStorage } from '../core/http/apiClient'

describe('digiPhoneAuthService (Frontend-only /auth/login with RT role)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    tokenStorage.clear()
  })

  it('sends OTP via env-configured login endpoint without calling backend /api', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_AUTH_LOGIN_ENDPOINT', '/auth/login')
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
    expect(url).toBe('https://provider.example.test/api/auth/login')
    expect(init.method).toBe('POST')
    expect(init.body.get('mobile')).toBe('9104202120')
    expect(init.body.get('password')).toBe('secret-password')
    expect(init.body.get('via')).toBe('otp')

    expect(step1.requiresOtp).toBe(true)
    expect(step1.otpAlreadySent).toBe(true)
    expect(step1.user.role).toBe('RT')
  })

  it('verifies OTP, returns token + RT role, and skips /me & /logout API hits', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_DIGIPHONE_BASE_URL', 'https://provider.example.test/api')
    vi.stubEnv('VITE_AUTH_LOGIN_ENDPOINT', '/auth/login')
    const apiPostSpy = vi.spyOn(apiClient, 'post')
    const apiGetSpy = vi.spyOn(apiClient, 'get')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 200,
          token: '178111|sample-login-token',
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
    expect(url).toBe('https://provider.example.test/api/auth/login')
    expect(init.body.get('mobile')).toBe('9104202120')
    expect(init.body.get('password')).toBe('secret-password')
    expect(init.body.get('via')).toBe('otp')
    expect(init.body.get('value')).toBe('261911')

    expect(res.token).toBe('178111|sample-login-token')
    expect(res.user).toMatchObject({
      mobile: '9104202120',
      role: 'RT',
      role_slug: 'RT',
      role_id: 8,
      kyc_status: 'approved',
      authProvider: 'digiphonepay',
    })
    expect(tokenStorage.getToken()).toBe('178111|sample-login-token')

    const meUser = await authService.getMe()
    expect(meUser.role).toBe('RT')
    await authService.logout()
    expect(tokenStorage.getToken()).toBeNull()

    expect(apiPostSpy).not.toHaveBeenCalled()
    expect(apiGetSpy).not.toHaveBeenCalled()
  })

  it('sends forgot-password OTP via VITE_FORGOT_PASSWORD_ENDPOINT and accepts TXNOTP', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_FORGOT_PASSWORD_ENDPOINT', 'https://provider.example.test/api/auth/forget-password')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXNOTP',
          message: 'OTP sent successfully via SMS, WhatsApp and Email.',
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await authService.forgotPassword({ identifier: '8949012308' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example.test/api/auth/forget-password')
    expect(init.method).toBe('POST')
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(init.body)).toEqual({ mobile: '8949012308' })
    expect(res.statuscode).toBe('TXNOTP')
    expect(res.message).toBe('OTP sent successfully via SMS, WhatsApp and Email.')
  })

  it('resets password via FormData (mobile, otp, password) on VITE_FORGOT_PASSWORD_ENDPOINT', async () => {
    vi.stubEnv('VITE_AUTH_MODE', 'digiphonepay')
    vi.stubEnv('VITE_FORGOT_PASSWORD_ENDPOINT', 'https://provider.example.test/api/auth/forget-password')

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          statuscode: 'TXN',
          message: 'Password reset successfully',
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await authService.resetPassword({
      mobile: '8949012308',
      otp: '123456',
      newPassword: 'NewPassword@123',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://provider.example.test/api/auth/forget-password')
    expect(init.method).toBe('POST')
    expect(init.body).toBeInstanceOf(FormData)
    expect(init.body.get('mobile')).toBe('8949012308')
    expect(init.body.get('otp')).toBe('123456')
    expect(init.body.get('password')).toBe('NewPassword@123')
    expect(res.statuscode).toBe('TXN')
    expect(res.message).toBe('Password reset successfully')
  })
})
