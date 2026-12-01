
import { useEffect, useRef, useState } from 'react'
import MobileLookup from './components/MobileLookup'
import CustomerDetails from './components/CustomerDetails'
import CustomerVerification from './components/CustomerVerification'
import BeneficiaryList from './components/BeneficiaryList'
import AddBankModal from './components/AddBankModal'
import VerifyBankModal from './components/VerifyBankModal'
import { demoCustomer, demoBeneficiaries } from './payoutData'

export default function PayoutPage({ onBackToDashboard, onShowToast }) {
  const [mobile, setMobile] = useState('')
  const [lookupDone, setLookupDone] = useState(false)
  const [customerVerified, setCustomerVerified] = useState(false)
  const [customer, setCustomer] = useState(null)
  const [beneficiaries, setBeneficiaries] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  const [showAddBank, setShowAddBank] = useState(false)
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null)
  const [showVerifyBank, setShowVerifyBank] = useState(false)
  const [verificationWarning, setVerificationWarning] = useState('')
  const [verificationResult, setVerificationResult] = useState(null)

  const lookupSectionRef = useRef(null)

  // Scroll to lookup section after customer fetch
  useEffect(() => {
    if (lookupDone) {
      lookupSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }, [lookupDone])

  // Automatically close verification result popup after three seconds
  useEffect(() => {
    if (!verificationResult) return

    const timer = setTimeout(() => {
      setVerificationResult(null)
    }, 3000)

    return () => clearTimeout(timer)
  }, [verificationResult])

  // Customer mobile lookup
  const handleSubmit = () => {
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      onShowToast?.('Please enter a valid 10-digit mobile number')
      return
    }

    if (isLoading || lookupDone) return

    setIsLoading(true)

    // Demo lookup - replace with backend API later
    setTimeout(() => {
      setCustomer(demoCustomer)
      setLookupDone(true)
      setCustomerVerified(false)
      setBeneficiaries([])
      setIsLoading(false)
      setVerificationWarning('')
    }, 500)
  }

  // Clear customer lookup
  const handleClear = () => {
    setMobile('')
    setLookupDone(false)
    setCustomerVerified(false)
    setCustomer(null)
    setBeneficiaries([])
    setVerificationWarning('')
    setVerificationResult(null)
  }

  // Customer verification
  const handleCustomerVerify = async (customerDetails) => {
    if (isVerifying) return

    setIsVerifying(true)
    setVerificationResult(null)

    try {
      // Demo verification - replace with backend API later
      await new Promise((resolve) => setTimeout(resolve, 700))

      setCustomer(customerDetails)
      setCustomerVerified(true)
      setBeneficiaries(demoBeneficiaries)
      setVerificationResult({
        status: 'success',
        title: 'Customer Verified',
        message: 'Customer verification completed successfully.',
      })
      onShowToast?.('Customer verification successful (demo)')
    } catch {
      setVerificationResult({
        status: 'error',
        title: 'Verification Failed',
        message: 'Customer verification could not be completed. Please try again.',
      })
    } finally {
      setIsVerifying(false)
    }
  }

  // Add beneficiary bank account
  const handleAddBank = (bankDetails) => {
    if (beneficiaries.length >= 10) {
      onShowToast?.('Maximum 10 bank accounts are allowed')
      return
    }

    const newBeneficiary = {
      id: Date.now(),
      ...bankDetails,
      verified: false,
    }

    setBeneficiaries((previous) => [...previous, newBeneficiary])
    setShowAddBank(false)
    onShowToast?.('Bank account added successfully (demo)')
  }

  // Open bank verification confirmation
  const handleOpenVerify = (beneficiary) => {
    setSelectedBeneficiary(beneficiary)
    setShowVerifyBank(true)
    setVerificationWarning('')
  }

  // Simulated bank verification
  const handleConfirmVerify = () => {
    if (!selectedBeneficiary) return

    if (selectedBeneficiary.ifsc.toUpperCase().endsWith('FAIL')) {
      setVerificationWarning(
        'Bank account verification failed. Please check the bank details and try again.',
      )
      setShowVerifyBank(false)
      setSelectedBeneficiary(null)
      return
    }

    setBeneficiaries((previous) =>
      previous.map((item) =>
        item.id === selectedBeneficiary.id
          ? { ...item, verified: true }
          : item,
      ),
    )

    setShowVerifyBank(false)
    setSelectedBeneficiary(null)
    setVerificationWarning('')
    onShowToast?.('Bank account verified successfully (demo)')
  }

  // Placeholder for payout action
  const handlePay = () => {
    onShowToast?.('Payout processing flow will be added next')
  }

  return (
    <div className="min-h-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-inkMuted">
            Dashboard / Services / Payout
          </p>
          <h1 className="mt-1 text-2xl font-bold text-inkPrimary">
            Payout Management
          </h1>
          <p className="mt-1 text-sm text-inkMuted">
            Manage beneficiaries and process bank payouts.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="rounded-lg border border-borderDefault px-4 py-2 text-sm font-medium text-inkSecondary transition hover:bg-subtle"
        >
          Back to Dashboard
        </button>
      </div>

      {/* Demo Mode Notice */}
      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
        <p className="text-xs font-medium text-blue-800">
          Demo mode: Customer lookup and bank verification are simulated.
          Do not enter real customer or bank details.
        </p>
      </div>

      {/* Customer Lookup and Verification */}
      <div
        ref={lookupSectionRef}
        className="grid scroll-mt-6 grid-cols-1 items-start gap-5 lg:grid-cols-2"
      >
        <div className="w-full">
          <MobileLookup
            mobile={mobile}
            onMobileChange={setMobile}
            onSubmit={handleSubmit}
            onClear={handleClear}
            isLoading={isLoading}
            isLocked={lookupDone}
          />
        </div>

        {lookupDone && (
          <div className="flex w-full flex-col gap-4">
            {customerVerified && customer && (
              <CustomerDetails customer={customer} />
            )}

            {!customerVerified && (
              <CustomerVerification
                mobile={mobile}
                onVerify={handleCustomerVerify}
                isVerifying={isVerifying}
                verified={customerVerified}
              />
            )}
          </div>
        )}
      </div>

      {/* Beneficiary List */}
      {customerVerified && (
        <section className="space-y-3">
          {verificationWarning && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
            >
              <span className="font-bold text-red-600">!</span>
              <p className="text-sm text-red-700">
                {verificationWarning}
              </p>
            </div>
          )}

          <BeneficiaryList
            beneficiaries={beneficiaries}
            onAddBank={() => setShowAddBank(true)}
            onVerifyBank={handleOpenVerify}
            onPay={handlePay}
          />
        </section>
      )}

      {/* Customer Verification Result Popup */}
      {verificationResult && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#0F1E3D]/55 p-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="verification-result-title"
            className="w-full max-w-sm rounded-2xl border border-borderDefault bg-surface p-6 text-center shadow-2xl"
          >
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                verificationResult.status === 'success'
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-red-50 text-red-600'
              }`}
            >
              {verificationResult.status === 'success' ? (
                <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" stroke="currentColor" strokeWidth="2.5">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 8v5m0 3h.01M5 19h14L12 5 5 19Z" />
                </svg>
              )}
            </div>

            <h2
              id="verification-result-title"
              className="mt-4 text-lg font-bold text-inkPrimary"
            >
              {verificationResult.title}
            </h2>

            <p className="mt-2 text-sm leading-6 text-inkMuted">
              {verificationResult.message}
            </p>

            <p className="mt-4 text-xs text-inkMuted">
              This message will close automatically.
            </p>
          </div>
        </div>
      )}

      {/* Add Bank Modal */}
      <AddBankModal
        open={showAddBank}
        onClose={() => setShowAddBank(false)}
        onSave={handleAddBank}
      />

      {/* Verify Bank Modal */}
      <VerifyBankModal
        open={showVerifyBank}
        beneficiary={selectedBeneficiary}
        onClose={() => {
          setShowVerifyBank(false)
          setSelectedBeneficiary(null)
        }}
        onConfirm={handleConfirmVerify}
      />
    </div>
  )
}
