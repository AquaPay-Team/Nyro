import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../core/auth/AuthProvider'
import KycVerificationPage from '../pages/kyc/KycVerificationPage'
import Step2AadhaarAuth from '../features/kyc/components/Step2AadhaarAuth'
import Step3PanVerification from '../features/kyc/components/Step3PanVerification'
import { KYC_STATUSES } from '../features/kyc/model/kycStatus'
import { kycApi, resetMockKycCase } from '../features/kyc/api/kycApi'

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  resetMockKycCase()
})

function renderKycPage(authOverrides = {}) {
  const authValue = {
    user: {
      id: '132',
      name: 'Karan Gehlot',
      email: 'KaranGehlot2002@gmail.com',
      phone: '9104202120',
      street: 'Station Road',
      city: 'Jodhpur',
      role: 'MD',
    },
    role: 'MD',
    isAdmin: false,
    isAuthenticated: true,
    kycStatus: KYC_STATUSES.NOT_SUBMITTED,
    isKycUnlocked: false,
    logout: vi.fn(),
    updateKycStatus: vi.fn(),
    ...authOverrides,
  }

  return {
    authValue,
    ...render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/kyc']}>
          <KycVerificationPage />
        </MemoryRouter>
      </AuthContext.Provider>
    ),
  }
}

describe('KycVerificationPage', () => {
  it('progresses from Step 1 basic details into OTP verification and advances to Step 2', async () => {
    renderKycPage()

    expect(await screen.findByText('Step 1: Basic Merchant Details')).toBeTruthy()
    expect(screen.getByText('Complete Your KYC')).toBeTruthy()

    // Name, mobile, and email fetched from backend are locked in Step 1
    expect(screen.getByLabelText(/Full Name/i).disabled).toBe(true)
    expect(screen.getByLabelText(/Mobile Number/i).disabled).toBe(true)
    expect(screen.getByLabelText(/Email Address/i).disabled).toBe(true)

    // Cannot skip ahead to Step 2 before Step 1 OTP verification completes
    const step2Button = screen.getByRole('button', { name: /Aadhaar Auth/i })
    expect(step2Button.hasAttribute('disabled')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Continue to Step 2/i }))

    expect(await screen.findByText('Verify Contact Details (OTP)', {}, { timeout: 8000 })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Fill Demo OTP/i }))
    fireEvent.click(screen.getByRole('button', { name: /Verify & Continue to Step 2/i }))

    expect(
      await screen.findByText('Step 2: Aadhaar Authentication (DigiLocker)', {}, { timeout: 8000 }),
    ).toBeTruthy()
  }, 20000)

  it('renders KycRejectedView and restarts from Step 5 keeping Steps 1-4 locked', async () => {
    renderKycPage({ kycStatus: KYC_STATUSES.REJECTED })

    expect(await screen.findByText('KYC Verification Rejected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Restart KYC \(From Step 5\)/i }))

    expect(await screen.findByText('Step 5: Media Uploads & Live Video KYC')).toBeTruthy()

    // Step 1-4 stepper buttons should be locked/disabled
    const step1Button = screen.getByRole('button', { name: /Step 1/i })
    expect(step1Button.hasAttribute('disabled')).toBe(true)
  })

  it('renders KycSuccessView pending Admin approval when KYC status is under_review', async () => {
    renderKycPage({ kycStatus: KYC_STATUSES.UNDER_REVIEW })

    await waitFor(() => {
      expect(screen.getByText('KYC Verification Pending Admin Approval')).toBeTruthy()
      expect(screen.getByRole('button', { name: /Check Approval Status/i })).toBeTruthy()
      expect(screen.queryByRole('button', { name: /Proceed to Dashboard/i })).toBeNull()
    })
  })

  it('opens DigiLocker authorizationUrl in Step 2 and updates verified Aadhaar name on VERIFIED status', async () => {
    const initSpy = vi
      .spyOn(kycApi, 'initiateAadhaarSession')
      .mockResolvedValueOnce({
        sessionId: 'sess-123',
        authorizationUrl: 'https://digilocker.idto.ai/auth?state=abc',
      })
    const statusSpy = vi
      .spyOn(kycApi, 'getAadhaarStatus')
      .mockResolvedValueOnce({
        sessionId: 'sess-123',
        status: 'VERIFIED',
      })
    const kycStatusSpy = vi
      .spyOn(kycApi, 'getStatus')
      .mockResolvedValueOnce({
        hasCase: true,
        status: 'pending',
        aadhaar: {
          verifiedName: 'KARAN GEHLOT UIDAI',
          maskedIdentifier: '•••• •••• 1234',
        },
      })
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const onChangeMock = vi.fn()
    const onCompleteMock = vi.fn()

    render(
      <Step2AadhaarAuth
        formData={{ fullName: 'Karan Gehlot', aadhaarVerified: false }}
        onChange={onChangeMock}
        onStepComplete={onCompleteMock}
      />,
    )

    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /Initiate DigiLocker Aadhaar/i }))

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        'https://digilocker.idto.ai/auth?state=abc',
        '_blank',
        'noopener,noreferrer',
      )
    })

    expect(screen.getByRole('link', { name: /Open DigiLocker Link/i })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Check Verification Status/i }))

    await waitFor(() => {
      expect(onChangeMock).toHaveBeenCalledWith(
        expect.objectContaining({
          aadhaarVerified: true,
          aadhaarVerifiedName: 'KARAN GEHLOT UIDAI',
          fullName: 'KARAN GEHLOT UIDAI',
        }),
      )
      expect(onCompleteMock).toHaveBeenCalledWith(2, false)
    })

    initSpy.mockRestore()
    statusSpy.mockRestore()
    kycStatusSpy.mockRestore()
    openSpy.mockRestore()
  })

  it('surfaces backend PAN error code messages clearly and accepts verified reordered names from backend', async () => {
    const panSpy = vi.spyOn(kycApi, 'verifyPan').mockRejectedValueOnce({
      response: {
        status: 503,
        data: {
          success: false,
          message: 'Service temporarily unavailable',
          code: 'PAN_PROVIDER_UNAVAILABLE',
        },
      },
    })
    const onChangeMock = vi.fn()
    const onCompleteMock = vi.fn()

    render(
      <Step3PanVerification
        formData={{
          panNumber: 'ABCDE1234F',
          aadhaarVerifiedName: 'CHAUHAN MEET',
        }}
        onChange={onChangeMock}
        onStepComplete={onCompleteMock}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Verify PAN/i }))

    expect(
      await screen.findByText(/Unable to reach the NSDL\/IDTO PAN verification service right now/i),
    ).toBeTruthy()
    expect(screen.getByText(/PAN_PROVIDER_UNAVAILABLE/i)).toBeTruthy()

    panSpy.mockResolvedValueOnce({
      status: 'verified',
      maskedIdentifier: 'XXXXXX234F',
      verifiedName: 'MEET CHAUHAN',
    })

    fireEvent.click(screen.getByRole('button', { name: /Verify PAN/i }))

    await waitFor(() => {
      expect(onChangeMock).toHaveBeenCalledWith(
        expect.objectContaining({
          panVerified: true,
          panMatched: true,
          panMasked: 'XXXXXX234F',
          panVerifiedName: 'MEET CHAUHAN',
        }),
      )
      expect(onCompleteMock).toHaveBeenCalledWith(3, false)
    })

    panSpy.mockRestore()
  })
})
