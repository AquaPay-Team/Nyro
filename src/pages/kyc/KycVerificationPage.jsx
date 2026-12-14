import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Loader2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import { useKycStatusFlow } from '../../features/kyc/hooks/useKycStatusFlow'
import { useStep1Otp } from '../../features/kyc/hooks/useStep1Otp'
import KycHeader from '../../features/kyc/components/KycHeader'
import KycStepper from '../../features/kyc/components/KycStepper'
import Step1BasicDetails from '../../features/kyc/components/Step1BasicDetails'
import Step1OtpVerification from '../../features/kyc/components/Step1OtpVerification'
import Step2AadhaarAuth from '../../features/kyc/components/Step2AadhaarAuth'
import Step3PanVerification from '../../features/kyc/components/Step3PanVerification'
import Step4BankDetails from '../../features/kyc/components/Step4BankDetails'
import Step5MediaUploads from '../../features/kyc/components/Step5MediaUploads'
import Step6Agreements from '../../features/kyc/components/Step6Agreements'
import Step7ReviewSubmit from '../../features/kyc/components/Step7ReviewSubmit'
import KycSuccessView from '../../features/kyc/components/KycSuccessView'
import KycRejectedView from '../../features/kyc/components/KycRejectedView'
import { resolveActualPersonName } from '../../features/kyc/utils/consentScripts'

/**
 * Main 7-Step KYC Verification Orchestrator Page (/kyc & /user/kyc).
 */
