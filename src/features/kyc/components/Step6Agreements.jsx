import { useState, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  Loader2,
  Minus,
  Plus,
  Printer,
  RotateCcw,
} from 'lucide-react'
import { kycApi, parseApiError } from '../api/kycApi'
import { buildAgreementPdfBlob } from '../utils/agreementPdf'
import { resolveActualPersonName } from '../utils/consentScripts'

const FALLBACK_CLAUSES = [
  'I hereby undertake to use Payment Gateway services with my "user ID" only after agreeing to the online agreement on NYRO portal.',
  'I hereby declare that I will use my own Credit Card/Debit Card/Net banking/UPI only.',
  'In case of any chargeback or fraud transaction claim, NYRO reserves the right to recover the amount.',
  'NYRO may suspend settlement during suspicious activities.',
  'I agree to use services only for legal business purposes.',
  'I will not tamper, hack, or misuse the services.',
  'NYRO shall not be liable for any damages arising from misuse.',
  'I confirm all information provided by me is correct.',
  'I do not have any criminal background.',
  'This declaration is made voluntarily and knowingly.',
]

function normalizeCompanyBranding(text) {
  return String(text || '').replace(/AquaPay/gi, 'NYRO')
}

function formatCurrentDate() {
  return new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/**
 * Step 6: NYRO Agent Agreement presented in a PDF-style document viewer with zoom, print, download, and single consent checkbox.
 */
export default function Step6Agreements({
  formData = {},
  actualName = '',
  onChange,
  onPrev,
  onNext,
  onStepComplete,
}) {
  const [agreement, setAgreement] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAccepting, setIsAccepting] = useState(false)
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    let active = true
    kycApi
      .getAgreement()
      .then((res) => {
        if (!active) return
        setAgreement(res)
        if (res?.agreementCode || res?.agreementVersion) {
          onChange({
            agreementCode: res.agreementCode || 'NYRO-MERCHANT-MSA',
            agreementVersion: res.agreementVersion || '2026.1',
            ...(res.isAccepted
              ? {
                  agreedTerms: true,
                  agreedDataProcessing: true,
                  agreedCreditCheck: true,
                }
              : {}),
          })
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const docDetails = useMemo(() => {
    const clauses = Array.isArray(agreement?.clauses) && agreement.clauses.length > 0
      ? agreement.clauses.map(normalizeCompanyBranding)
      : FALLBACK_CLAUSES

    const dateString = agreement?.signSection?.date || formatCurrentDate()
    const agentName =
      resolveActualPersonName(
        formData?.aadhaarVerifiedName,
        formData?.fullName,
        agreement?.signSection?.signatureName,
        agreement?.agentDetails?.name,
        actualName,
      ) || 'Authorized Signatory'
    const place =
      agreement?.signSection?.place ||
      agreement?.agentDetails?.city ||
      formData?.shopAddress ||
      'India'
    const rawMobile =
      agreement?.signSection?.mobileNumber ||
      agreement?.agentDetails?.mobile ||
      formData?.phone ||
      ''
    const mobileNumber = rawMobile
      ? String(rawMobile).startsWith('+')
        ? String(rawMobile)
        : `+91${String(rawMobile).replace(/\D/g, '').slice(-10)}`
      : ''
    const disclaimer =
      agreement?.signSection?.disclaimer ||
      'This is a system generated document. No physical signature required.'

    return {
      title: 'NYRO Agent Agreement',
      dateString,
      agentName,
      place,
      mobileNumber,
      clauses,
      disclaimer,
    }
  }, [agreement, formData])

  const agreedAll = Boolean(formData?.agreedTerms)

  const handleToggleAgree = (checked) => {
    onChange({
      agreedTerms: checked,
      agreedDataProcessing: checked,
      agreedCreditCheck: checked,
    })
  }

  const handleDownloadAgreement = () => {
    try {
      const pdfBlob = buildAgreementPdfBlob(docDetails)
      const url = URL.createObjectURL(pdfBlob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'NYRO-Agent-Agreement.pdf'
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toast.error('Unable to download agreement PDF right now.')
    }
  }

  const handlePrintAgreement = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print()
    }
  }

  const handleAcceptAndContinue = async () => {
    if (!agreedAll) {
      toast.error('Please agree to all terms and conditions before proceeding.')
      return
    }
    setIsAccepting(true)
    try {
      await kycApi.acceptAgreement({
        accepted: true,
        agreementCode: formData.agreementCode || agreement?.agreementCode || 'NYRO-MERCHANT-MSA',
        agreementVersion: formData.agreementVersion || agreement?.agreementVersion || '2026.1',
      })
      onStepComplete?.(6, true)
      toast.success('Merchant agreement accepted.')
      onNext?.()
    } catch (err) {
      const { message } = parseApiError(err, 'Unable to record agreement acceptance.')
      toast.error(message)
    } finally {
      setIsAccepting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold" style={{ color: 'var(--nyro-text-primary)' }}>
          {docDetails.title}
        </h2>
        <span className="text-xs font-medium" style={{ color: 'var(--nyro-text-muted)' }}>
          {formData.agreementCode || agreement?.agreementCode || 'NYRO-MERCHANT-MSA'} ·{' '}
          {formData.agreementVersion || agreement?.agreementVersion || 'v1.0'}
        </span>
      </div>

      {isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--nyro-text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading NYRO Agent Agreement...</span>
        </div>
      ) : (
        <div
          className="rounded-xl border overflow-hidden shadow-xs"
          style={{ borderColor: 'var(--nyro-border)', backgroundColor: '#525659' }}
        >
          {/* PDF Viewer Chrome Toolbar */}
          <div className="bg-[#323639] text-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs select-none border-b border-black/30">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="font-mono text-[11px] truncate text-slate-200">
                nyro-agent-agreement.pdf
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-black/25 text-[11px] tabular-nums">1 / 1</span>
              <span className="text-slate-500">|</span>
              <button
                type="button"
                aria-label="Zoom out agreement"
                onClick={() => setZoom((z) => Math.max(75, z - 10))}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 py-0.5 rounded bg-black/25 text-[11px] font-mono tabular-nums min-w-12 text-center">
                {zoom}%
              </span>
              <button
                type="button"
                aria-label="Zoom in agreement"
                onClick={() => setZoom((z) => Math.min(125, z + 10))}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset zoom"
                onClick={() => setZoom(100)}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Download agreement PDF"
                onClick={handleDownloadAgreement}
                className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Print agreement"
                onClick={handlePrintAgreement}
                className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Document Paper Viewport */}
          <div className="max-h-[500px] overflow-y-auto p-4 sm:p-8 bg-[#525659]">
            <div
              className="mx-auto max-w-2xl bg-white text-slate-900 shadow-xl px-7 py-9 sm:px-12 sm:py-12 transition-transform origin-top"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <h3 className="text-center text-lg sm:text-xl font-bold underline underline-offset-4 text-slate-950 mb-7">
                {docDetails.title}
              </h3>

              <div className="space-y-3 text-xs sm:text-[13px] leading-relaxed text-slate-800">
                <p>
                  This Agent Agreement (&ldquo;Agreement&rdquo;) is made on this{' '}
                  <strong className="text-slate-950">{docDetails.dateString}</strong> by and between:
                </p>

                <p>
                  <strong className="text-slate-950">NYRO</strong>, a company incorporated under the Companies Act, 2013,
                  hereinafter referred to as the &ldquo;Company&rdquo;.
                </p>

                <p className="font-bold text-slate-950">AND</p>

                <p>
                  <strong className="text-slate-950">{docDetails.agentName}</strong>, residing at{' '}
                  {docDetails.place}, hereinafter referred to as the &ldquo;Agent&rdquo;
                </p>
              </div>

              <ol className="mt-5 space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-800 list-decimal pl-5">
                {docDetails.clauses.map((clause, index) => (
                  <li key={index} className="pl-1">
                    {clause}
                  </li>
                ))}
              </ol>

              <hr className="my-7 border-slate-300" />

              <div className="space-y-1.5 text-xs sm:text-[13px] text-slate-900 font-bold">
                <p>Date: {docDetails.dateString}</p>
                <p>Place: {docDetails.place}</p>
                <p>Signature Name: {docDetails.agentName}</p>
                {docDetails.mobileNumber ? <p>Mobile Number: {docDetails.mobileNumber}</p> : null}
              </div>

              <p className="mt-8 text-center text-[11px] italic text-slate-500">
                {docDetails.disclaimer}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Consent Checkbox + Download Link */}
      <div className="space-y-2 pt-1">
        <label
          className="inline-flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-medium select-none"
          style={{ color: 'var(--nyro-text-primary)' }}
        >
          <input
            type="checkbox"
            checked={agreedAll}
            onChange={(e) => handleToggleAgree(e.target.checked)}
            className="size-4 accent-[#0284c7] cursor-pointer rounded"
          />
          <span>I agree to all terms and conditions</span>
        </label>

        <div>
          <button
            type="button"
            onClick={handleDownloadAgreement}
            className="text-xs font-semibold underline underline-offset-2 cursor-pointer hover:opacity-80"
            style={{ color: '#0284c7' }}
          >
            Download Agreement
          </button>
        </div>
      </div>

      {/* Step 6 Footer */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
        style={{ borderColor: 'var(--nyro-border)' }}
      >
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer"
          style={{
            borderColor: 'var(--nyro-border)',
            color: 'var(--nyro-text-primary)',
            backgroundColor: 'var(--nyro-surface)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          disabled={!agreedAll || isAccepting}
          onClick={handleAcceptAndContinue}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#0284c7' }}
        >
          {isAccepting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          <span>{isAccepting ? 'Saving Agreement...' : 'Proceed & Continue'}</span>
          {!isAccepting && <ArrowRight className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
