
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

function AddMoneyAmount({ selectedPlan, onBack, onAddMoney }) {
  const [amount, setAmount] = useState("");
  const [amountOptions, setAmountOptions] = useState([]);
  const [selectedAmount, setSelectedAmount] = useState(null);

  const numericAmount = Number(amount);

  // Generate five unique random amounts within Rs. 15 of entered amount
  useEffect(() => {
    if (
      !amount ||
      !Number.isSafeInteger(numericAmount) ||
      numericAmount <= 0
    ) {
      setAmountOptions([]);
      return;
    }

    const minimum = Math.max(1, numericAmount - 15);
    const maximum = numericAmount + 15;

    const availableAmounts = [];

    for (let value = minimum; value <= maximum; value++) {
      if (value !== numericAmount) {
        availableAmounts.push(value);
      }
    }

    // Shuffle available amounts and select five unique options
    for (let i = availableAmounts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableAmounts[i], availableAmounts[j]] = [
        availableAmounts[j],
        availableAmounts[i],
      ];
    }

    setAmountOptions(availableAmounts.slice(0, 5));
  }, [amount, numericAmount]);

  // Handle amount input
  const handleAmountChange = (value) => {
    setAmount(value);
    setSelectedAmount(null);
  };

  // Continue with selected amount
  const handleAddMoney = () => {
    if (!selectedAmount || selectedAmount <= 0) return;

    onAddMoney({
      plan: selectedPlan,
      amount: selectedAmount,
    });
  };

  const canContinue =
    Number.isSafeInteger(numericAmount) &&
    numericAmount > 0 &&
    selectedAmount !== null;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Back Navigation */}
      <button
        type="button"
        onClick={onBack}
        className="mb-5 text-sm font-semibold text-brand transition hover:opacity-75"
      >
        ← Back to Plans
      </button>

      {/* Amount Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:border-slate-400 sm:p-7">

        {/* Heading */}
        <div className="mb-7 border-b border-slate-100 pb-5">
          <h2 className="text-xl font-bold text-slate-800">
            Enter Amount
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Selected Plan:{" "}
            <span className="font-semibold text-slate-700">
              {selectedPlan.name}
            </span>
          </p>
        </div>

        {/* Amount Input */}
        <label
          htmlFor="add-money-amount"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Amount (INR)
        </label>

        <div className="flex items-center rounded-xl border border-slate-300 px-4 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/10">
          <span className="text-lg font-semibold text-slate-500">
            ₹
          </span>

          <input
            id="add-money-amount"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(event) =>
              handleAmountChange(event.target.value)
            }
            placeholder="Enter amount"
            className="w-full border-0 bg-transparent px-3 py-4 text-lg font-semibold text-slate-800 outline-none focus:ring-0"
          />
        </div>

        {/* Suggested Amounts */}
        {amountOptions.length > 0 && (
          <div className="mt-7">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-slate-800">
                Select Amount
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Choose one of the suggested amounts to continue.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {amountOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSelectedAmount(option)}
                  className={`rounded-xl border px-3 py-4 text-base font-bold tabular-nums transition duration-200 ${
                    selectedAmount === option
                      ? "border-brand bg-subtle text-inkPrimary ring-2 ring-brand/10"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                  }`}
                >
                  ₹{option.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Invalid Amount Notice */}
        {amount &&
          (!Number.isSafeInteger(numericAmount) ||
            numericAmount <= 0) && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
              Please enter a valid positive whole-number amount.
            </p>
          )}

        {/* Selected Amount */}
        {selectedAmount !== null && (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">
              Selected Amount
            </span>

            <span className="text-base font-bold text-slate-800">
              ₹{selectedAmount.toLocaleString("en-IN")}
            </span>
          </div>
        )}

        {/* Add Money Button */}
        <button
          type="button"
          onClick={handleAddMoney}
          disabled={!canContinue}
          className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-4 text-sm font-bold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:opacity-70"
        >
          Add Money
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default AddMoneyAmount;
