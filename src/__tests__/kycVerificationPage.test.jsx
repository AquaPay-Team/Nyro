import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../core/auth/AuthProvider'
import KycVerificationPage from '../pages/kyc/KycVerificationPage'
import Step2AadhaarAuth from '../features/kyc/components/Step2AadhaarAuth'
import Step3PanVerification from '../features/kyc/components/Step3PanVerification'
import Step5MediaUploads from '../features/kyc/components/Step5MediaUploads'
import Step6Agreements from '../features/kyc/components/Step6Agreements'
import { KYC_STATUSES } from '../features/kyc/model/kycStatus'
import { kycApi } from '../features/kyc/api/kycApi'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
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
    vi.spyOn(kycApi, 'getStatus').mockResolvedValue({
      hasCase: false,
      status: KYC_STATUSES.NOT_SUBMITTED,
      completedSteps: [],
      currentStep: 1,
      formData: {
        fullName: 'Karan Gehlot',
        phone: '9104202120',
        email: 'KaranGehlot2002@gmail.com',
        businessType: 'Sole Proprietorship',
        shopAddress: 'Station Road, Jodhpur',
      },
    })
    vi.spyOn(kycApi, 'saveBasicDetails').mockResolvedValue({ success: true })
    vi.spyOn(kycApi, 'requestStep1Otp').mockResolvedValue({ success: true })
    vi.spyOn(kycApi, 'verifyStep1Otp').mockResolvedValue({ verified: true, stepCompleted: 1 })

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
    for (let i = 1; i <= 6; i++) {
      fireEvent.change(screen.getByLabelText(`KYC OTP digit ${i}`), {
        target: { value: String(i) },
      })
    }
    fireEvent.click(screen.getByRole('button', { name: /Verify & Continue to Step 2/i }))

    expect(
      await screen.findByText('Step 2: Aadhaar Authentication (DigiLocker)', {}, { timeout: 8000 }),
    ).toBeTruthy()
  }, 20000)

  it('renders KycRejectedView and restarts from Step 5 keeping Steps 1-4 locked', async () => {
    vi.spyOn(kycApi, 'getStatus').mockResolvedValue({
      hasCase: true,
      status: KYC_STATUSES.REJECTED,
      rejectionReason: 'Document photo blurred.',
      completedSteps: [1, 2, 3, 4],
      currentStep: 5,
    })
    vi.spyOn(kycApi, 'restartMedia').mockResolvedValue({
      status: KYC_STATUSES.PENDING,
      currentStep: 5,
      isRestartFlow: true,
    })
    vi.spyOn(kycApi, 'getMediaStatus').mockResolvedValue({ media: {} })

    renderKycPage({ kycStatus: KYC_STATUSES.REJECTED })

    expect(await screen.findByText('KYC Verification Rejected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Restart KYC \(From Step 5\)/i }))

    expect(await screen.findByText('Upload Documents')).toBeTruthy()

    // Step 1-4 stepper buttons should be locked/disabled
    const step1Button = screen.getByRole('button', { name: /Step 1/i })
    expect(step1Button.hasAttribute('disabled')).toBe(true)
  })

  it('renders KycSuccessView pending Admin approval when KYC status is under_review', async () => {
    vi.spyOn(kycApi, 'getStatus').mockResolvedValue({
      hasCase: true,
      status: KYC_STATUSES.UNDER_REVIEW,
      completedSteps: [1, 2, 3, 4, 5, 6, 7],
      currentStep: 7,
    })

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

  it('automatically syncs Step 2 Aadhaar status when returning focus to the KYC tab', async () => {
    const statusSpy = vi.spyOn(kycApi, 'getAadhaarStatus').mockResolvedValueOnce({
      status: 'verified',
      aadhaar: {
        verifiedName: 'KARAN GEHLOT',
        maskedIdentifier: '•••• •••• 7788',
      },
    })
    const onChangeMock = vi.fn()
    const onCompleteMock = vi.fn()

    render(
      <Step2AadhaarAuth
        formData={{ fullName: 'Karan Gehlot', aadhaarVerified: false }}
        onChange={onChangeMock}
        onStepComplete={onCompleteMock}
      />,
    )

    expect(statusSpy).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('focus'))

    await waitFor(() => {
      expect(onChangeMock).toHaveBeenCalledWith(
        expect.objectContaining({
          aadhaarVerified: true,
          aadhaarVerifiedName: 'KARAN GEHLOT',
          aadhaarMasked: '•••• •••• 7788',
        }),
      )
      expect(onCompleteMock).toHaveBeenCalledWith(2, false)
    })

    statusSpy.mockRestore()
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

  it('accepts backend-locked +91 prefixed mobile numbers in Step 1 Basic Merchant Details', async () => {
    const getStatusSpy = vi.spyOn(kycApi, 'getStatus').mockResolvedValue({
      hasCase: true,
      status: KYC_STATUSES.PENDING,
      completedSteps: [],
      currentStep: 1,
      formData: {
        fullName: 'Viral',
        phone: '+917412932565',
        email: 'viral1@gmail.com',
        businessType: 'Sole Proprietorship',
        shopAddress: 'RAJAI COLONY JALORE CHORAYA SUMERPUR',
      },
    })
    const saveSpy = vi.spyOn(kycApi, 'saveBasicDetails').mockResolvedValue({ success: true })
    const otpSpy = vi.spyOn(kycApi, 'requestStep1Otp').mockResolvedValue({ success: true })

    renderKycPage({ kycStatus: KYC_STATUSES.PENDING })

    expect(await screen.findByText('Step 1: Basic Merchant Details')).toBeTruthy()
    expect(screen.getByLabelText(/Mobile Number/i).value).toBe('+917412932565')

    fireEvent.click(screen.getByRole('button', { name: /Continue to Step 2/i }))

    expect(await screen.findByText('Verify Contact Details (OTP)', {}, { timeout: 8000 })).toBeTruthy()
    expect(screen.queryByText(/Enter a valid 10-digit mobile number/i)).toBeNull()
    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: '7412932565',
      }),
    )

    getStatusSpy.mockRestore()
    saveSpy.mockRestore()
    otpSpy.mockRestore()
  })

  it('requires user consent confirmation before uploading video in Step 5 Consent Media Player and supports sequential uploads', async () => {
    const mediaStatusSpy = vi.spyOn(kycApi, 'getMediaStatus').mockResolvedValue({ media: {} })
    const uploadSpy = vi.spyOn(kycApi, 'uploadMedia').mockImplementation(async ({ file, assetType }) => ({
      assetType,
      status: 'uploaded',
      fileName: file.name,
    }))

    const origCreateObjectURL = URL.createObjectURL
    const origRevokeObjectURL = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => 'blob:http://localhost/mock-media-preview')
    URL.revokeObjectURL = vi.fn()

    const onStepCompleteMock = vi.fn()
    const onNextMock = vi.fn()

    try {
      const { container } = render(
        <Step5MediaUploads
          formData={{
            fullName: 'Chauhan Meet',
            aadhaarVerifiedName: 'Chauhan Meet',
            aadhaarMasked: '•••• •••• 6508',
            panNumber: 'ABCDE1234F',
          }}
          applicantName="Chauhan Meet"
          onPrev={vi.fn()}
          onNext={onNextMock}
          onStepComplete={onStepCompleteMock}
        />,
      )

      expect(await screen.findByText('Upload Documents')).toBeTruthy()
      // Tab 1 shows multilingual consent scripts with user details
      expect(await screen.findByText(/ENGLISH — READ ALOUD ON CAMERA/i)).toBeTruthy()
      expect(screen.getByText(/हिंदी — ज़ोर से पढ़ें/i)).toBeTruthy()
      expect(screen.getByText(/ગુજરાતી — જોરથી વાંચો/i)).toBeTruthy()
      expect(screen.getAllByText('6508').length).toBeGreaterThanOrEqual(3)
      expect(screen.getAllByText('ABCDE1234F').length).toBeGreaterThanOrEqual(3)

      const continueBtn = screen.getByRole('button', { name: /Continue to Step 6/i })
      expect(continueBtn.hasAttribute('disabled')).toBe(true)

      // Move from Consent Scripts tab to Upload Files tab
      fireEvent.click(screen.getByRole('button', { name: /Proceed to Upload Documents/i }))

      // 1. Upload Selfie first
      const selfieInput = container.querySelector('input[type="file"]')
      const selfieFile = new File(['selfie-bytes'], 'selfie.jpg', { type: 'image/jpeg' })
      fireEvent.change(selfieInput, { target: { files: [selfieFile] } })

      await waitFor(() => {
        expect(uploadSpy).toHaveBeenCalledWith(expect.objectContaining({ assetType: 'selfie', file: selfieFile }))
      })

      // Consent Video Media Player shows personalized consent script
      expect(await screen.findByText('Consent Video Media Player')).toBeTruthy()
      expect(screen.getByText(/User Consent Script — Read Aloud on Camera/i)).toBeTruthy()

      // 2. Select video file -> loads preview player before upload
      const videoInput = screen.getByLabelText(/Choose consent video file/i)
      const videoFile = new File(['video-bytes'], 'consent-clip.mp4', { type: 'video/mp4' })
      fireEvent.change(videoInput, { target: { files: [videoFile] } })

      expect(await screen.findByRole('button', { name: /Play consent video/i })).toBeTruthy()
      expect(screen.getByLabelText(/Seek video timeline/i)).toBeTruthy()

      // Trying to upload without reading/checking user consent blocks submission cleanly
      fireEvent.click(screen.getByRole('button', { name: /Upload Consent Video/i }))
      expect(
        screen.getByText(/Please confirm that you have read the Consent Script before uploading your video/i),
      ).toBeTruthy()
      expect(uploadSpy).toHaveBeenCalledTimes(1)

      // Check consent box and upload video
      const consentCheckbox = screen.getByLabelText(/I have read the consent script above aloud/i)
      fireEvent.click(consentCheckbox)
      fireEvent.click(screen.getByRole('button', { name: /Upload Consent Video/i }))

      await waitFor(() => {
        expect(uploadSpy).toHaveBeenCalledWith(
          expect.objectContaining({ assetType: 'consent_video', file: videoFile }),
        )
      })

      // Playback player remains available after upload completes
      expect(await screen.findByText('Consent video ready')).toBeTruthy()
      expect(screen.getByRole('button', { name: /Play consent video/i })).toBeTruthy()

      // 3. Upload Shop Photo -> enables Continue to Step 6
      const fileInputs = container.querySelectorAll('input[type="file"]')
      const shopInput = fileInputs[fileInputs.length - 1]
      const shopFile = new File(['shop-bytes'], 'shop.jpg', { type: 'image/jpeg' })
      fireEvent.change(shopInput, { target: { files: [shopFile] } })

      await waitFor(() => {
        expect(uploadSpy).toHaveBeenCalledWith(
          expect.objectContaining({ assetType: 'shop_image', file: shopFile }),
        )
      })

      await waitFor(() => {
        expect(continueBtn.hasAttribute('disabled')).toBe(false)
      })
      fireEvent.click(continueBtn)
      expect(onStepCompleteMock).toHaveBeenCalledWith(5, true)
      expect(onNextMock).toHaveBeenCalled()
    } finally {
      mediaStatusSpy.mockRestore()
      uploadSpy.mockRestore()
      URL.createObjectURL = origCreateObjectURL
      URL.revokeObjectURL = origRevokeObjectURL
    }
  })

  it('restores saved Selfie from database media status and keeps Consent Video and Shop Photo unlocked', async () => {
    const mediaStatusSpy = vi.spyOn(kycApi, 'getMediaStatus').mockResolvedValueOnce({
      hasCase: true,
      media: {
        selfie: {
          status: 'uploaded',
          fileName: 'selfie.jpg',
          url: 'https://api.cloudinary.com/v1_1/demo/image/download?id=1',
        },
      },
    })

    try {
      render(
        <Step5MediaUploads
          applicantName="Karan Kumar"
          businessType="Sole Proprietorship"
          onPrev={vi.fn()}
          onNext={vi.fn()}
          onStepComplete={vi.fn()}
        />,
      )

      expect(await screen.findByText('Uploaded')).toBeTruthy()
      expect(screen.getByText('File: selfie.jpg')).toBeTruthy()
      expect(screen.getByAltText('1. Signatory Photo (Selfie)')).toBeTruthy()
      // Neither Consent Video nor Shop Photo is locked
      expect(screen.queryByText('Locked')).toBeNull()
      expect(screen.getByText('Consent Video Media Player')).toBeTruthy()
      expect(screen.getByRole('button', { name: /Open Camera & Mic/i })).toBeTruthy()
    } finally {
      mediaStatusSpy.mockRestore()
    }
  })

  it('renders Step 6 NYRO Agent Agreement PDF viewer with clauses, zoom controls, and acceptance flow', async () => {
    const getAgreementSpy = vi.spyOn(kycApi, 'getAgreement').mockResolvedValueOnce({
      agreementCode: 'AQUAPAY_AGENT_AGREEMENT',
      agreementVersion: 'v1.0',
      title: 'AquaPay Agent Agreement',
      clauses: [
        'I hereby undertake to use Payment Gateway services with my "user ID" only after agreeing to the online agreement on AquaPay portal.',
        'I confirm all information provided by me is correct.',
      ],
      signSection: {
        date: '19 November 2026',
        place: 'Jaipur',
        signatureName: 'Chauhan Meet',
        mobileNumber: '+919265519416',
        disclaimer: 'This is a system generated document. No physical signature required.',
      },
      isAccepted: false,
    })
    const acceptSpy = vi.spyOn(kycApi, 'acceptAgreement').mockResolvedValueOnce({ accepted: true })

    let currentForm = {
      agreedTerms: false,
      agreementCode: 'AQUAPAY_AGENT_AGREEMENT',
      agreementVersion: 'v1.0',
    }
    const onChangeMock = vi.fn((patch) => {
      currentForm = { ...currentForm, ...patch }
    })
    const onNextMock = vi.fn()
    const onStepCompleteMock = vi.fn()

    try {
      const { rerender } = render(
        <Step6Agreements
          formData={currentForm}
          onChange={onChangeMock}
          onPrev={vi.fn()}
          onNext={onNextMock}
          onStepComplete={onStepCompleteMock}
        />,
      )

      expect(await screen.findAllByText('NYRO Agent Agreement')).toBeTruthy()
      expect(screen.getAllByText(/Chauhan Meet/).length).toBeGreaterThanOrEqual(2)
      expect(screen.getByText(/online agreement on NYRO portal/i)).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Download Agreement' })).toBeTruthy()

      // Zoom control works
      expect(screen.getByText('100%')).toBeTruthy()
      fireEvent.click(screen.getByLabelText(/Zoom in agreement/i))
      expect(screen.getByText('110%')).toBeTruthy()

      const proceedBtn = screen.getByRole('button', { name: /Proceed & Continue/i })
      expect(proceedBtn.hasAttribute('disabled')).toBe(true)

      fireEvent.click(screen.getByLabelText(/I agree to all terms and conditions/i))
      rerender(
        <Step6Agreements
          formData={currentForm}
          onChange={onChangeMock}
          onPrev={vi.fn()}
          onNext={onNextMock}
          onStepComplete={onStepCompleteMock}
        />,
      )

      const enabledProceedBtn = screen.getByRole('button', { name: /Proceed & Continue/i })
      expect(enabledProceedBtn.hasAttribute('disabled')).toBe(false)
      fireEvent.click(enabledProceedBtn)

      await waitFor(() => {
        expect(acceptSpy).toHaveBeenCalledWith({
          accepted: true,
          agreementCode: 'AQUAPAY_AGENT_AGREEMENT',
          agreementVersion: 'v1.0',
        })
        expect(onStepCompleteMock).toHaveBeenCalledWith(6, true)
        expect(onNextMock).toHaveBeenCalled()
      })
    } finally {
      getAgreementSpy.mockRestore()
      acceptSpy.mockRestore()
    }
  })

  it('uses actual user name instead of Synthetic AquaPay Person in Step 5 scripts and Step 6 agreement', async () => {
    const mediaStatusSpy = vi.spyOn(kycApi, 'getMediaStatus').mockResolvedValueOnce({ media: {} })
    const getAgreementSpy = vi.spyOn(kycApi, 'getAgreement').mockResolvedValueOnce(null)

    try {
      render(
        <Step5MediaUploads
          actualName="Viral Patel"
          formData={{
            fullName: 'Synthetic AquaPay Person',
            aadhaarVerifiedName: 'Synthetic AquaPay Person',
            aadhaarMasked: '•••• •••• 9012',
            panMasked: 'XXXXXX542A',
          }}
          onPrev={vi.fn()}
          onNext={vi.fn()}
          onStepComplete={vi.fn()}
        />,
      )

      expect(await screen.findByText(/ENGLISH — READ ALOUD ON CAMERA/i)).toBeTruthy()
      expect(screen.getAllByText('Viral Patel').length).toBeGreaterThanOrEqual(3)
      expect(screen.queryByText(/Synthetic AquaPay Person/i)).toBeNull()

      cleanup()

      render(
        <Step6Agreements
          actualName="Viral Patel"
          formData={{
            fullName: 'Synthetic AquaPay Person',
            aadhaarVerifiedName: 'Synthetic AquaPay Person',
            agreedTerms: false,
          }}
          onChange={vi.fn()}
          onPrev={vi.fn()}
          onNext={vi.fn()}
          onStepComplete={vi.fn()}
        />,
      )

      expect(await screen.findAllByText('NYRO Agent Agreement')).toBeTruthy()
      expect(screen.getAllByText(/Viral Patel/).length).toBeGreaterThanOrEqual(2)
      expect(screen.queryByText(/Synthetic AquaPay Person/i)).toBeNull()
    } finally {
      mediaStatusSpy.mockRestore()
      getAgreementSpy.mockRestore()
    }
  })

  it('replaces Step 1 signup name with real Aadhaar verified name across Step 5 scripts and Step 6 agreement', async () => {
    const mediaStatusSpy = vi.spyOn(kycApi, 'getMediaStatus').mockResolvedValueOnce({ media: {} })
    const getAgreementSpy = vi.spyOn(kycApi, 'getAgreement').mockResolvedValueOnce({
      agreementCode: 'AQUAPAY_AGENT_AGREEMENT',
      agreementVersion: 'v1.0',
      signSection: {
        date: '12 December 2026',
        place: 'Jaipur',
        signatureName: 'Step 1 Signup Name',
        mobileNumber: '+919999999999',
        disclaimer: 'System generated',
      },
    })

    try {
      render(
        <Step5MediaUploads
          actualName="Step 1 Signup Name"
          formData={{
            fullName: 'Karan Aadhaar Verified',
            aadhaarVerifiedName: 'Karan Aadhaar Verified',
            aadhaarMasked: '•••• •••• 1234',
            panMasked: 'XXXXXX234F',
          }}
          onPrev={vi.fn()}
          onNext={vi.fn()}
          onStepComplete={vi.fn()}
        />,
      )

      expect(await screen.findByText(/ENGLISH — READ ALOUD ON CAMERA/i)).toBeTruthy()
      expect(screen.getAllByText('Karan Aadhaar Verified').length).toBeGreaterThanOrEqual(3)

      cleanup()

      render(
        <Step6Agreements
          actualName="Step 1 Signup Name"
          formData={{
            fullName: 'Karan Aadhaar Verified',
            aadhaarVerifiedName: 'Karan Aadhaar Verified',
            agreedTerms: false,
          }}
          onChange={vi.fn()}
          onPrev={vi.fn()}
          onNext={vi.fn()}
          onStepComplete={vi.fn()}
        />,
      )

      expect(await screen.findAllByText('NYRO Agent Agreement')).toBeTruthy()
      expect(screen.getAllByText(/Karan Aadhaar Verified/).length).toBeGreaterThanOrEqual(2)
      expect(screen.queryByText(/Step 1 Signup Name/i)).toBeNull()
    } finally {
      mediaStatusSpy.mockRestore()
      getAgreementSpy.mockRestore()
    }
  })
})
