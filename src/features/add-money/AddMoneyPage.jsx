import { useState } from "react";
import { ArrowLeft, Wallet } from "lucide-react";
import AddMoneyPlans from "./AddMoneyPlans";
import AddMoneyAmount from "./AddMoneyAmount";

function AddMoneyPage() {
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [handoffReady, setHandoffReady] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState(null);

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    setHandoffReady(false);
  };

  const handleBack = () => {
    setSelectedPlan(null);
    setHandoffReady(false);
    setPaymentDetails(null);
  };

  const handleAddMoney = (details) => {
    setPaymentDetails(details);
    setHandoffReady(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <Wallet size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Add Money
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {selectedPlan
                  ? "Enter your amount and continue"
                  : "Choose a settlement plan to add money"}
              </p>
            </div>
          </div>
        </div>

        {!selectedPlan ? (
          <AddMoneyPlans onSelectPlan={handleSelectPlan} />
        ) : (
          <>
            <AddMoneyAmount
              selectedPlan={selectedPlan}
              onBack={handleBack}
              onAddMoney={handleAddMoney}
            />

            {handoffReady && paymentDetails && (
              <div className="mx-auto mt-5 max-w-3xl rounded-xl border border-blue-200 bg-blue-50 p-4">
                <h3 className="font-bold text-blue-800">
                  Ready for payment gateway integration
                </h3>

                <p className="mt-2 text-sm text-blue-700">
                  Plan: {paymentDetails.plan.name}
                </p>

                <p className="text-sm text-blue-700">
                  Selected Amount: ₹
                  {paymentDetails.amount.toLocaleString("en-IN")}
                </p>

                <p className="mt-2 text-xs text-blue-600">
                  Razorpay order creation and payment redirect will be
                  connected here by the integration team. No payment has
                  been initiated.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AddMoneyPage;
