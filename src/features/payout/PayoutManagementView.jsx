import { useState } from 'react'
import FindCustomerCard from './components/FindCustomerCard'
import CustomerVerificationCard from './components/CustomerVerificationCard'
import BeneficiaryListCard from './components/BeneficiaryListCard'
import AddBankAccountModal from './components/AddBankAccountModal'
import ConfirmVerifyModal from './components/ConfirmVerifyModal'
import TransferPayoutModal from './components/TransferPayoutModal'
import {
  useAddBeneficiaryMutation,
  useBeneficiariesQuery,
  useLookupCustomerMutation,
  useVerifyBeneficiaryMutation,
  useVerifyCustomerKycMutation,
} from '../../hooks/queries/usePayoutQuery'

const MAX_BANK_ACCOUNTS = 10

/**
 * Dedicated Services -> Payout view implementing simulated/API customer lookup,
 * KYC verification, and beneficiary management + payout initiation via React Query.
 */
export default function PayoutManagementView({
  onBackToDashboard,
  onSubmitEntry,
  onShowToast,
}) {
  const [mobile, setMobile] = useState('')
  const [isFetched, setIsFetched] = useState(false)
  const [verifiedCustomer, setVerifiedCustomer] = useState(null)
  const [isAddBankOpen, setIsAddBankOpen] = useState(false)
  const [pendingCustomerKyc, setPendingCustomerKyc] = useState(null)
  const [verifyTarget, setVerifyTarget] = useState(null)
  const [payoutTarget, setPayoutTarget] = useState(null)

  const lookupMutation = useLookupCustomerMutation()
  const verifyCustomerMutation = useVerifyCustomerKycMutation()
  const addBeneficiaryMutation = useAddBeneficiaryMutation()
  const verifyBeneficiaryMutation = useVerifyBeneficiaryMutation()

  const { data: beneficiaries = [] } = useBeneficiariesQuery(
    mobile,
    Boolean(isFetched && verifiedCustomer)
  )

  const handleFetchCustomer = async () => {
    if (mobile.length !== 10) return
    const result = await lookupMutation.mutateAsync(mobile)
    setIsFetched(true)
    if (result?.customer) {
      setVerifiedCustomer(result.customer)
      onShowToast?.(`Customer ${result.customer.fullName} loaded`)
    } else {
      setVerifiedCustomer(null)
      onShowToast?.(`Mobile +91 ${mobile} fetched. Complete customer verification.`)
    }
  }

  const handleClear = () => {
    setMobile('')
    setIsFetched(false)
    setVerifiedCustomer(null)
    setIsAddBankOpen(false)
    setPendingCustomerKyc(null)
    setVerifyTarget(null)
    setPayoutTarget(null)
  }

  const handleRequestVerifyCustomer = (details) => {
    setPendingCustomerKyc(details)
  }

  const handleConfirmVerifyCustomer = async () => {
    if (!pendingCustomerKyc) return
    const details = pendingCustomerKyc
    await verifyCustomerMutation.mutateAsync(details)
    setVerifiedCustomer(details)
    setPendingCustomerKyc(null)
    onShowToast?.(`Customer ${details.fullName} verified successfully`)
  }

  const handleRequestVerifyBank = (bankId) => {
    const target = beneficiaries.find((item) => item.id === bankId)
    if (target) {
      setVerifyTarget(target)
    }
  }

  const handleConfirmVerifyBank = async () => {
    if (!verifyTarget) return
    await verifyBeneficiaryMutation.mutateAsync({ mobile, bankId: verifyTarget.id })
    setVerifyTarget(null)
    onShowToast?.('Bank account verified. Ready for payout.')
  }

  const handleAddAccount = async (newAccount) => {
    if (beneficiaries.length >= MAX_BANK_ACCOUNTS) return
    const createdAccount = await addBeneficiaryMutation.mutateAsync({
      mobile,
      account: newAccount,
    })
    setVerifyTarget(createdAccount)
  }

  const handlePayBank = (beneficiary) => {
    setPayoutTarget(beneficiary)
  }

  const handleSubmitPayout = async ({ beneficiary, transferType, amount }) => {
    await onSubmitEntry?.({
      amount,
      product: `Payout (${transferType} · ${beneficiary.bank})`,
    })
    setPayoutTarget(null)
    onShowToast?.(`₹${amount} ${transferType} payout submitted for ${beneficiary.name}`)
  }

  return (
    <section className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[12px] text-inkMuted"
          >
            <button
              type="button"
              onClick={onBackToDashboard}
              className="hover:text-inkPrimary transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <span>Services</span>
            <span>/</span>
            <span className="text-inkSecondary font-medium">Payout</span>
          </nav>

          <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5 leading-tight">
            Payout Management
          </h1>
          <p className="text-[13px] text-inkMuted mt-0.5">
            Manage beneficiaries and process bank payouts.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary shadow-xs transition-colors cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>

      {/* Demo Mode Notice Banner */}
      <div className="rounded-xl bg-brandTint border border-brand/20 px-4 py-3 text-[12.5px] font-medium text-brand">
        Demo mode: Customer lookup and bank verification are simulated. Do not enter
        real customer or bank details.
      </div>

      {/* Top Two-Column Grid: Find Customer + Customer Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <FindCustomerCard
          mobile={mobile}
          isFetched={isFetched}
          onMobileChange={setMobile}
          onClear={handleClear}
          onFetch={handleFetchCustomer}
        />

        {isFetched && (
          <CustomerVerificationCard
            mobile={mobile}
            verifiedCustomer={verifiedCustomer}
            onVerifyCustomer={handleRequestVerifyCustomer}
          />
        )}
      </div>

      {/* Bottom Full-Width Beneficiary List */}
      {isFetched && verifiedCustomer && (
        <BeneficiaryListCard
          beneficiaries={beneficiaries}
          maxAccounts={MAX_BANK_ACCOUNTS}
          onOpenAddBank={() => setIsAddBankOpen(true)}
          onVerifyBank={handleRequestVerifyBank}
          onPayBank={handlePayBank}
        />
      )}

      {/* Add Bank Account Modal */}
      <AddBankAccountModal
        isOpen={isAddBankOpen}
        onClose={() => setIsAddBankOpen(false)}
        onAddAccount={handleAddAccount}
      />

      {/* Customer KYC Verification Confirmation Modal */}
      <ConfirmVerifyModal
        isOpen={Boolean(pendingCustomerKyc)}
        title="Verify Customer KYC"
        message="Are you sure you want to verify this customer's KYC details?"
        summaryTitle={pendingCustomerKyc?.fullName}
        summarySubtitle={
          pendingCustomerKyc
            ? `+91 ${pendingCustomerKyc.mobile} · ${pendingCustomerKyc.city} · Aadhaar ${pendingCustomerKyc.aadhaar}`
            : ''
        }
        onClose={() => setPendingCustomerKyc(null)}
        onConfirm={handleConfirmVerifyCustomer}
      />

      {/* Bank Account Verification Confirmation Modal */}
      <ConfirmVerifyModal
        isOpen={Boolean(verifyTarget)}
        title="Verify Bank Account"
        message="Are you sure you want to verify this account?"
        summaryTitle={verifyTarget?.name}
        summarySubtitle={
          verifyTarget
            ? `${verifyTarget.bank} · ${verifyTarget.accountNumber} · ${verifyTarget.ifsc}`
            : ''
        }
        onClose={() => setVerifyTarget(null)}
        onConfirm={handleConfirmVerifyBank}
      />

      {/* Transfer Payout Modal */}
      <TransferPayoutModal
        beneficiary={payoutTarget}
        onClose={() => setPayoutTarget(null)}
        onSubmitPayout={handleSubmitPayout}
      />
    </section>
  )
}
