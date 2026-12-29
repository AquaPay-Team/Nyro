import { Loader2 } from 'lucide-react'

const VARIANT_CLASSES = {
  primary: 'btn-brand text-white shadow-2xs',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost:
    'bg-transparent text-inkSecondary hover:bg-subtle hover:text-inkPrimary disabled:opacity-50 disabled:cursor-not-allowed',
}

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-[12px] rounded-lg gap-1.5',
  md: 'h-10 px-4 text-[13px] rounded-lg gap-2',
  lg: 'h-11 px-5 text-[13.5px] rounded-lg gap-2',
}

/**
 * Shared NYRO button component for consistent styling, focus rings,
 * loading states, and transitions across the application.
 */
export default function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
}
