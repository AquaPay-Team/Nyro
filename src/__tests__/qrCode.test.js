import { describe, expect, it } from 'vitest'
import {
  buildUpiPaymentUri,
  generateQrMatrix,
  gfMul,
  qrMatrixToSvgPath,
  rsRemainder,
} from '../utils/qrCode'

describe('ISO-18004 QR Code generator', () => {
  it('computes valid Reed-Solomon remainders whose syndrome evaluates to zero', () => {
    const data = Uint8Array.from([32, 65, 205, 69, 41, 220, 46, 128, 236, 17, 236, 17, 236, 17, 236, 17])
    const ec = rsRemainder(data, 10)
    expect(ec).toHaveLength(10)

    const full = Uint8Array.from([...data, ...ec])
    // Evaluate full codeword polynomial at alpha^0 .. alpha^9 in GF(256)
    let alphaPow = 1
    for (let rootIdx = 0; rootIdx < 10; rootIdx += 1) {
      let sum = 0
      for (const coeff of full) {
        sum = gfMul(sum, alphaPow) ^ coeff
      }
      expect(sum).toBe(0)
      alphaPow = gfMul(alphaPow, 2)
    }
  })

  it('builds valid NPCI UPI URIs with and without amount', () => {
    expect(
      buildUpiPaymentUri({
        pa: '9725509355@timecosmos',
        pn: 'VD CHAMPION PRIVATE LIMITED',
      }),
    ).toBe('upi://pay?pa=9725509355@timecosmos&pn=VD%20CHAMPION%20PRIVATE%20LIMITED&cu=INR')

    expect(
      buildUpiPaymentUri({
        pa: '9725509355@timecosmos',
        pn: 'VD CHAMPION PRIVATE LIMITED',
        amount: '500',
      }),
    ).toBe(
      'upi://pay?pa=9725509355@timecosmos&pn=VD%20CHAMPION%20PRIVATE%20LIMITED&cu=INR&am=500.00',
    )
  })

  it('generates a compliant QR matrix with finder patterns, dark module, timing, and SVG path', () => {
    const uri = buildUpiPaymentUri({
      pa: '9725509355@timecosmos',
      pn: 'VD CHAMPION PRIVATE LIMITED',
      amount: '1250.50',
    })
    const qr = generateQrMatrix(uri)
    expect(qr.version).toBeGreaterThanOrEqual(4)
    expect(qr.version).toBeLessThanOrEqual(8)
    expect(qr.size).toBe(qr.version * 4 + 17)

    // Verify all 3 7x7 finder corners (outer ring dark, center 3x3 dark)
    for (const [r0, c0] of [
      [0, 0],
      [0, qr.size - 7],
      [qr.size - 7, 0],
    ]) {
      expect(qr.modules[r0][c0]).toBe(1)
      expect(qr.modules[r0 + 1][c0 + 1]).toBe(0)
      expect(qr.modules[r0 + 3][c0 + 3]).toBe(1)
    }

    // Mandatory dark module at (size - 8, 8)
    expect(qr.modules[qr.size - 8][8]).toBe(1)

    // Timing pattern alternating bits
    expect(qr.modules[6][8]).toBe(1)
    expect(qr.modules[6][9]).toBe(0)

    const path = qrMatrixToSvgPath(qr.modules, 4)
    expect(path.startsWith('M4,4h1v1h-1z')).toBe(true)
  })
})
