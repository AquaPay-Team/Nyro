import React, { useState } from 'react'
import {
  FloatingFilterShell,
  FloatingFilterHeader,
  FloatingFilterSelect,
  FloatingFilterInput,
  FloatingFilterDateRange,
  FloatingFilterActions,
} from './filters'
import {
  PRODUCT_SERVICE_OPTIONS,
  ADD_MONEY_PRODUCT_OPTIONS,
  STATUS_FILTER_OPTIONS,
  RUPAY_STATUS_FILTER_OPTIONS,
  FILTER_USER_DETAILS_OPTIONS,
  FILTER_REFERENCE_DETAILS_OPTIONS,
  FILTER_STATUS_OPTIONS,
} from '../constants'

export default function ReportFilterDrawer({
  isOpen,
  onClose,
  reportType = 'all',
  isPayout = false,
  isRupay = false,
  isBbps = false,
  isCc = false,
  isAdd = false,
  isComm = false,
  statusFilter = 'All Statuses',
  onStatusChange,
  productFilter = 'All Products',
  onProductChange,
  txnIdFilter = '',
  onTxnIdChange,
  userIdFilter = '',
  onUserIdChange,
  userDetailsFilter = 'All',
  onUserDetailsChange,
  referenceDetailsFilter = 'All',
  onReferenceDetailsChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onReset,
  onApply,
}) {
  const [openDropdown, setOpenDropdown] = useState(null) // 'status' | 'product' | 'userDetails' | 'referenceDetails' | null

  if (!isOpen) return null

  const isPayoutReport = isPayout || reportType === 'payout'
  const isRupayReport = isRupay || reportType === 'rupay'
  const isBbpsReport = isBbps || reportType === 'bbps'
  const isCcReport = isCc || reportType === 'cc'
  const isAddReport = isAdd || reportType === 'add'
  const isCommReport = isComm || reportType === 'comm'

  const handleToggle = (name) => {
    setOpenDropdown((prev) => (prev === name ? null : name))
  }

  // Select options for Status based on report type
  const statusOptions = isPayoutReport
    ? FILTER_STATUS_OPTIONS
    : isRupayReport
    ? RUPAY_STATUS_FILTER_OPTIONS
    : STATUS_FILTER_OPTIONS

  // Determine label and placeholder for Txn ID field
  const txnIdLabel = (isBbpsReport || isAddReport)
    ? 'Transaction ID'
    : isCcReport
    ? 'TXN ID'
    : 'Txn ID'

  const txnIdPlaceholder = (isBbpsReport || isAddReport)
    ? 'Enter Transaction ID'
    : isCcReport
    ? 'Enter TXN ID'
    : 'Enter Txn ID'

  return (
    <FloatingFilterShell isOpen={isOpen} onClose={onClose} width="w-[320px] sm:w-[360px]">
      {/* Title: "Filters" for Payout report, "Transaction Filters" for other reports */}
      <FloatingFilterHeader
        title={isPayoutReport ? 'Filters' : 'Transaction Filters'}
        onClose={onClose}
      />

      {/* 1. COMMISSION REPORT: ONLY Date filter */}
      {isCommReport ? (
        <FloatingFilterDateRange
          label="Date Range"
          fromDate={fromDate}
          onFromDateChange={onFromDateChange}
          toDate={toDate}
          onToDateChange={onToDateChange}
        />
      ) : isPayoutReport ? (
        /* 2. PAYOUT REPORT: User Details, Reference Details, Status (Media 1 & 7) */
        <>
          <FloatingFilterSelect
            label="User Details"
            value={userDetailsFilter || 'All'}
            options={FILTER_USER_DETAILS_OPTIONS}
            onChange={(val) => {
              onUserDetailsChange?.(val)
              setOpenDropdown(null)
            }}
            isOpen={openDropdown === 'userDetails'}
            onToggle={() => handleToggle('userDetails')}
            maxHeight="max-h-60"
            activeBorderColor="border-[#2E489E]"
          />

          <FloatingFilterSelect
            label="Reference Details"
            value={referenceDetailsFilter || 'All'}
            options={FILTER_REFERENCE_DETAILS_OPTIONS}
            onChange={(val) => {
              onReferenceDetailsChange?.(val)
              setOpenDropdown(null)
            }}
            isOpen={openDropdown === 'referenceDetails'}
            onToggle={() => handleToggle('referenceDetails')}
            maxHeight="max-h-60"
            activeBorderColor="border-[#2E489E]"
          />

          <FloatingFilterSelect
            label="Status"
            value={statusFilter || 'All'}
            options={FILTER_STATUS_OPTIONS}
            onChange={(val) => {
              onStatusChange?.(val)
              setOpenDropdown(null)
            }}
            isOpen={openDropdown === 'status'}
            onToggle={() => handleToggle('status')}
            activeBorderColor="border-[#2E489E]"
          />
        </>
      ) : (
        /* 3. OTHER REPORTS: Status, User ID / Txn ID / Product / Date Range */
        <>
          {/* Status Field */}
          <FloatingFilterSelect
            label="Status"
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => {
              onStatusChange?.(val)
              setOpenDropdown(null)
            }}
            isOpen={openDropdown === 'status'}
            onToggle={() => handleToggle('status')}
            activeBorderColor="border-[#2E489E]"
          />

          {/* User ID field - Rendered for BBPS Report & Add Money Report */}
          {(isBbpsReport || isAddReport) && (
            <FloatingFilterInput
              label="User ID"
              value={userIdFilter}
              onChange={onUserIdChange}
              placeholder="Enter User ID"
            />
          )}

          {/* Product / Service field for All Transaction Report (Media 2 & 6) */}
          {!isRupayReport && !isBbpsReport && !isCcReport && !isAddReport && (
            <FloatingFilterSelect
              label="Product / Service"
              value={productFilter || 'All Products'}
              options={PRODUCT_SERVICE_OPTIONS}
              onChange={(val) => {
                onProductChange?.(val)
                setOpenDropdown(null)
              }}
              isOpen={openDropdown === 'product'}
              onToggle={() => handleToggle('product')}
              maxHeight="max-h-64"
              activeBorderColor="border-[#2E489E]"
            />
          )}

          {/* Transaction ID / Txn ID field (rendered for all except Rupay) */}
          {!isRupayReport && (
            <FloatingFilterInput
              label={txnIdLabel}
              value={txnIdFilter}
              onChange={onTxnIdChange}
              placeholder={txnIdPlaceholder}
            />
          )}

          {/* Product field for Add Money Report (Media 8) */}
          {isAddReport && (
            <FloatingFilterSelect
              label="Product"
              value={productFilter || 'All Products'}
              options={ADD_MONEY_PRODUCT_OPTIONS}
              onChange={(val) => {
                onProductChange?.(val)
                setOpenDropdown(null)
              }}
              isOpen={openDropdown === 'product'}
              onToggle={() => handleToggle('product')}
              maxHeight="max-h-60"
              activeBorderColor="border-[#2E489E]"
            />
          )}

          {/* Date Range field: Stacked full width for Rupay, 2-column for others */}
          <FloatingFilterDateRange
            label={isRupayReport ? undefined : 'Date Range'}
            fromDate={fromDate}
            onFromDateChange={onFromDateChange}
            toDate={toDate}
            onToDateChange={onToDateChange}
            stacked={isRupayReport}
            fromLabel="From Date"
            toLabel="To Date"
          />
        </>
      )}

      {/* Footer Actions (Reset + Apply Filters) */}
      <FloatingFilterActions onReset={onReset} onApply={onApply} />
    </FloatingFilterShell>
  )
}
