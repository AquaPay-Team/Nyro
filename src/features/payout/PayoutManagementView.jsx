import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAddBeneficiaryMutation,
  useBanksQuery,
  useBeneficiariesQuery,
  useEnquiryBeneficiaryMutation,
  useInitiatePayoutMutation,
  useLookupCustomerMutation,
  useVerifyCustomerKycMutation,
} from '../../hooks/queries/usePayoutQuery'
import FindCustomerCard from './components/FindCustomerCard'
import CustomerVerificationCard from './components/CustomerVerificationCard'
import BeneficiaryListCard from './components/BeneficiaryListCard'
import AddBankAccountModal from './components/AddBankAccountModal'
import BeneficiaryRegisteredModal from './components/BeneficiaryRegisteredModal'
import TransferPayoutModal from './components/TransferPayoutModal'
import TransactionResultModal from './components/TransactionResultModal'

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

export default function PayoutManagementView({
  onBackToDashboard,
  onSubmitEntry,
  onShowToast,
} = {}) {
  const [mobileInput, setMobileInput] = useState('')
  const [activeMobile, setActiveMobile] = useState('')
  const [step, setStep] = useState('idle')
  const [verifiedCustomer, setVerifiedCustomer] = useState(null)
  const [lookupError, setLookupError] = useState('')
  const [kycError, setKycError] = useState('')
  const [addBankError, setAddBankError] = useState('')
  const [verifyBeneError, setVerifyBeneError] = useState('')
  const [transferError, setTransferError] = useState('')
  const [actionBanner, setActionBanner] = useState(null)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [registeredBeneficiary, setRegisteredBeneficiary] = useState(null)
  const [transferTarget, setTransferTarget] = useState(null)
  const [payoutResult, setPayoutResult] = useState({
    isOpen: false,
    status: 'pending',
    title: '',
    message: '',
    amount: null,
    details: [],
  })

  const beneficiarySectionRef = useRef(null)
  const lookupLockRef = useRef(false)
  const addBankLockRef = useRef(false)
  const verifyBeneLockRef = useRef(false)
  const payoutLockRef = useRef(false)

  const lookupMutation = useLookupCustomerMutation()
  const verifyKycMutation = useVerifyCustomerKycMutation()
  const addBeneficiaryMutation = useAddBeneficiaryMutation()
  const enquiryBeneficiaryMutation = useEnquiryBeneficiaryMutation()
  const initiatePayoutMutation = useInitiatePayoutMutation()

  useBanksQuery(mobileInput.length === 10 || step !== 'idle')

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

  useEffect(() => {
    if (!actionBanner) return
    const timer = setTimeout(() => {
      setActionBanner(null)
    }, 4000)
    return () => clearTimeout(timer)
  }, [actionBanner])

  const handleFetchCustomer = async (overrideMobile) => {
    const targetMobile = typeof overrideMobile === 'string' ? overrideMobile : mobileInput
    if (targetMobile.length !== 10) {
      setLookupError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (lookupLockRef.current || lookupMutation.isPending) return
    lookupLockRef.current = true

    setLookupError('')
    setKycError('')
    setActionBanner(null)

    try {
      const res = await lookupMutation.mutateAsync(targetMobile)
      setActiveMobile(targetMobile)

      if (res?.customer) {
        setVerifiedCustomer(res.customer)
        setStep('verified')
      } else {
        setVerifiedCustomer(null)
        setStep('needs_kyc')
        setActionBanner({
          tone: 'info',
          message: `KYC not completed for +91 ${targetMobile}. Please complete KYC first to continue.`,
        })
      }
    } catch (err) {
      setLookupError(
        getSafeErrorMessage(err, 'Unable to fetch customer details right now. Please try again.')
      )
    } finally {
      lookupLockRef.current = false
    }
  }

  const handleMobileChange = (value) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 10)
    setMobileInput(digitsOnly)
    if (lookupError) setLookupError('')
    if (digitsOnly.length === 10 && digitsOnly !== mobileInput && step === 'idle') {
      handleFetchCustomer(digitsOnly)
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
    lookupLockRef.current = false
    setMobileInput('')
    setActiveMobile('')
    setStep('idle')
    setVerifiedCustomer(null)
    setLookupError('')
    setKycError('')
    setAddBankError('')
    setVerifyBeneError('')
    setTransferError('')
    setActionBanner(null)
    setIsAddModalOpen(false)
    setRegisteredBeneficiary(null)
    setTransferTarget(null)
  }

  const handleAddAccount = async (accountPayload) => {
    if (addBankLockRef.current || addBeneficiaryMutation.isPending) return
    addBankLockRef.current = true
    setActionBanner(null)
    setAddBankError('')
    setVerifyBeneError('')
    try {
      const result = await addBeneficiaryMutation.mutateAsync({
        mobile: activeMobile,
        aadhaar: verifiedCustomer?.aadhaar || '',
        profileId: verifiedCustomer?.id || '',
        account: accountPayload,
      })

      setIsAddModalOpen(false)
      const msg = result?.registered?.message || 'Beneficiary registered successfully'
      setActionBanner({ tone: 'success', message: msg })
      onShowToast?.(msg)
      setRegisteredBeneficiary(result?.registered || null)
    } catch (err) {
      setAddBankError(
        getSafeErrorMessage(err, 'Unable to register bank account. Please try again.'),
      )
    } finally {
      addBankLockRef.current = false
    }
  }

  const handleVerifyBeneficiary = async (registered) => {
    if (!registered?.payoutId || verifyBeneLockRef.current || enquiryBeneficiaryMutation.isPending) {
      return
    }
    verifyBeneLockRef.current = true
    setVerifyBeneError('')
    try {
      const res = await enquiryBeneficiaryMutation.mutateAsync({
        payoutId: registered.payoutId,
        mobile: activeMobile,
      })
      const msg = res?.message || 'Beneficiary details retrieved successfully.'
      setRegisteredBeneficiary(null)
      setActionBanner({ tone: 'success', message: msg })
      onShowToast?.(msg)
    } catch (err) {
      setVerifyBeneError(
        getSafeErrorMessage(err, 'Unable to verify beneficiary details. Please try again.'),
      )
    } finally {
      verifyBeneLockRef.current = false
    }
  }

  const handleConfirmTransfer = async ({ beneficiary, transferType, amount }) => {
    if (!beneficiary || payoutLockRef.current || initiatePayoutMutation.isPending) return
    payoutLockRef.current = true

    setActionBanner(null)
    setTransferError('')

    try {
      const result = await initiatePayoutMutation.mutateAsync({
        payoutId: beneficiary.id,
        profileId: verifiedCustomer?.id || '',
        amount,
        mode: transferType,
      })

      if (result?.outcome === 'unclear') {
        setTransferTarget(null)
        setPayoutResult({
          isOpen: true,
          status: 'pending',
          title: 'Status Pending Verification',
          message:
            result.message ||
            'Transaction status is unclear. Please check Transaction Report before retrying.',
          amount,
          details: [
            { label: 'Beneficiary', value: beneficiary.name || '-' },
            { label: 'Bank', value: beneficiary.bank || '-' },
            { label: 'Mode', value: transferType },
            { label: 'TXN ID', value: result.apiTxnId || result.txnid || '-' },
          ],
        })
        return
      }

      const displayTxnId = result?.apiTxnId || result?.txnid || '-'
      const details = [
        { label: 'Beneficiary', value: result?.beneficiaryName || beneficiary.name || '-' },
        { label: 'Bank', value: result?.bankName || beneficiary.bank || '-' },
        {
          label: 'Account No.',
          value: result?.accountNumber || maskAccount(beneficiary.accountNumber) || '-',
        },
        { label: 'Mode', value: transferType },
        { label: 'TXN ID', value: displayTxnId },
      ]
      if (result?.utr) {
        details.push({ label: 'UTR', value: result.utr })
      }

      const msg =
        result?.message ||
        `₹${Number(amount).toLocaleString('en-IN')} sent via ${transferType} to ${beneficiary.name}.`
      setTransferTarget(null)
      setActionBanner({ tone: 'success', message: msg })
      onShowToast?.(msg)
      setPayoutResult({
        isOpen: true,
        status: 'pending',
        title: 'Transaction Initiated',
        message:
          'Your transaction has been initiated successfully. Please check Reports for more details.',
        amount: result?.amount ?? amount,
        details,
      })

      if (activeMobile) {
        lookupMutation
          .mutateAsync(activeMobile)
          .then((fresh) => {
            if (fresh?.customer) setVerifiedCustomer(fresh.customer)
          })
          .catch(() => {})
      }

      try {
        await onSubmitEntry?.({
          amount: String(amount),
          product: `Payout · ${transferType} · ${beneficiary.bank}`,
          type: 'debit',
          metadata: {
            txnid: displayTxnId,
            payoutId: beneficiary.id,
            mode: transferType,
            beneficiaryName: beneficiary.name,
            utr: result?.utr || undefined,
          },
        })
      } catch {
        // Non-blocking: payout already succeeded at provider
      }
    } catch (err) {
      const isUncertain = err?.status === 408 || err?.status === 0
      if (isUncertain) {
        setTransferTarget(null)
        setActionBanner({
          tone: 'info',
          message:
            'Request timed out or network interrupted. Please check Transaction Report before retrying.',
        })
      } else {
        setTransferError(
          getSafeErrorMessage(err, 'Payout transaction failed. Please try again.'),
        )
      }
    } finally {
      payoutLockRef.current = false
    }
  }

  const safeBeneficiaryError = beneficiariesQuery.error
    ? getSafeErrorMessage(
        beneficiariesQuery.error,
        'Unable to load beneficiary bank accounts right now.'
      )
    : ''

  const currentStepIndex = step === 'idle' ? 1 : step === 'needs_kyc' ? 2 : 3
  const stepItems = [
    { id: 1, label: 'Find Customer' },
    { id: 2, label: 'KYC Verification' },
    { id: 3, label: 'Beneficiaries & Payout' },
  ]

  return (
    <div className="space-y-5 pb-10">
      {actionBanner && (
        <div
          role="alert"
          className={`fixed right-5 top-5 z-[100] flex w-full max-w-sm items-start justify-between gap-3 rounded-xl border-l-4 px-4 py-3 text-xs font-medium shadow-xl nyro-modal-in ${
            actionBanner.tone === 'error'
              ? 'border-rose-600 bg-rose-50 text-rose-900'
              : actionBanner.tone === 'info'
              ? 'border-amber-500 bg-amber-50 text-amber-900'
              : 'border-emerald-600 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span className="leading-relaxed">{actionBanner.message}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="shrink-0 text-[11px] font-semibold opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="nyro-animate-in flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-inkPrimary leading-tight">
            Payout &amp; Beneficiary Management
          </h1>
          <p className="text-[12.5px] text-inkMuted mt-0.5">
            Verify customer KYC, manage up to 10 linked bank accounts, and initiate instant payouts.
          </p>
        </div>
        {typeof onBackToDashboard === 'function' && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="self-start sm:self-auto px-4 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary transition-all duration-150 active:scale-[0.98] shadow-xs cursor-pointer"
          >
            ← Back to Dashboard
          </button>
        )}
      </div>

      {/* Compact 3-Step Progress Strip (Plan A) */}
      <div className="nyro-animate-in nyro-delay-1 bg-surface border border-borderDefault rounded-2xl px-4 py-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          {stepItems.map((item, idx) => {
            const isDone = currentStepIndex > item.id
            const isActive = currentStepIndex === item.id
            return (
              <div key={item.id} className="flex items-center flex-1 min-w-0 gap-2.5">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11.5px] font-bold shrink-0 transition-all duration-200 ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                      ? 'bg-[#2E489E] text-white shadow-sm shadow-[#2E489E]/30'
                      : 'bg-subtle text-inkMuted border border-borderDefault'
                  }`}
                >
                  {isDone ? '✓' : item.id}
                </span>
                <span
                  className={`text-[12.5px] truncate transition-colors ${
                    isActive
                      ? 'font-bold text-[#0F1E3D] dark:text-white'
                      : isDone
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : 'font-medium text-inkMuted'
                  }`}
                >
                  {item.label}
                </span>
                {idx < stepItems.length - 1 && (
                  <div
                    className={`hidden sm:block flex-1 h-[2px] rounded-full transition-colors ${
                      currentStepIndex > item.id ? 'bg-emerald-500/60' : 'bg-borderSubtle'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {kycError && (
        <div className="nyro-animate-in rounded-xl border-l-4 border-rose-600 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {kycError}
        </div>
      )}

      {/* Step 1: Command Bar */}
      <div className="nyro-animate-in nyro-delay-2">
        <FindCustomerCard
          mobile={mobileInput}
          isFetched={step !== 'idle'}
          isLoading={lookupMutation.isPending}
          error={lookupError}
          onMobileChange={handleMobileChange}
          onClear={handleResetCustomer}
          onFetch={handleFetchCustomer}
        />
      </div>

      {/* Step 2: Customer Verification */}
      {(step === 'needs_kyc' || step === 'verified') && (
        <div className="nyro-animate-in nyro-delay-1">
          <CustomerVerificationCard
            mobile={activeMobile}
            verifiedCustomer={step === 'verified' ? verifiedCustomer : null}
            accountCount={beneficiaries.length}
            maxAccounts={10}
            isSubmitting={verifyKycMutation.isPending}
            onVerifyCustomer={handleVerifyCustomer}
          />
        </div>
      )}

      {/* Step 3: Beneficiaries */}
      {step === 'verified' && (
        <div ref={beneficiarySectionRef} className="scroll-mt-6 nyro-animate-in nyro-delay-2">
          <BeneficiaryListCard
            beneficiaries={beneficiaries}
            maxAccounts={10}
            isLoading={beneficiariesQuery.isLoading}
            error={safeBeneficiaryError}
            onOpenAddBank={() => {
              setAddBankError('')
              setIsAddModalOpen(true)
            }}
            onPayBank={(account) => {
              setTransferError('')
              setTransferTarget(account)
            }}
            onVerifyBank={(account) => {
              setVerifyBeneError('')
              setRegisteredBeneficiary(account)
            }}
          />
        </div>
      )}

      <AddBankAccountModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setAddBankError('')
          setIsAddModalOpen(false)
        }}
        onAddAccount={handleAddAccount}
        isSubmitting={addBeneficiaryMutation.isPending}
        submitError={addBankError}
      />

      <BeneficiaryRegisteredModal
        registered={registeredBeneficiary}
        isVerifying={enquiryBeneficiaryMutation.isPending}
        verifyError={verifyBeneError}
        onVerify={handleVerifyBeneficiary}
        onClose={() => {
          setVerifyBeneError('')
          setRegisteredBeneficiary(null)
        }}
      />

      <TransferPayoutModal
        beneficiary={transferTarget}
        remainingLimit={verifiedCustomer?.remainingLimit}
        isSubmitting={initiatePayoutMutation.isPending}
        submitError={transferError}
        onClose={() => {
          setTransferError('')
          setTransferTarget(null)
        }}
        onSubmitPayout={handleConfirmTransfer}
      />

      <TransactionResultModal
        isOpen={payoutResult.isOpen}
        status={payoutResult.status}
        title={payoutResult.title}
        message={payoutResult.message}
        amount={payoutResult.amount}
        details={payoutResult.details}
        onClose={() => setPayoutResult((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  )
}