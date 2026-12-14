import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, RefreshCw, Search, Settings, X } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import { adminPortalService } from '../../../services/admin/adminPortalService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

/**
 * Admin Scheme Manager (/admin/master/scheme-manager).
 */
export default function AdminSchemeManagerPage() {
  const { showToast } = useToast()
  const [schemes, setSchemes] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(25)
  const [page, setPage] = useState(1)

  const loadSchemes = async () => {
    setLoading(true)
    try {
      const res = await adminPortalService.getSchemes()
      setSchemes(Array.isArray(res?.schemes) ? res.schemes : [])
      setProducts(Array.isArray(res?.products) ? res.products : [])
    } catch {
      setSchemes([])
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSchemes()
  }, [])

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [schemeNameInput, setSchemeNameInput] = useState('')

  const [activeScheme, setActiveScheme] = useState(null)
  const [productSearch, setProductSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState('')
  const [slabValues, setSlabValues] = useState({
    type: 'percent',
    retailer: '0.50',
    distributor: '0.20',
    masterDistributor: '0.10',
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return schemes
    return schemes.filter(
      (s) => s.name.toLowerCase().includes(q) || String(s.id).includes(q),
    )
  }, [schemes, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * rowsPerPage
  const visibleRows = filtered.slice(startIndex, startIndex + rowsPerPage)

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => String(p).toLowerCase().includes(q))
  }, [products, productSearch])

  const handleToggleScheme = async (scheme) => {
    const next = !scheme.active
    try {
      await adminPortalService.toggleMasterRegistryItem('schemes', scheme.id, next)
      setSchemes((prev) =>
        prev.map((item) => (item.id === scheme.id ? { ...item, active: next } : item)),
      )
      showToast(`${scheme.name} (${scheme.id}) ${next ? 'enabled' : 'disabled'}.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, `Failed to update ${scheme.name}.`))
    }
  }

  const handleAddScheme = async (e) => {
    e.preventDefault()
    const cleanName = schemeNameInput.trim()
    if (!cleanName) {
      showToast('Enter a scheme name.')
      return
    }
    try {
      const res = await adminPortalService.createScheme({ name: cleanName })
      const created = res?.scheme || res || { id: Date.now(), name: cleanName, active: true }
      setSchemes((prev) => [...prev, { id: created.id ?? Date.now(), name: created.name || cleanName, active: created.active ?? true }])
      setSchemeNameInput('')
      setIsAddOpen(false)
      showToast(`Added scheme ${created.name || cleanName}.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to create scheme.'))
    }
  }

  const handleSaveSlab = async (e) => {
    e.preventDefault()
    if (!activeScheme || !selectedProduct) return
    try {
      await adminPortalService.updateSchemeCommissions(activeScheme.id, [
        { product: selectedProduct, ...slabValues },
      ])
      showToast(`Saved ${selectedProduct} slab for ${activeScheme.name} (${activeScheme.id}).`)
      setSelectedProduct('')
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to save commission slab.'))
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
          Home / Master / Scheme Manager
        </p>
        <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
          Scheme Manager
        </h1>
        <p className="text-[13px] text-inkMuted mt-0.5">
          Manage partner pricing schemes and configure per-product commission slabs.
        </p>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-borderSubtle flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-inkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSchemes}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-xs font-semibold text-inkPrimary cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold btn-brand cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Scheme</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-subtle/70 border-b border-borderSubtle text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                <th className="py-3 px-6 w-32">Status</th>
                <th className="py-3 px-4">Scheme Details</th>
                <th className="py-3 px-6 text-right w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle text-[13px]">
              {visibleRows.map((scheme) => (
                <tr key={scheme.id} className="hover:bg-subtle/40 transition-colors">
                  <td className="py-3.5 px-6">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={scheme.active}
                      aria-label={`Toggle ${scheme.name}`}
                      onClick={() => handleToggleScheme(scheme)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        scheme.active ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          scheme.active ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-inkPrimary tabular-nums">
                    {scheme.name} ({scheme.id})
                  </td>

                  <td className="py-3.5 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveScheme(scheme)
                        setProductSearch('')
                        setSelectedProduct('')
                      }}
                      aria-label={`Configure products for ${scheme.name}`}
                      title="Configure Scheme Products"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-inkPrimary cursor-pointer"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {loading && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-xs text-inkMuted">
                    Loading schemes...
                  </td>
                </tr>
              )}

              {!loading && visibleRows.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-xs text-inkMuted">
                    {schemes.length === 0 ? 'No schemes configured on backend yet.' : 'No schemes match your search.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3.5 border-t border-borderSubtle flex flex-wrap items-center justify-end gap-4 text-xs text-inkSecondary">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value))
                setPage(1)
              }}
              className="h-8 px-2 rounded-md border border-borderDefault bg-surface text-xs text-inkPrimary"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <span className="tabular-nums font-medium">
            {filtered.length === 0 ? 0 : startIndex + 1}-
            {Math.min(startIndex + rowsPerPage, filtered.length)} of {filtered.length}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-borderDefault bg-surface hover:bg-subtle disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Scheme Slide-Over Drawer */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F1E3D]/60 backdrop-blur-[2px]"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-scheme-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border-l border-borderDefault max-w-sm w-full h-full p-6 shadow-2xl space-y-5 overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderSubtle">
              <h2 id="add-scheme-drawer-title" className="text-[16px] font-bold text-inkPrimary">
                Add Scheme
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-inkMuted hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddScheme} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-inkSecondary mb-1.5">
                  Scheme Name
                </label>
                <input
                  type="text"
                  value={schemeNameInput}
                  onChange={(e) => setSchemeNameInput(e.target.value)}
                  placeholder="Scheme Name"
                  className="w-full h-10 px-3.5 rounded-xl border border-borderDefault bg-surface text-sm text-inkPrimary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl text-xs font-semibold btn-brand cursor-pointer"
              >
                Add Scheme
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Scheme Products Configuration Slide-Over Drawer */}
      {activeScheme && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F1E3D]/60 backdrop-blur-[2px]"
          onClick={() => setActiveScheme(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scheme-products-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border-l border-borderDefault max-w-3xl w-full h-full p-6 shadow-2xl space-y-5 overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-borderSubtle">
              <div>
                <h2
                  id="scheme-products-drawer-title"
                  className="text-[16px] font-bold text-inkPrimary"
                >
                  Products
                </h2>
                <p className="text-xs text-inkMuted mt-0.5 tabular-nums">
                  {activeScheme.name} ({activeScheme.id})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search Products"
                  className="h-9 px-3 rounded-lg border border-borderDefault bg-surface text-xs text-inkPrimary min-w-[180px]"
                />
                <button
                  type="button"
                  onClick={() => setActiveScheme(null)}
                  aria-label="Close products drawer"
                  className="p-1.5 rounded-lg text-inkMuted hover:bg-subtle cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredProducts.map((product) => {
                const isSelected = selectedProduct === product
                return (
                  <button
                    key={product}
                    type="button"
                    onClick={() => setSelectedProduct(isSelected ? '' : product)}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-center text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'btn-brand border-brand'
                        : 'border-brand/35 bg-surface hover:bg-brand/5 text-brand'
                    }`}
                  >
                    {product}
                  </button>
                )
              })}
            </div>

            {selectedProduct && (
              <form
                onSubmit={handleSaveSlab}
                className="rounded-2xl border border-borderDefault bg-subtle/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-inkPrimary">
                    Commission / Charge Slab — {selectedProduct}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct('')}
                    className="text-xs text-inkMuted hover:text-inkPrimary cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-inkMuted mb-1">Type</label>
                    <select
                      value={slabValues.type}
                      onChange={(e) => setSlabValues((s) => ({ ...s, type: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-lg border border-borderDefault bg-surface text-inkPrimary"
                    >
                      <option value="percent">Percent (%)</option>
                      <option value="flat">Flat (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-inkMuted mb-1">Retailer</label>
                    <input
                      type="text"
                      value={slabValues.retailer}
                      onChange={(e) => setSlabValues((s) => ({ ...s, retailer: e.target.value }))}
                      className="w-full h-9 px-2.5 rounded-lg border border-borderDefault bg-surface text-inkPrimary tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-inkMuted mb-1">Distributor</label>
                    <input
                      type="text"
                      value={slabValues.distributor}
                      onChange={(e) =>
                        setSlabValues((s) => ({ ...s, distributor: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-borderDefault bg-surface text-inkPrimary tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-inkMuted mb-1">MD</label>
                    <input
                      type="text"
                      value={slabValues.masterDistributor}
                      onChange={(e) =>
                        setSlabValues((s) => ({ ...s, masterDistributor: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-borderDefault bg-surface text-inkPrimary tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-semibold btn-brand cursor-pointer"
                  >
                    Save Slab
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