export default function KycVerificationPage() {
  const { user, isAdmin, logout, updateKycStatus, verifySession } = useAuth()
  const navigate = useNavigate()

  const kyc = useKycStatusFlow()
  const step1Otp = useStep1Otp()
  const step1SubmitRef = useRef(null)
  const [step1Phase, setStep1Phase] = useState('form') // 'form' | 'otp'
  const [isRestarting, setIsRestarting] = useState(false)

  useEffect(() => {
    if (!kyc.isHydrating && kyc.view === 'approved') {
      navigate(isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD, { replace: true })
    }
  }, [kyc.isHydrating, kyc.view, isAdmin, navigate])

  const handleLogout = async () => {
    await logout()
    navigate(PATHS.LOGIN, { replace: true })
  }

  const handleProceedToOtp = async (savedPayload) => {
    setStep1Phase('otp')
    await step1Otp.requestOtp({
      phone: savedPayload.phone,
      email: savedPayload.email,
    })
  }

  const handleVerifyStep1Otp = async () => {
    const ok = await step1Otp.verifyOtp({
      phone: kyc.formData.phone,
      email: kyc.formData.email,
    })
    if (ok) {
      setStep1Phase('form')
      kyc.markStepCompleted(1, true)
    }
  }

  const handleRestartRejected = async () => {
    setIsRestarting(true)
    try {
      await kyc.restartRejectedKyc()
    } finally {
      setIsRestarting(false)
    }
  }

  const showOuterFooter =
    kyc.view === 'wizard' &&
    kyc.currentStep !== 5 &&
    kyc.currentStep !== 6 &&
    !(kyc.currentStep === 1 && step1Phase === 'otp')

  const isCurrentStepCompleted = kyc.completedSteps.includes(kyc.currentStep)

  return (
    <div
      className="min-h-screen flex flex-col font-sans antialiased"
      style={{
        backgroundColor: 'var(--nyro-bg)',
        color: 'var(--nyro-text-primary)',
      }}
    >
      <KycHeader
        userName={resolveActualPersonName(
          kyc.formData.aadhaarVerifiedName,
          kyc.formData.fullName,
          user?.name,
        )}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {kyc.isHydrating ? (
          <div
            className="rounded-2xl border p-12 flex flex-col items-center justify-center gap-3 text-center"
            style={{
              backgroundColor: 'var(--nyro-surface)',
              borderColor: 'var(--nyro-border)',
            }}
          >
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--nyro-primary)' }} />
            <p className="text-sm font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
              Loading KYC verification status...
            </p>
          </div>
        ) : kyc.view === 'rejected' ? (
          <KycRejectedView
            rejectionReason={kyc.rejectionReason}
            isRestarting={isRestarting}
            onRestart={handleRestartRejected}
          />
        ) : kyc.view === 'submitted' ? (
          <KycSuccessView
            referenceId={kyc.referenceId}
            status={kyc.status}
            formData={kyc.formData}
            isRefreshing={kyc.isHydrating}
            onCheckStatus={async () => {
              await kyc.refreshStatus()
              await verifySession?.(true)
            }}
            onProceedToDashboard={async () => {
              updateKycStatus(kyc.status, '')
              await verifySession?.(true)
              navigate(isAdmin ? PATHS.ADMIN_DASHBOARD : PATHS.USER_DASHBOARD, { replace: true })
            }}
          />
        ) : (
          <>
            <KycStepper
              currentStep={kyc.currentStep}
              completedSteps={kyc.completedSteps}
              lockedBeforeStep={kyc.lockedBeforeStep}
              onSelectStep={(stepNum) => {
                setStep1Phase('form')
                kyc.goToStep(stepNum)
              }}
            />

            <section
              className="rounded-2xl border p-5 sm:p-7 shadow-xs space-y-6"
              style={{
                backgroundColor: 'var(--nyro-surface)',
                borderColor: 'var(--nyro-border)',
              }}
            >
              {kyc.currentStep === 1 &&
                (step1Phase === 'otp' ? (
                  <Step1OtpVerification
                    phone={kyc.formData.phone}
                    email={kyc.formData.email}
                    otp={step1Otp.otp}
                    setOtp={step1Otp.setOtp}
                    countdown={step1Otp.countdown}
                    canResend={step1Otp.canResend}
                    isVerifying={step1Otp.isVerifying}
                    error={step1Otp.error}
                    setError={step1Otp.setError}
                    onResend={() =>
                      step1Otp.requestOtp({
                        phone: kyc.formData.phone,
                        email: kyc.formData.email,
                      })
                    }
                    onBack={() => setStep1Phase('form')}
                    onVerify={handleVerifyStep1Otp}
                  />
                ) : (
                  <Step1BasicDetails
                    formData={kyc.formData}
                    onChange={kyc.updateFormFields}
                    onProceedToOtp={handleProceedToOtp}
                    submitRef={step1SubmitRef}
                  />
                ))}

              {kyc.currentStep === 2 && (
                <Step2AadhaarAuth
                  formData={kyc.formData}
                  onChange={kyc.updateFormFields}
                  onStepComplete={kyc.markStepCompleted}
                />
              )}

              {kyc.currentStep === 3 && (
                <Step3PanVerification
                  formData={kyc.formData}
                  onChange={kyc.updateFormFields}
                  onStepComplete={kyc.markStepCompleted}
                />
              )}

              {kyc.currentStep === 4 && (
                <Step4BankDetails
                  formData={kyc.formData}
                  onChange={kyc.updateFormFields}
                  onStepComplete={kyc.markStepCompleted}
                />
              )}

              {kyc.currentStep === 5 && (
                <Step5MediaUploads
                  formData={kyc.formData}
                  actualName={user?.name || ''}
                  applicantName={kyc.formData.fullName}
                  businessType={kyc.formData.businessType}
                  lockedBeforeStep={kyc.lockedBeforeStep}
                  onPrev={() => kyc.goToStep(4)}
                  onNext={() => kyc.setCurrentStep(6)}
                  onStepComplete={kyc.markStepCompleted}
                />
              )}

              {kyc.currentStep === 6 && (
                <Step6Agreements
                  formData={kyc.formData}
                  actualName={user?.name || ''}
                  onChange={kyc.updateFormFields}
                  onPrev={() => kyc.goToStep(5)}
                  onNext={() => kyc.setCurrentStep(7)}
                  onStepComplete={kyc.markStepCompleted}
                />
              )}

              {kyc.currentStep === 7 && (
                <Step7ReviewSubmit
                  formData={kyc.formData}
                  onChange={kyc.updateFormFields}
                  lockedBeforeStep={kyc.lockedBeforeStep}
                  onJumpToStep={(stepNum) => {
                    setStep1Phase('form')
                    kyc.goToStep(stepNum)
                  }}
                  onSubmitted={kyc.markSubmitted}
                />
              )}

              {/* Shared Outer Footer (hidden on Steps 5, 6, and Step 1 OTP phase) */}
              {showOuterFooter && (
                <div
                  className="flex items-center justify-between pt-4 border-t"
                  style={{ borderColor: 'var(--nyro-border)' }}
                >
                  <button
                    type="button"
                    disabled={kyc.currentStep === 1 || kyc.currentStep - 1 < kyc.lockedBeforeStep}
                    onClick={() => kyc.goToStep(kyc.currentStep - 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      borderColor: 'var(--nyro-border)',
                      color: 'var(--nyro-text-primary)',
                      backgroundColor: 'var(--nyro-surface)',
                    }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>

                  {kyc.currentStep === 1 ? (
                    <button
                      type="button"
                      onClick={() => step1SubmitRef.current?.()}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--nyro-primary)' }}
                    >
                      <span>Continue to Step 2</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : kyc.currentStep < 7 ? (
                    <button
                      type="button"
                      disabled={!isCurrentStepCompleted}
                      onClick={() => kyc.setCurrentStep(kyc.currentStep + 1)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ backgroundColor: 'var(--nyro-primary)' }}
                    >
                      <span>Continue to Step {kyc.currentStep + 1}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* RBI Master Direction TLS Compliance Footer */}
      <footer
        className="border-t py-4 px-4 sm:px-6 text-center text-xs"
        style={{
          borderColor: 'var(--nyro-border)',
          color: 'var(--nyro-text-muted)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--nyro-success)' }} />
          <span>
            256-bit TLS Encrypted · Verified in accordance with RBI Master Direction on KYC &amp; NPCI Onboarding Guidelines
          </span>
        </div>
      </footer>
    </div>
  )
}
