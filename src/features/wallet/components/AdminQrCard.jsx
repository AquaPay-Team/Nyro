import adminQrImage from '../../../assets/admin-upi-qr.jpg'
import { ADMIN_UPI_CONFIG } from '../rupayLoadStore'

/**
 * Displays Admin's official UPI QR screenshot for manual Rupay UPI load payments.
 */
export default function AdminQrCard({ compact = false }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#f4f6fa] dark:bg-slate-900 rounded-2xl overflow-hidden border border-borderDefault shadow-xs">
      <img
        src={adminQrImage}
        alt={`Admin UPI QR Code for ${ADMIN_UPI_CONFIG.payeeName} (${ADMIN_UPI_CONFIG.upiId})`}
        className={`w-full h-auto object-contain block ${
          compact ? 'max-h-[480px]' : 'max-h-[620px]'
        }`}
      />
    </div>
  )
}
