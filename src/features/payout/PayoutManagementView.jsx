import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAddBeneficiaryMutation,
  useBeneficiariesQuery,
  useInitiatePayoutMutation,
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
  const [verifyBankError, setVerifyBankError] = useState('')
  const [transferError, setTransferError] = useState('')
  const [actionBanner, setActionBanner] = useState(null)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [verifyTarget, setVerifyTarget] = useState(null)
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
  const addBankLockRef = useRef(false)
  const verifyLockRef = useRef(false)
  const payoutLockRef = useRef(false)

  const lookupMutation = useLookupCustomerMutation()
  const verifyKycMutation = useVerifyCustomerKycMutation()
  const addBeneficiaryMutation = useAddBeneficiaryMutation()
  const verifyBeneficiaryMutation = useVerifyBeneficiaryMutation()
  const initiatePayoutMutation = useInitiatePayoutMutation()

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
    setAddBankError('')
    setVerifyBankError('')
    setTransferError('')
    setActionBanner(null)
    setIsAddModalOpen(false)
    setVerifyTarget(null)
    setTransferTarget(null)
  }

  const handleAddAccount = async (accountPayload) => {
    if (addBankLockRef.current || addBeneficiaryMutation.isPending) return
    addBankLockRef.current = true
    setActionBanner(null)
    setAddBankError('')
    try {
      await addBeneficiaryMutation.mutateAsync({
        mobile: activeMobile,
        aadhaar: verifiedCustomer?.aadhaar || '',
        account: accountPayload,
      })

      setIsAddModalOpen(false)
      const msg = `${accountPayload.bank} (${maskAccount(accountPayload.accountNumber)}) added successfully.`
      setActionBanner({ tone: 'success', message: msg })
      onShowToast?.(msg)
    } catch (err) {
      setAddBankError(
        getSafeErrorMessage(err, 'Unable to add bank account. Please try again.'),
      )
    } finally {
      addBankLockRef.current = false
    }
  }

  const handleOpenVerifyById = (bankId) => {
    const found = beneficiaries.find((b) => b.id === bankId)
    if (found) {
      setVerifyBankError('')
      setVerifyTarget(found)
    }
  }

  const handleConfirmVerifyAccount = async () => {
    if (!verifyTarget || verifyLockRef.current || verifyBeneficiaryMutation.isPending) return
    verifyLockRef.current = true

    setActionBanner(null)
    setVerifyBankError('')

    try {
      const result = await verifyBeneficiaryMutation.mutateAsync({
        mobile: activeMobile,
        bankId: verifyTarget.id,
        profileId: verifiedCustomer?.id || '',
        account: verifyTarget,
      })

      const baseMsg =
        result?.message ||
        `${verifyTarget.bank} (${maskAccount(verifyTarget.accountNumber)}) verified successfully.`
      const msg = result?.txnid ? `${baseMsg} (TXN ID: ${result.txnid})` : baseMsg
      const details = [
        { label: 'Beneficiary', value: verifyTarget.name || '-' },
        { label: 'Bank', value: verifyTarget.bank || '-' },
        { label: 'Account No.', value: maskAccount(verifyTarget.accountNumber) || '-' },
        { label: 'IFSC', value: verifyTarget.ifsc || '-' },
        { label: 'TXN ID', value: result?.txnid || '-' },
      ]
      setVerifyTarget(null)
      setActionBanner({ tone: 'success', message: msg })
      onShowToast?.(msg)
      setPayoutResult({
        isOpen: true,
        status: 'success',
        title: 'Bank Account Verified',
        message: baseMsg,
        amount: null,
        details,
      })
    } catch (err) {
      setVerifyBankError(
        getSafeErrorMessage(err, 'Account verification failed. Please try again.'),
      )
    } finally {
      verifyLockRef.current = false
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

      // Refresh customer lookup in background so remainingLimit stays up to date
      if (activeMobile) {
        lookupMutation
          .mutateAsync(activeMobile)
          .then((fresh) => {
            if (fresh?.customer) setVerifiedCustomer(fresh.customer)
          })
          .catch(() => {})
      }

      // Decoupled secondary ledger log: never turn a succeeded payout into a transfer error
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

  return (
    <div className="space-y-5 pb-10">
      {actionBanner && (
        <div
          role="alert"
          className={`fixed right-5 top-5 z-[100] flex w-full max-w-sm items-start justify-between gap-3 rounded-lg border-l-4 px-4 py-3 text-xs font-medium shadow-lg transition-all ${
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
            className="shrink-0 text-[11px] font-semibold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-inkPrimary">
            Payout &amp; Beneficiary Management
          </h1>
          <p className="text-xs text-inkMuted">
            Verify customer KYC, manage up to 10 linked bank accounts, and initiate instant payouts.
          </p>
        </div>
        {typeof onBackToDashboard === 'function' && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary transition-colors cursor-pointer"
          >
            Back to Dashboard
          </button>
        )}
      </div>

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
            onOpenAddBank={() => {
              setAddBankError('')
              setIsAddModalOpen(true)
            }}
            onVerifyBank={handleOpenVerifyById}
            onPayBank={(account) => {
              setTransferError('')
              setTransferTarget(account)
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
        defaultHolderName={verifiedCustomer?.fullName || ''}
        isSubmitting={addBeneficiaryMutation.isPending}
        submitError={addBankError}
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
        error={verifyBankError}
        onClose={() => {
          setVerifyBankError('')
          setVerifyTarget(null)
        }}
        onConfirm={handleConfirmVerifyAccount}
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