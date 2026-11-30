import Sidebar from './Sidebar'
import Header from './Header'
import Footer from './Footer'

/**
 * AppLayout: Shell layout containing the Sidebar, Header, and Footer.
 * UI design, spacing, colors, and layout are preserved 100%.
 */
export default function AppLayout({
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  currentView,
  currentReport,
  onSelectReport,
  currentStatement,
  onSelectStatement,
  onViewChange,
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  onOpenProfile,
  onFilterChange,
  onOpenModal,
  onOpenRupayModal,
  onShowToast,
  onLogout,
  children,
}) {
  return (
    <div className="min-h-screen flex bg-canvas text-inkPrimary font-sans antialiased selection:bg-brandTint selection:text-brand">
      {/* Sidebar navigation */}
      <Sidebar
        sidebarOpen={sidebarOpen}
        onCloseSidebar={onCloseSidebar}
        currentView={currentView}
        currentReport={currentReport}
        onSelectReport={onSelectReport}
        currentStatement={currentStatement}
        onSelectStatement={onSelectStatement}
        onViewChange={onViewChange}
        onOpenModal={onOpenModal}
        onOpenRupayModal={onOpenRupayModal}
        onFilterChange={onFilterChange}
        onShowToast={onShowToast}
        onLogout={onLogout}
      />

      {/* Main content column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onToggleSidebar={onToggleSidebar}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onOpenProfile={onOpenProfile}
          onFilterChange={onFilterChange}
          onShowToast={onShowToast}
          onLogout={onLogout}
        />

        {/* Main Canvas Area */}
        <main className="flex-1 px-4 sm:px-6 lg:px-7 py-6 space-y-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  )
}
