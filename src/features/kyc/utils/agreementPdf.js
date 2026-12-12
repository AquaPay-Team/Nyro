/**
 * Pure-JS minimal single-page PDF 1.4 generator for the NYRO Agent Agreement.
 * Produces a valid downloadable PDF Blob with zero external dependencies.
 */

function escapePdfText(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text, maxChars = 84) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let current = ''
  for (const word of words) {
    if (!current) {
      current = word
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export function buildAgreementPdfBlob({
  title = 'NYRO Agent Agreement',
  dateString = '',
  agentName = 'Agent',
  place = 'India',
  mobileNumber = '',
  clauses = [],
  disclaimer = 'This is a system generated document. No physical signature required.',
}) {
  const ops = []
  let y = 760

  const addTextLine = (text, { x = 56, size = 10.5, bold = false, centered = false, gap = 16 } = {}) => {
    const font = bold ? '/F2' : '/F1'
    const safe = escapePdfText(text)
    const drawX = centered ? Math.max(56, Math.round(298 - safe.length * size * 0.25)) : x
    ops.push(`BT ${font} ${size} Tf 1 0 0 1 ${drawX} ${y} Tm (${safe}) Tj ET`)
    y -= gap
  }

  addTextLine(title, { size: 16, bold: true, centered: true, gap: 28 })

  for (const line of wrapText(
    `This Agent Agreement ("Agreement") is made on this ${dateString} by and between:`,
    84,
  )) {
    addTextLine(line, { size: 10.5, gap: 15 })
  }
  y -= 4
  for (const line of wrapText(
    'NYRO, a company incorporated under the Companies Act, 2013, hereinafter referred to as the "Company".',
    84,
  )) {
    addTextLine(line, { size: 10.5, gap: 15 })
  }
  y -= 4
  addTextLine('AND', { size: 10.5, bold: true, gap: 18 })
  for (const line of wrapText(
    `${agentName}, residing at ${place}, hereinafter referred to as the "Agent"`,
    84,
  )) {
    addTextLine(line, { size: 10.5, gap: 15 })
  }
  y -= 8

  clauses.forEach((clause, idx) => {
    const wrapped = wrapText(`${idx + 1}. ${clause}`, 82)
    wrapped.forEach((line, lineIdx) => {
      addTextLine(line, { x: lineIdx === 0 ? 56 : 70, size: 10, gap: 14 })
    })
    y -= 2
  })

  y -= 6
  ops.push(`0.7 w 56 ${y} m 540 ${y} l S`)
  y -= 20

  addTextLine(`Date: ${dateString}`, { size: 10.5, bold: true, gap: 16 })
  addTextLine(`Place: ${place}`, { size: 10.5, bold: true, gap: 16 })
  addTextLine(`Signature Name: ${agentName}`, { size: 10.5, bold: true, gap: 16 })
  addTextLine(`Mobile Number: ${mobileNumber || 'N/A'}`, { size: 10.5, bold: true, gap: 24 })

  addTextLine(disclaimer, { size: 9, centered: true, gap: 14 })

  const streamContent = ops.join('\n')
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj',
    `4 0 obj << /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += `${obj}\n`
  }
  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  return new Blob([pdf], { type: 'application/pdf' })
}
