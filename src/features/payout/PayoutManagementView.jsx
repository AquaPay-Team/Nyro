import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAddBeneficiaryMutation,
  useBeneficiariesQuery,
  useLookupCustomerMutation,
  useVerifyBeneficiaryMutation,
  useVerifyCustomerKycMutation,
} from '../../hooks/queries/usePayoutQuery'
import FindCustomerCard from './components/FindCustomerCard'
import CustomerVerificationCard from './components/CustomerVerificationCard'
import BeneficiaryListCard from './components/BeneficiaryListCard'
import AddBankAccountModal from './components/AddBankAccountModal'
import ConfirmVerifyModal from './components/ConfirmVerifyModal'
import TransferPayoutModal from './components/TransferPayoutModal'

const maskAccount = (val = '') => {
  const clean = String(val).trim()
  if (clean.length <= 4) return clean
  return `${'X'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`
}

const getSafeErrorMessage = (err, fallback) => {
  const msg = String(err?.message || '').trim()
  const isTechnical =
    !msg ||
    msg.includes('is not a function') ||
    msg.includes('Cannot read') ||
    msg.includes('undefined') ||
    msg.includes('null') ||
    msg.includes('TypeError') ||
    msg.includes('ReferenceError') ||
    msg.includes('SyntaxError')

  return isTechnical ? fallback : msg
}

