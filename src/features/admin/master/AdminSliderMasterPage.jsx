import { useEffect, useRef, useState } from 'react'
import { CloudUpload, Image as ImageIcon, Trash2 } from 'lucide-react'
import { useToast } from '../../../hooks/useToast'
import { adminPortalService } from '../../../services/admin/adminPortalService'
import { sanitizeErrorMessage } from '../../../utils/errorHandler'

/**
 * Admin Slider Master (/admin/master/slider-master).
 */
export default function AdminSliderMasterPage() {
  const { showToast } = useToast()
  const fileInputRef = useRef(null)
  const slidesRef = useRef([])
  const [isDragging, setIsDragging] = useState(false)
  const [slides, setSlides] = useState([])

  useEffect(() => {
    let active = true
    adminPortalService
      .getSliders()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setSlides(list)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    slidesRef.current = slides
  }, [slides])

  useEffect(() => {
    return () => {
      if (typeof URL.revokeObjectURL !== 'function') return
      slidesRef.current.forEach((s) => {
        if (s?.previewUrl) URL.revokeObjectURL(s.previewUrl)
      })
    }
  }, [])

  const handleFiles = async (fileList) => {
    const accepted = Array.from(fileList || []).filter((f) =>
      ['image/png', 'image/jpeg', 'image/webp'].includes(f.type) ||
      /\.(png|jpe?g|webp)$/i.test(f.name),
    )
    if (accepted.length === 0) {
      showToast('Please select valid PNG, JPG, or WEBP slider images.')
      return
    }
    try {
      const res = await adminPortalService.uploadSliders(accepted)
      const remoteSlides = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
      const created =
        remoteSlides.length > 0
          ? remoteSlides
          : accepted.map((file, idx) => ({
              id: `${Date.now()}-${idx}`,
              name: file.name,
              sizeKb: Math.max(1, Math.round(file.size / 1024)),
              previewUrl: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
              active: true,
            }))
      setSlides((prev) => [...prev, ...created])
      showToast(`Added ${created.length} slider image${created.length > 1 ? 's' : ''}.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to upload slider images.'))
    }
  }

  const handleRemove = async (slide) => {
    try {
      await adminPortalService.deleteSlider(slide.id)
      if (slide.previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(slide.previewUrl)
      }
      setSlides((prev) => prev.filter((item) => item.id !== slide.id))
      showToast(`Removed ${slide.name}.`)
    } catch (err) {
      showToast(sanitizeErrorMessage(err, `Failed to remove ${slide.name}.`))
    }
  }

  const handleToggleSlide = async (id) => {
    const target = slides.find((item) => item.id === id)
    if (!target) return
    const nextActive = !target.active
    try {
      await adminPortalService.toggleMasterRegistryItem('sliders', id, nextActive)
      setSlides((prev) =>
        prev.map((item) => (item.id === id ? { ...item, active: nextActive } : item)),
      )
    } catch (err) {
      showToast(sanitizeErrorMessage(err, 'Failed to update slider status.'))
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
          Home / Master / Slider Master
        </p>
        <h1 className="text-[22px] font-bold text-inkPrimary tracking-tight mt-0.5">
          Slider Master
        </h1>
        <p className="text-[13px] text-inkMuted mt-0.5">
          Manage RuPay UPI QR banners and promotional portal sliders.
        </p>
      </div>

      <div className="bg-surface border border-borderDefault rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-inkPrimary">Rupay UPI QR</h2>
          <span className="text-xs text-inkMuted tabular-nums">
            {slides.length} uploaded
          </span>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            handleFiles(e.dataTransfer?.files)
          }}
          className={`rounded-2xl border-2 border-dashed p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-brand bg-brand/5'
              : 'border-borderDefault bg-subtle/40 hover:border-brand/60 hover:bg-subtle/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files)
              e.target.value = ''
            }}
          />
          <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center mb-3">
            <CloudUpload className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-inkPrimary">
            Click to select slider images
          </p>
          <p className="text-xs text-inkMuted mt-1">
            PNG, JPG, WEBP supported · Multiple files allowed
          </p>
        </div>

        {slides.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {slides.map((slide) => (
              <div
                key={slide.id}
                className="rounded-xl border border-borderDefault bg-subtle/30 overflow-hidden flex flex-col"
              >
                <div className="h-36 bg-subtle flex items-center justify-center overflow-hidden">
                  {slide.previewUrl ? (
                    <img
                      src={slide.previewUrl}
                      alt={slide.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-inkMuted" />
                  )}
                </div>
                <div className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-inkPrimary truncate">{slide.name}</p>
                    <p className="text-[11px] text-inkMuted tabular-nums">{slide.sizeKb} KB</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={slide.active}
                      aria-label={`Toggle ${slide.name}`}
                      onClick={() => handleToggleSlide(slide.id)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                        slide.active ? 'bg-brand' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          slide.active ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(slide)}
                      aria-label={`Remove ${slide.name}`}
                      className="p-1.5 rounded-lg border border-borderDefault bg-surface hover:bg-subtle text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
