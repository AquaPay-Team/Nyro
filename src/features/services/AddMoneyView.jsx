import { useState } from 'react'

const PAYMENT_CATEGORIES = [
  { label: 'Debit Card', tPlusOne: '1.70%', instantExtra: '0.10%' },
  { label: 'Credit Card', tPlusOne: '1.88%', instantExtra: '0.17%' },
  { label: 'UPI Credit Card', tPlusOne: '1.82%', instantExtra: '0.12%' },
  { label: 'UPI', tPlusOne: '1.95%', instantExtra: '0.20%' },
  { label: 'Corporate', tPlusOne: '1.85%', instantExtra: '0.15%' },
]

const SETTLEMENT_PLANS = [
  { id: 'silver-1', name: 'Silver 1', subtitle: 'Settlement Plan' },
  { id: 'diamond-3', name: 'Diamond 3', subtitle: 'Settlement Plan' },
  { id: 'silver-2', name: 'Silver 2', subtitle: 'Settlement Plan' },
  { id: 'diamond-4', name: 'Diamond 4', subtitle: 'Settlement Plan' },
  { id: 'silver-5', name: 'Silver 5', subtitle: 'T+1 Settlement' },
  { id: 'silver-4', name: 'Silver 4', subtitle: 'Settlement Plan' },
]

function SettlementPlanCard({ plan, isSelected, onSelectPlan }) {
  return (
    <div
      className={`bg-surface rounded-2xl border p-5 flex flex-col justify-between transition-all ${
        isSelected
          ? 'border-[#243C88] ring-2 ring-[#243C88]/15 shadow-md'
          : 'border-borderDefault shadow-xs hover:shadow-md hover:border-[#243C88]/40'
      }`}
    >
      <div>
        <div className="pb-3.5 mb-3.5 border-b border-borderSubtle">
          <h3 className="text-[15.5px] font-bold text-inkPrimary leading-snug">
            {plan.name}
          </h3>
          <p className="text-[12px] text-inkMuted mt-0.5">{plan.subtitle}</p>
        </div>

        <div className="mb-5">
          <div className="grid grid-cols-[1.4fr_1fr_0.9fr] gap-2 pb-2 text-[11px] font-medium text-inkMuted border-b border-borderSubtle/80">
            <span>Payment Category</span>
            <span className="text-right">T+1 Settlement</span>
            <span className="text-right">Instant Extra</span>
          </div>

          <div className="divide-y divide-borderSubtle/60">
            {PAYMENT_CATEGORIES.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[1.4fr_1fr_0.9fr] gap-2 py-2.5 text-[12.5px] items-center"
              >
                <span className="text-inkSecondary font-medium truncate">
                  {row.label}
                </span>
                <span className="text-right font-semibold text-inkPrimary tabular-nums">
                  {row.tPlusOne}
                </span>
                <span className="text-right font-semibold text-inkPrimary tabular-nums">
                  {row.instantExtra}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelectPlan(plan)}
        className={`w-full py-2.5 px-4 rounded-lg text-[13px] font-semibold text-white transition-colors shadow-xs cursor-pointer ${
          isSelected
            ? 'bg-[#0F1E3D] hover:bg-[#1A2E5A]'
            : 'bg-[#243C88] hover:bg-[#1E3A8A]'
        }`}
      >
        {isSelected ? `Selected — ${plan.name}` : 'Select Plan'}
      </button>
    </div>
  )
}

/**
 * Dedicated Services -> Add Money view displaying settlement plans and fee schedules.
 */
export default function AddMoneyView({ onBackToDashboard, onSelectPlanModal, onShowToast }) {
  const [selectedPlanId, setSelectedPlanId] = useState(null)

  const handleSelectPlan = (plan) => {
    setSelectedPlanId(plan.id)
    onShowToast?.(`${plan.name} settlement plan selected`)
    onSelectPlanModal?.(`Add Money (${plan.name})`)
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-inkMuted">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="text-inkSecondary hover:text-brand font-medium transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <span>/</span>
            <span>Services</span>
            <span>/</span>
            <span className="font-medium text-inkSecondary">Add Money</span>
          </nav>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-brandTint border border-brand/15 text-[#243C88] dark:text-blue-400 flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
            </div>
            <div>
              <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight leading-tight">
                Add Money
              </h1>
              <p className="text-[12.5px] text-inkMuted mt-0.5">
                Choose a settlement plan to add money
              </p>
            </div>
          </div>
        </div>

        {onBackToDashboard && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="self-start sm:self-auto px-3.5 py-2 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-[12.5px] font-semibold text-inkPrimary shadow-xs transition-colors cursor-pointer"
          >
            Back to Dashboard
          </button>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {SETTLEMENT_PLANS.map((plan) => (
          <SettlementPlanCard
            key={plan.id}
            plan={plan}
            isSelected={selectedPlanId === plan.id}
            onSelectPlan={handleSelectPlan}
          />
        ))}
      </div>
    </section>
  )
}
