import { useMemo } from 'react'
import {
  buildUpiPaymentUri,
  generateQrMatrix,
  qrMatrixToSvgPath,
} from '../../../utils/qrCode'

const QUIET_ZONE = 4

export default function UpiQrCode({
  pa = '9725509355@timecosmos',
  pn = 'VD CHAMPION PRIVATE LIMITED',
  amount,
  className = 'w-44 h-44 sm:w-48 sm:h-48',
}) {
  const { viewBoxSize, pathData, uri } = useMemo(() => {
    const upiUri = buildUpiPaymentUri({ pa, pn, amount })
    const qr = generateQrMatrix(upiUri)
    return {
      viewBoxSize: qr.size + QUIET_ZONE * 2,
      pathData: qrMatrixToSvgPath(qr.modules, QUIET_ZONE),
      uri: upiUri,
    }
  }, [pa, pn, amount])

  return (
    <svg
      className={className}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`UPI Payment QR Code for ${pa}`}
      data-upi-uri={uri}
    >
      <rect x="0" y="0" width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
      <path d={pathData} fill="#0F1E3D" />
    </svg>
  )
}
