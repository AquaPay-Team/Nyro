import { useState, useEffect } from 'react'

export default function ServiceModal({ isOpen, serviceName, onClose, onSubmitEntry }) {
  const [amount, setAmount] = useState('10001.00')
  const [product, setProduct] = useState('Add Money (Silver 2)')

  useEffect(() => {
    if (serviceName?.startsWith('Payout (')) {
      setProduct(serviceName)
    } else if (serviceName === 'Payout') {
      setProduct('Payout (Instant IMPS)')
    } else if (serviceName === 'BBPS') {
      setProduct('BBPS Electricity / Utility')
    } else if (serviceName === 'Offline Credit Card' || serviceName === 'Credit Card') {
      setProduct('Offline Credit Card Bill Pay')
    } else if (serviceName?.startsWith('Add Money (')) {
      setProduct(serviceName)
    } else if (serviceName === 'Add Money') {
      setProduct('Add Money (Silver 2)')
    } else if (serviceName === 'T360') {
      setProduct('T360 Instant Settlement')
    } else if (serviceName === 'UPI Request') {
      setProduct('UPI 2.0 Payment Request')
    } else if (serviceName === 'CMS') {
      setProduct('Bank CMS Cash Collection')
    } else if (serviceName === 'ABPS') {
      setProduct('Aadhaar Payment Bridge (ABPS)')
    } else if (serviceName === 'DMT') {
      setProduct('Domestic Money Transfer (DMT)')
    } else {
      setProduct('NYRO Instant Settlement')
    }
  }, [serviceName])

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmitEntry({
      amount: parseFloat(amount || '10001').toFixed(2),
      product: product,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/50 backdrop-blur-[2px] p-4">
      <div className="bg-surface border border-borderDefault rounded-xl max-w-md w-full p-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E6552B]"></span>
            <h3 className="text-[15px] font-semibold text-inkPrimary">{serviceName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-inkMuted hover:text-inkPrimary p-1 rounded-lg transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-inkSecondary mb-1">
              Amount (INR)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-lg bg-subtle border border-borderDefault text-sm font-semibold tabular-nums text-inkPrimary focus:outline-none focus:bg-surface focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-inkSecondary mb-1">
              Payment Rail / Gateway
            </label>
            <select
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-subtle border border-borderDefault text-sm text-inkPrimary focus:outline-none focus:bg-surface focus:border-brand"
            >
              <option value="T360 Instant Settlement">T360 Instant Settlement</option>
              <option value="Payout (Instant IMPS)">Payout (Instant IMPS)</option>
              <option value="Payout (NEFT Batch)">Payout (NEFT Batch)</option>
              <option value="Add Money (Silver 2)">Add Money (Silver 2)</option>
              <option value="Add Money (Silver 4)">Add Money (Silver 4)</option>
              <option value="BBPS Electricity / Utility">BBPS Electricity / Utility</option>
              <option value="Offline Credit Card Bill Pay">Offline Credit Card Bill Pay</option>
              <option value="UPI 2.0 Payment Request">UPI 2.0 Payment Request</option>
              <option value="Bank CMS Cash Collection">Bank CMS Cash Collection</option>
              <option value="Aadhaar Payment Bridge (ABPS)">Aadhaar Payment Bridge (ABPS)</option>
              <option value="Domestic Money Transfer (DMT)">Domestic Money Transfer (DMT)</option>
              <option value="NYRO Instant Settlement">NYRO Instant Settlement</option>
            </select>
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-inkSecondary hover:bg-subtle border border-borderDefault transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-95 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #0F1E3D 0%, #2E489E 100%)' }}
            >
              Confirm Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
