import { addMoneyPlans, paymentMethods } from "./addMoneyData";

function AddMoneyPlans({ onSelectPlan }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {addMoneyPlans.map((plan) => (
        <div
          key={plan.id}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md"
        >
          {/* Plan Header */}
          <div className="flex min-h-[88px] items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
            <div className="min-w-0">
              <h3 className="text-base font-bold leading-6 text-slate-800">
                {plan.name}
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {plan.subtitle || "Settlement Plan"}
              </p>
            </div>
          </div>

          {/* Payment Rates */}
          <div className="p-5">
            <div className="grid grid-cols-[1.3fr_0.8fr_0.8fr] items-center gap-2 border-b border-slate-200 pb-3">
              <span className="text-xs font-bold leading-4 text-slate-500">
                Payment Category
              </span>
              <span className="text-center text-xs font-bold leading-4 text-slate-500">
                T+1 Settlement
              </span>
              <span className="text-center text-xs font-bold leading-4 text-slate-500">
                Instant Extra
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {paymentMethods.map((method) => (
                <div
                  key={method.name}
                  className="grid grid-cols-[1.3fr_0.8fr_0.8fr] items-center gap-2 py-4"
                >
                  <span className="text-xs font-semibold leading-5 text-slate-700">
                    {method.name}
                  </span>

                  <span className="text-center text-sm font-bold tabular-nums text-slate-800">
                    {method.t1Rate}
                  </span>

                  <span className="text-center text-sm font-bold tabular-nums text-slate-700">
                    {method.instantExtra}
                  </span>
                </div>
              ))}
            </div>

            {/* Select Plan */}
            <button
              type="button"
              onClick={() => onSelectPlan(plan)}
              className="mt-4 flex w-full items-center justify-center rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2"
            >
              Select Plan
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AddMoneyPlans;
