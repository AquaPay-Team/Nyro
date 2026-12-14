import React, { useEffect, useRef } from 'react'

export default function InvoiceModal({ transaction, onClose }) {
  const invoiceRef = useRef(null)

  useEffect(() => {
    if (!transaction) return undefined
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [transaction, onClose])

  if (!transaction) return null

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    // Generate text/receipt file download for offline record
    const receiptContent = `
========================================
           NYRO TECHNOLOGIES
               INVOICE
========================================
Date: ${transaction.date || '—'} ${transaction.time || ''}

AGENT DETAILS:
Name  : ${transaction.userName ? transaction.userName.replace(/\s*\(\d+\)/, '') : transaction.name || 'Merchant'}
Shop  : ${transaction.shopName || transaction.shop || '—'}
Phone : ${transaction.phone || '—'}

CONSUMER DETAILS:
Operator Name: ${transaction.operatorName || (typeof transaction.txnDetails === 'string' ? transaction.txnDetails : transaction.product) || 'TRANSACTION'}

TRANSACTION DETAILS:
TXN ID  : ${transaction.txnId}
Amount  : Rs. ${transaction.amount}
Ref No. : ${transaction.refNo || transaction.utr || '-'}
Status  : ${(transaction.status || 'SUCCESS').toUpperCase()}

----------------------------------------
Total Amount: Rs. ${transaction.amount}
----------------------------------------

Thank you for your business!
========================================
`.trim()

    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Invoice_${transaction.txnId || 'receipt'}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const agentName = transaction.userName ? transaction.userName.replace(/\s*\(\d+\)/, '') : transaction.name || 'Merchant'
  const consumerOperator = transaction.operatorName || (typeof transaction.txnDetails === 'string' ? transaction.txnDetails : transaction.product) || 'TRANSACTION'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Transaction Invoice"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex flex-col items-center justify-start py-6 px-4 sm:px-6"
    >
      {/* Top Bar matching reference */}
      <div className="w-full max-w-4xl bg-surface border border-borderDefault rounded-xl px-5 py-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 mb-6 print:hidden">
        {/* Home Button on Left */}
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>Home</span>
        </button>

        {/* Support + Action Buttons on Right */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-inkSecondary font-medium mr-1">
            <svg className="w-4 h-4 text-inkMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>Support- 7777978257</span>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="h-9 px-4 rounded-lg bg-[#243C88] hover:bg-[#1E3A8A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="h-9 px-4 rounded-lg bg-[#0F1E3D] hover:bg-[#1A2E5A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Invoice Card Container matching media_1796037620330_0da89c82.png */}
      <div
        ref={invoiceRef}
        className="w-full max-w-3xl bg-white text-slate-800 rounded-xl border border-slate-200 shadow-md p-8 sm:p-10 space-y-8 print:border-none print:shadow-none print:p-0 print:max-w-none"
      >
        {/* Header Row: Logo & Invoice Date */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3.5">
            {/* Official NYRO Geometric Folded 'N' Emblem */}
            <svg className="w-10 h-10 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Left Vertical Pillar - Midnight Navy */}
              <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" />
              {/* Right Vertical Pillar - Midnight Navy */}
              <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" />
              {/* Top-Right Triangle Fold - Signature Vibrant Vermilion Orange */}
              <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
              {/* Diagonal Ribbon - Signature Royal Cobalt Blue */}
              <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" />
              {/* Subtle Geometric Layer Shadow on Left Top */}
              <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.45" />
            </svg>
            <div className="flex flex-col leading-none min-w-0">
              <span className="text-xl sm:text-2xl font-black tracking-[0.05em] text-[#0F1E3D]">
                NYRO
              </span>
              <span className="text-[0.65rem] font-bold tracking-[0.24em] text-[#2E489E] mt-1 uppercase">
                TECHNOLOGIES
              </span>
              <p className="text-[10px] text-slate-400 font-medium mt-1">Fintech & Digital Payments Solution</p>
            </div>
          </div>

          <div className="text-right">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-wide uppercase">
              INVOICE
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Date: <span className="text-slate-800 font-semibold">{transaction.date || '29/11/26'} {transaction.time || '22:46'}</span>
            </p>
          </div>
        </div>

        {/* 2-Column Details: AGENT DETAILS & CONSUMER DETAILS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          {/* Agent Details */}
          <div className="space-y-1.5 text-xs">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2 text-slate-700">
              AGENT DETAILS
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 w-16">Name :</span>
              <span className="font-semibold text-slate-800">{agentName}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 w-16">Shop :</span>
              <span className="font-semibold text-slate-800">{transaction.shopName || transaction.shop || '—'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 w-16">Phone:</span>
              <span className="font-semibold text-slate-800">{transaction.phone || '—'}</span>
            </div>
          </div>

          {/* Consumer Details */}
          <div className="space-y-1.5 text-xs">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2 text-slate-700">
              CONSUMER DETAILS
            </h3>
            <div className="flex items-start gap-2">
              <span className="text-slate-500">Operator Name:</span>
              <span className="font-semibold text-slate-800 uppercase">{consumerOperator}</span>
            </div>
          </div>
        </div>

        {/* Item Table */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">TXN ID</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Ref No.</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3.5 px-4 font-mono font-medium text-slate-800 text-[11px]">
                  {transaction.txnId}
                </td>
                <td className="py-3.5 px-4 font-semibold text-slate-800">
                  {transaction.amount}
                </td>
                <td className="py-3.5 px-4 text-slate-500">
                  {transaction.refNo || transaction.utr || '-'}
                </td>
                <td className="py-3.5 px-4 font-bold text-emerald-600 uppercase text-[11px]">
                  {transaction.status ? transaction.status.toUpperCase() : 'SUCCESS'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Total Amount Row */}
        <div className="flex items-center justify-end gap-3 text-xs pt-1">
          <span className="text-slate-600 font-medium">Total Amount:</span>
          <span className="text-base font-bold text-slate-900">
            Rs. {transaction.amount}
          </span>
        </div>

        {/* Footer */}
        <div className="pt-8 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500 font-medium italic">
            Thank you for your business!
          </p>
        </div>
      </div>
    </div>
  )
}
