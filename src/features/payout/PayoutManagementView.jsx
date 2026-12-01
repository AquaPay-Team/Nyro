import { useState } from 'react'
import FindCustomerCard from './components/FindCustomerCard'
import CustomerVerificationCard from './components/CustomerVerificationCard'
import BeneficiaryListCard from './components/BeneficiaryListCard'
import AddBankAccountModal from './components/AddBankAccountModal'

const MAX_BANK_ACCOUNTS = 10

const DEFAULT_BENEFICIARIES = [
  {
    id: 1,
    name: 'Rahul Sharma',
    bank: 'HDFC Bank',
    accountNumber: 'XXXX XXXX 1234',
    ifsc: 'HDFC0001234',
    verified: false,
  },
  {
    id: 2,
    name: 'Rahul Sharma',
    bank: 'ICICI Bank',
    accountNumber: 'XXXX XXXX 5678',
    ifsc: 'ICIC0005678',
    verified: true,
  },
  {
    id: 3,
    name: 'Rahul Sharma',
    bank: 'State Bank of India',
    accountNumber: 'XXXX XXXX 9012',
    ifsc: 'SBIN0009012',
    verified: false,
  },
]

/**
 * Dedicated Services -> Payout view implementing simulated customer lookup,
 * KYC verification, and beneficiary management + payout initiation.
 */
export default function PayoutManagementView({
  onBackToDashboard,
  onInitiatePayoutModal,
  onShowToast,
}) {
  const [mobile, setMobile] = useState('')
  const [isFetched, setIsFetched] = useState(false)
  const [customerStore, setCustomerStore] = useState({})
  const [beneficiaryStore, setBeneficiaryStore] = useState({})
  const [isAddBankOpen, setIsAddBankOpen] = useState(false)

  const verifiedCustomer = isFetched ? customerStore[mobile] || null : null
  const beneficiaries = isFetched
    ? beneficiaryStore[mobile] || DEFAULT_BENEFICIARIES
    : []

  const handleFetchCustomer = () => {
    if (mobile.length !== 10) return
    setIsFetched(true)
    if (customerStore[mobile]) {
      onShowToast?.(`Customer ${customerStore[mobile].fullName} loaded`)
    } else {
      onShowToast?.(`Mobile +91 ${mobile} fetched. Complete customer verification.`)
    }
  }

  const handleClear = () => {
    setMobile('')
    setIsFetched(false)
    setIsAddBankOpen(false)
  }

  const handleVerifyCustomer = (details) => {
    setCustomerStore((prev) => ({
      ...prev,
      [mobile]: details,
    }))
    setBeneficiaryStore((prev) => ({
      ...prev,
      [mobile]: prev[mobile] || DEFAULT_BENEFICIARIES.map((item) => ({ ...item })),
    }))
    onShowToast?.(`Customer ${details.fullName} verified successfully`)
  }

  const handleVerifyBank = (bankId) => {
    setBeneficiaryStore((prev) => {
      const list = prev[mobile] || DEFAULT_BENEFICIARIES
      return {
        ...prev,
        [mobile]: list.map((item) =>
          item.id === bankId ? { ...item, verified: true } : item
        ),
      }
    })
    onShowToast?.('Bank account verified. Ready for payout.')
  }

  const handleAddAccount = (newAccount) => {
    setBeneficiaryStore((prev) => {
      const currentList = prev[mobile] || DEFAULT_BENEFICIARIES
      if (currentList.length >= MAX_BANK_ACCOUNTS) return prev
      const nextId =
        currentList.length > 0
          ? Math.max(...currentList.map((item) => item.id)) + 1
          : 1
      return {
        ...prev,
        [mobile]: [
          ...currentList,
          {
            id: nextId,
            ...newAccount,
            verified: false,
          },
        ],
      }
    })
    onShowToast?.(`${newAccount.bank} account added. Click Verify to enable payouts.`)
  }

  const handlePayBank = (beneficiary) => {
    onShowToast?.(`Initiating payout to ${beneficiary.name} (${beneficiary.bank})`)
    onInitiatePayoutModal?.(`Payout (${beneficiary.bank})`)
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
      <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-500/10 border border-[#BFDBFE] dark:border-blue-500/30 px-4 py-3 text-[12.5px] font-medium text-[#1D4ED8] dark:text-blue-300">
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
            onVerifyCustomer={handleVerifyCustomer}
          />
        )}
      </div>

      {/* Bottom Full-Width Beneficiary List */}
      {isFetched && verifiedCustomer && (
        <BeneficiaryListCard
          beneficiaries={beneficiaries}
          maxAccounts={MAX_BANK_ACCOUNTS}
          onOpenAddBank={() => setIsAddBankOpen(true)}
          onVerifyBank={handleVerifyBank}
          onPayBank={handlePayBank}
        />
      )}

      {/* Add Bank Account Modal */}
      <AddBankAccountModal
        isOpen={isAddBankOpen}
        onClose={() => setIsAddBankOpen(false)}
        onAddAccount={handleAddAccount}
      />
    </section>
  )
}
