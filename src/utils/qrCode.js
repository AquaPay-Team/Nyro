/**
 * ISO/IEC 18004 QR Code Encoder (Byte Mode, Error Correction Level M, Versions 1-10)
 * Generates genuinely scannable QR code module matrices and crisp single-path SVG strings
 * without requiring external runtime dependencies.
 */

// [version, totalDataCodewords, ecPerBlock, group1Blocks, group1Data, group2Blocks, group2Data]
const LEVEL_M_SPECS = [
  null,
  [1, 16, 10, 1, 16, 0, 0],
  [2, 28, 16, 1, 28, 0, 0],
  [3, 44, 26, 1, 44, 0, 0],
  [4, 64, 18, 2, 32, 0, 0],
  [5, 86, 24, 2, 43, 0, 0],
  [6, 108, 16, 4, 27, 0, 0],
  [7, 124, 18, 4, 31, 0, 0],
  [8, 154, 22, 2, 38, 2, 39],
  [9, 182, 22, 3, 36, 2, 37],
  [10, 216, 26, 4, 43, 1, 44],
]

const ALIGNMENT_CENTERS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
]

// GF(256) lookup tables with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let val = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = val
    GF_LOG[val] = i
    val <<= 1
    if (val & 0x100) val ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
}

export function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1])
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1)
    const root = GF_EXP[i]
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], root)
    }
    poly = next
  }
  return poly
}

export function rsRemainder(dataBytes, ecLen) {
  const gen = rsGeneratorPoly(ecLen)
  const buffer = new Uint8Array(dataBytes.length + ecLen)
  buffer.set(dataBytes)
  for (let i = 0; i < dataBytes.length; i += 1) {
    const factor = buffer[i]
    if (factor === 0) continue
    for (let j = 0; j < gen.length; j += 1) {
      buffer[i + j] ^= gfMul(gen[j], factor)
    }
  }
  return buffer.slice(dataBytes.length)
}

function computeFormatBits(maskIndex) {
  // EC Level M = 0b00
  const data = maskIndex & 0x7
  let rem = data << 10
  const poly = 0x537
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= poly << (bit - 10)
    }
  }
  return (((data << 10) | rem) ^ 0x5412) & 0x7fff
}

function computeVersionBits(version) {
  let rem = version << 12
  const poly = 0x1f25
  for (let bit = 17; bit >= 12; bit -= 1) {
    if ((rem >> bit) & 1) {
      rem ^= poly << (bit - 12)
    }
  }
  return ((version << 12) | rem) & 0x3ffff
}

function pickVersion(byteLength) {
  for (let version = 1; version <= 10; version += 1) {
    const countBits = version >= 10 ? 16 : 8
    const capacityBits = LEVEL_M_SPECS[version][1] * 8
    const requiredBits = 4 + countBits + byteLength * 8
    if (requiredBits <= capacityBits) {
      return version
    }
  }
  throw new Error('Payload exceeds supported QR capacity (Version 10 Level M)')
}

function buildCodewords(utf8Bytes, version) {
  const [, totalDataCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] =
    LEVEL_M_SPECS[version]
  const countBits = version >= 10 ? 16 : 8

  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1)
    }
  }

  // Byte mode: 0100
  pushBits(0b0100, 4)
  pushBits(utf8Bytes.length, countBits)
  for (const byte of utf8Bytes) {
    pushBits(byte, 8)
  }

  const maxBits = totalDataCodewords * 8
  const terminatorLen = Math.min(4, maxBits - bits.length)
  pushBits(0, terminatorLen)

  while (bits.length % 8 !== 0) {
    bits.push(0)
  }

  const dataBytes = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let b = 0; b < 8; b += 1) {
      byte = (byte << 1) | bits[i + b]
    }
    dataBytes.push(byte)
  }

  let padToggle = true
  while (dataBytes.length < totalDataCodewords) {
    dataBytes.push(padToggle ? 0xec : 0x11)
    padToggle = !padToggle
  }

  const blocks = []
  let offset = 0
  for (let i = 0; i < g1Blocks; i += 1) {
    const data = Uint8Array.from(dataBytes.slice(offset, offset + g1Data))
    blocks.push({ data, ec: rsRemainder(data, ecPerBlock) })
    offset += g1Data
  }
  for (let i = 0; i < g2Blocks; i += 1) {
    const data = Uint8Array.from(dataBytes.slice(offset, offset + g2Data))
    blocks.push({ data, ec: rsRemainder(data, ecPerBlock) })
    offset += g2Data
  }

  const maxDataLen = Math.max(g1Data, g2Data)
  const interleaved = []
  for (let col = 0; col < maxDataLen; col += 1) {
    for (const block of blocks) {
      if (col < block.data.length) interleaved.push(block.data[col])
    }
  }
  for (let col = 0; col < ecPerBlock; col += 1) {
    for (const block of blocks) {
      interleaved.push(block.ec[col])
    }
  }
  return interleaved
}

