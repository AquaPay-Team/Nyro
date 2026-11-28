export default function Toast({ toast }) {
  if (!toast.show) return null

  return (
    <div className="fixed bottom-16 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#0F1E3D] text-white text-xs font-medium shadow-xl border border-[#2E489E]/50 animate-fade-in">
      <span className="w-2 h-2 rounded-full bg-[#E6552B]" />
      <span>{toast.message}</span>
    </div>
  )
}