export default function PayoutManagementView() {
  const [mobileInput, setMobileInput] = useState('')
  const [activeMobile, setActiveMobile] = useState('')
  const [step, setStep] = useState('idle')
  const [verifiedCustomer, setVerifiedCustomer] = useState(null)
  const [lookupError, setLookupError] = useState('')
  const [kycError, setKycError] = useState('')
  const [actionBanner, setActionBanner] = useState(null)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [verifyTarget, setVerifyTarget] = useState(null)
  const [transferTarget, setTransferTarget] = useState(null)

  const beneficiarySectionRef = useRef(null)

  const lookupMutation = useLookupCustomerMutation()
  const verifyKycMutation = useVerifyCustomerKycMutation()
  const addBeneficiaryMutation = useAddBeneficiaryMutation()
  const verifyBeneficiaryMutation = useVerifyBeneficiaryMutation()

  const beneficiariesQuery = useBeneficiariesQuery(
    activeMobile,
    Boolean(activeMobile && step === 'verified')
  )

  const beneficiaries = useMemo(
    () => beneficiariesQuery.data || [],
    [beneficiariesQuery.data]
  )

  useEffect(() => {
    if (step === 'verified' && beneficiarySectionRef.current) {
      const timer = setTimeout(() => {
        beneficiarySectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 120)
      return () => clearTimeout(timer)
    }
  }, [step, activeMobile])

  const handleMobileChange = (value) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 10)
    setMobileInput(digitsOnly)
    if (lookupError) setLookupError('')
  }

  const handleFetchCustomer = async () => {
    if (mobileInput.length !== 10) {
      setLookupError('Please enter a valid 10-digit mobile number.')
      return
    }

    setLookupError('')
    setKycError('')
    setActionBanner(null)

    try {
      const res = await lookupMutation.mutateAsync(mobileInput)
      setActiveMobile(mobileInput)

      if (res?.customer) {
        setVerifiedCustomer(res.customer)
        setStep('verified')
      } else {
        setVerifiedCustomer(null)
        setStep('needs_kyc')
        setActionBanner({
          tone: 'info',
          message: `KYC not completed for +91 ${mobileInput}. Please complete KYC first to continue.`,
        })
      }
    } catch (err) {
      setLookupError(
        getSafeErrorMessage(err, 'Unable to fetch customer details right now. Please try again.')
      )
    }
  }

  const handleVerifyCustomer = async (submittedDetails) => {
    setKycError('')
    setActionBanner(null)

    const details = {
      mobile: activeMobile,
      fullName: submittedDetails.fullName.trim(),
      dob: submittedDetails.dob,
      city: submittedDetails.city.trim(),
      aadhaar: String(submittedDetails.aadhaar || '').replace(/\D/g, ''),
    }

    try {
      const res = await verifyKycMutation.mutateAsync(details)
      if (!res?.customer) {
        setKycError('Customer KYC submitted, but backend did not return a verified profile.')
        return
      }
      setVerifiedCustomer(res.customer)
      setStep('verified')
      setActionBanner({
        tone: 'success',
        message: 'Customer KYC verified successfully. You can now add bank accounts below.',
      })
    } catch (err) {
      setKycError(
        getSafeErrorMessage(err, 'Customer verification failed. Please try again.')
      )
    }
  }

  const handleResetCustomer = () => {
    setMobileInput('')
    setActiveMobile('')
    setStep('idle')
    setVerifiedCustomer(null)
    setLookupError('')
    setKycError('')
    setActionBanner(null)
    setIsAddModalOpen(false)
    setVerifyTarget(null)
    setTransferTarget(null)
  }

  const handleAddAccount = async (accountPayload) => {
    setActionBanner(null)
    try {
      await addBeneficiaryMutation.mutateAsync({
        mobile: activeMobile,
        aadhaar: verifiedCustomer?.aadhaar || '',
        account: accountPayload,
      })

      setIsAddModalOpen(false)
      setActionBanner({
        tone: 'success',
        message: `${accountPayload.bank} (${maskAccount(accountPayload.accountNumber)}) added successfully.`,
      })
    } catch (err) {
      setActionBanner({
        tone: 'error',
        message: getSafeErrorMessage(err, 'Unable to add bank account. Please try again.'),
      })
    }
  }

  const handleOpenVerifyById = (bankId) => {
    const found = beneficiaries.find((b) => b.id === bankId)
    if (found) setVerifyTarget(found)
  }

  const handleConfirmVerifyAccount = async () => {
    if (!verifyTarget) return

    setActionBanner(null)

    try {
      await verifyBeneficiaryMutation.mutateAsync({
        mobile: activeMobile,
        bankId: verifyTarget.id,
      })

      setVerifyTarget(null)
      setActionBanner({
        tone: 'info',
        message: `Verification API not yet connected. ${verifyTarget.bank} (${maskAccount(verifyTarget.accountNumber)}) is only updated locally.`,
      })
    } catch (err) {
      setActionBanner({
        tone: 'error',
        message: getSafeErrorMessage(err, 'Account verification failed. Please try again.'),
      })
    }
  }

  const handleConfirmTransfer = ({ beneficiary, transferType, amount }) => {
    if (!beneficiary) return
    setActionBanner({
      tone: 'info',
      message: `Payout API not yet connected. Transfer request of ₹${Number(amount).toLocaleString('en-IN')} via ${transferType} for ${beneficiary.name} was not sent to backend.`,
    })
    setTransferTarget(null)
  }

  const safeBeneficiaryError = beneficiariesQuery.error
    ? getSafeErrorMessage(
        beneficiariesQuery.error,
        'Unable to load beneficiary bank accounts right now.'
      )
    : ''

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Payout &amp; Beneficiary Management
          </h1>
          <p className="text-xs text-slate-500">
            Verify customer KYC, manage up to 10 linked bank accounts, and initiate instant payouts.
          </p>
        </div>
      </div>

      {actionBanner && (
        <div
          className={`flex items-center justify-between border-l-4 px-4 py-3 text-xs font-medium shadow-xs ${
            actionBanner.tone === 'error'
              ? 'border-rose-600 bg-rose-50 text-rose-800'
              : actionBanner.tone === 'info'
              ? 'border-amber-500 bg-amber-50 text-amber-800'
              : 'border-emerald-600 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{actionBanner.message}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="ml-4 text-[11px] font-semibold underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {kycError && (
        <div className="border-l-4 border-rose-600 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {kycError}
        </div>
      )}

      <FindCustomerCard
        mobile={mobileInput}
        isFetched={step !== 'idle'}
        isLoading={lookupMutation.isPending}
        error={lookupError}
        onMobileChange={handleMobileChange}
        onClear={handleResetCustomer}
        onFetch={handleFetchCustomer}
      />

      {(step === 'needs_kyc' || step === 'verified') && (
        <CustomerVerificationCard
          mobile={activeMobile}
          verifiedCustomer={step === 'verified' ? verifiedCustomer : null}
          accountCount={beneficiaries.length}
          maxAccounts={10}
          isSubmitting={verifyKycMutation.isPending}
          onVerifyCustomer={handleVerifyCustomer}
        />
      )}

      {step === 'verified' && (
        <div ref={beneficiarySectionRef} className="scroll-mt-6">
          <BeneficiaryListCard
            beneficiaries={beneficiaries}
            maxAccounts={10}
            isLoading={beneficiariesQuery.isLoading}
            error={safeBeneficiaryError}
            onOpenAddBank={() => setIsAddModalOpen(true)}
            onVerifyBank={handleOpenVerifyById}
            onPayBank={(account) => setTransferTarget(account)}
          />
        </div>
      )}

      <AddBankAccountModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddAccount={handleAddAccount}
        isSubmitting={addBeneficiaryMutation.isPending}
      />

      <ConfirmVerifyModal
        isOpen={Boolean(verifyTarget)}
        title="Verify Bank Account"
        message="Confirm that you want to verify this beneficiary bank account."
        summaryTitle={verifyTarget ? `${verifyTarget.name} · ${verifyTarget.bank}` : ''}
        summarySubtitle={
          verifyTarget ? `${maskAccount(verifyTarget.accountNumber)} · ${verifyTarget.ifsc}` : ''
        }
        confirmLabel="Verify Account"
        isSubmitting={verifyBeneficiaryMutation.isPending}
        onClose={() => setVerifyTarget(null)}
        onConfirm={handleConfirmVerifyAccount}
      />

      <TransferPayoutModal
        beneficiary={transferTarget}
        onClose={() => setTransferTarget(null)}
        onSubmitPayout={handleConfirmTransfer}
      />
    </div>
  )
}