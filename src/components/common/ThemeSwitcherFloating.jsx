export default function ThemeSwitcherFloating({ isDark, onToggleTheme, currentView, onViewChange }) {
  return (
    <div className="fixed bottom-4 right-5 z-40 flex items-center gap-2">
      {/* Quick View Switcher: Dashboard <-> Login Page */}
      <button
        type="button"
        onClick={() => onViewChange?.(currentView === 'login' ? 'dashboard' : 'login')}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-borderDefault shadow-md hover:shadow-lg text-[12px] font-semibold text-inkPrimary transition-all cursor-pointer hover:border-brand/50 active:scale-95"
        title="Toggle between Dashboard and Login Page"
      >
        <span>{currentView === 'login' ? '📊 Open Dashboard' : '🔐 Preview Login'}</span>
      </button>

      {/* Mini Theme Switcher Button */}
      <button
        type="button"
        onClick={onToggleTheme}
        className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface border border-borderDefault shadow-md hover:shadow-lg text-[12px] font-semibold text-inkPrimary transition-all cursor-pointer active:scale-95"
      >
        <span className="flex items-center -space-x-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0F1E3D] ring-1 ring-white" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#2E489E] ring-1 ring-white" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#E6552B] ring-1 ring-white" />
        </span>
        <span className="hidden sm:inline">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
      </button>
    </div>
  )
}