function createFunctionGrid(version) {
  const size = version * 4 + 17
  const modules = Array.from({ length: size }, () => new Uint8Array(size))
  const isFunction = Array.from({ length: size }, () => new Uint8Array(size))

  const setFn = (row, col, val) => {
    if (row < 0 || row >= size || col < 0 || col >= size) return
    modules[row][col] = val ? 1 : 0
    isFunction[row][col] = 1
  }

  const drawFinder = (topRow, leftCol) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = topRow + r
        const cc = leftCol + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const dark =
          inBox &&
          (r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4))
        setFn(rr, cc, dark ? 1 : 0)
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  const centers = ALIGNMENT_CENTERS[version]
  for (const rCenter of centers) {
    for (const cCenter of centers) {
      const overlapsTopLeft = rCenter <= 8 && cCenter <= 8
      const overlapsTopRight = rCenter <= 8 && cCenter >= size - 9
      const overlapsBottomLeft = rCenter >= size - 9 && cCenter <= 8
      if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) continue

      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFn(rCenter + dr, cCenter + dc, dist !== 1 ? 1 : 0)
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    const bit = i % 2 === 0 ? 1 : 0
    if (!isFunction[6][i]) setFn(6, i, bit)
    if (!isFunction[i][6]) setFn(i, 6, bit)
  }

  // Reserve format info cells & place mandatory dark module
  for (let i = 0; i <= 8; i += 1) {
    if (!isFunction[8][i]) setFn(8, i, 0)
    if (!isFunction[i][8]) setFn(i, 8, 0)
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunction[8][size - 1 - i]) setFn(8, size - 1 - i, 0)
  }
  for (let i = 0; i < 7; i += 1) {
    if (!isFunction[size - 1 - i][8]) setFn(size - 1 - i, 8, 0)
  }
  setFn(size - 8, 8, 1)

  if (version >= 7) {
    const verBits = computeVersionBits(version)
    for (let i = 0; i < 18; i += 1) {
      const bit = (verBits >> i) & 1
      const a = Math.floor(i / 3)
      const b = i % 3
      setFn(size - 11 + b, a, bit)
      setFn(a, size - 11 + b, bit)
    }
  }

  return { size, modules, isFunction }
}

function placeDataBits(grid, codewords) {
  const { size, modules, isFunction } = grid
  let bitIndex = 0
  const totalDataBits = codewords.length * 8

  let goingUp = true
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5
    for (let step = 0; step < size; step += 1) {
      const row = goingUp ? size - 1 - step : step
      for (let cOffset = 0; cOffset < 2; cOffset += 1) {
        const col = rightCol - cOffset
        if (isFunction[row][col]) continue
        let bit = 0
        if (bitIndex < totalDataBits) {
          const byte = codewords[bitIndex >> 3]
          bit = (byte >> (7 - (bitIndex & 7))) & 1
          bitIndex += 1
        }
        modules[row][col] = bit
      }
    }
    goingUp = !goingUp
  }
}

function shouldMask(maskIndex, row, col) {
  switch (maskIndex) {
    case 0:
      return (row + col) % 2 === 0
    case 1:
      return row % 2 === 0
    case 2:
      return col % 3 === 0
    case 3:
      return (row + col) % 3 === 0
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0
    case 7:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0
    default:
      return false
  }
}

function writeFormatBits(modules, size, maskIndex) {
  const fmt = computeFormatBits(maskIndex)
  const bit = (idx) => (fmt >> idx) & 1

  const coords1 = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ]
  for (let i = 0; i < 15; i += 1) {
    const [r, c] = coords1[i]
    modules[r][c] = bit(14 - i)
  }

  for (let i = 0; i < 7; i += 1) {
    modules[size - 1 - i][8] = bit(14 - i)
  }
  for (let i = 0; i < 8; i += 1) {
    modules[8][size - 8 + i] = bit(7 - i)
  }
}

