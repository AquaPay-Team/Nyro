import { cloneElement, useId } from 'react'

export const inputClass = (error) =>
  `h-11 w-full rounded-lg border bg-panel px-3 text-base md:text-sm text-ink placeholder:text-muted focus:border-accent read-only:bg-bg read-only:text-muted ${
    error ? 'border-neg' : 'border-line'
  }`

/* children: one input element, or a function (props) => element when the input is wrapped */
export default function Field({ label, required, error, hint, className = '', children }) {
  const id = useId()
  const describedBy = error ? `${id}-e` : hint ? `${id}-h` : undefined
  const props = {
    id,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  }
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] font-semibold text-muted">
        {label}
        {required && <span className="text-neg" aria-hidden="true"> *</span>}
      </label>
      {typeof children === 'function' ? children(props) : cloneElement(children, props)}
      {error && (
        <p id={`${id}-e`} role="alert" className="mt-1 text-xs text-neg">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${id}-h`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