function penaltyScore(modules, size) {
  let score = 0

  // N1: 5+ consecutive same-color modules
  for (let r = 0; r < size; r += 1) {
    let runColor = modules[r][0]
    let runLen = 1
    for (let c = 1; c < size; c += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runColor = modules[r][c]
        runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }
  for (let c = 0; c < size; c += 1) {
    let runColor = modules[0][c]
    let runLen = 1
    for (let r = 1; r < size; r += 1) {
      if (modules[r][c] === runColor) {
        runLen += 1
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5)
        runColor = modules[r][c]
        runLen = 1
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5)
  }

  // N2: 2x2 same-color blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const val = modules[r][c]
      if (
        modules[r][c + 1] === val &&
        modules[r + 1][c] === val &&
        modules[r + 1][c + 1] === val
      ) {
        score += 3
      }
    }
  }

  // N3: finder-like 1:1:3:1:1 patterns
  const matchPattern = (line) => {
    let count = 0
    for (let i = 0; i <= line.length - 11; i += 1) {
      const p1 =
        line[i] === 1 &&
        line[i + 1] === 0 &&
        line[i + 2] === 1 &&
        line[i + 3] === 1 &&
        line[i + 4] === 1 &&
        line[i + 5] === 0 &&
        line[i + 6] === 1 &&
        line[i + 7] === 0 &&
        line[i + 8] === 0 &&
        line[i + 9] === 0 &&
        line[i + 10] === 0
      const p2 =
        line[i] === 0 &&
        line[i + 1] === 0 &&
        line[i + 2] === 0 &&
        line[i + 3] === 0 &&
        line[i + 4] === 1 &&
        line[i + 5] === 0 &&
        line[i + 6] === 1 &&
        line[i + 7] === 1 &&
        line[i + 8] === 1 &&
        line[i + 9] === 0 &&
        line[i + 10] === 1
      if (p1 || p2) count += 1
    }
    return count * 40
  }

  for (let r = 0; r < size; r += 1) {
    score += matchPattern(modules[r])
  }
  const colLine = new Uint8Array(size)
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r < size; r += 1) colLine[r] = modules[r][c]
    score += matchPattern(colLine)
  }

  // N4: dark ratio deviation from 50%
  let darkCount = 0
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r][c]) darkCount += 1
    }
  }
  const percent = (darkCount * 100) / (size * size)
  score += Math.floor(Math.abs(percent - 50) / 5) * 10

  return score
}

/**
 * Generates an ISO/IEC 18004 QR Code module matrix for any UTF-8 string.
 */
export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''))
  const version = pickVersion(bytes.length)
  const codewords = buildCodewords(bytes, version)
  const grid = createFunctionGrid(version)
  placeDataBits(grid, codewords)

  const { size, modules, isFunction } = grid
  let bestMask = 0
  let bestScore = Infinity
  let bestModules = null

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = modules.map((row) => new Uint8Array(row))
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!isFunction[r][c] && shouldMask(mask, r, c)) {
          candidate[r][c] ^= 1
        }
      }
    }
    writeFormatBits(candidate, size, mask)
    const score = penaltyScore(candidate, size)
    if (score < bestScore) {
      bestScore = score
      bestMask = mask
      bestModules = candidate
    }
  }

  return {
    version,
    mask: bestMask,
    size,
    modules: bestModules,
  }
}

/**
 * Converts a QR module matrix into a single SVG path string with quiet zone offset.
 */
export function qrMatrixToSvgPath(modules, quietZone = 4) {
  const size = modules.length
  const parts = []
  for (let r = 0; r < size; r += 1) {
    const row = modules[r]
    for (let c = 0; c < size; c += 1) {
      if (row[c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`)
      }
    }
  }
  return parts.join('')
}

/**
 * Builds a standard NPCI BHIM UPI payment deep-link URI for QR scanning.
 */
export function buildUpiPaymentUri({ pa, pn, amount, cu = 'INR' }) {
  const parts = [
    `pa=${encodeURIComponent(String(pa || '').trim()).replace(/%40/gi, '@')}`,
    `pn=${encodeURIComponent(String(pn || '').trim())}`,
    `cu=${encodeURIComponent(cu)}`,
  ]
  const numericAmount = Number.parseFloat(amount)
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    parts.push(`am=${numericAmount.toFixed(2)}`)
  }
  return `upi://pay?${parts.join('&')}`
}
