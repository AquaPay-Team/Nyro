import { useRef, useState } from 'react'
import Icon from '../../components/common/Icon'
import Avatar from '../../components/common/Avatar'
import Field, { inputClass } from '../../components/forms/Field'
import { useAuth } from '../../hooks/useAuth'

const Heading = ({ children }) => (
  <h3 className="col-span-full m-0 border-b border-line pb-2 text-sm font-semibold">{children}</h3>
)

export default function GeneralTab({ form, errors, setField, inspectedUser = null, readOnly = false }) {
  const { user: authUser } = useAuth()
  const user = inspectedUser || authUser || {}
  const fileRef = useRef(null)
  const [avatarError, setAvatarError] = useState('')
  const [showAadhaar, setShowAadhaar] = useState(false)

  const onFile = (e) => {
    if (readOnly) return
    const file = e.target.files?.[0]
    if (!file) return
    if (!/^image\/(png|jpe?g|svg\+xml)$/.test(file.type)) return setAvatarError('Use a PNG, JPG or SVG file.')
    if (file.size > 2 * 1024 * 1024) return setAvatarError('The file is larger than 2MB.')
    setAvatarError('')
    setField('avatar', URL.createObjectURL(file))
    e.target.value = ''
  }

  const text = (key, extra = {}) => ({
    value: form[key],
    disabled: readOnly,
    onChange: (e) => setField(key, e.target.value),
    className: inputClass(errors[key]),
    ...extra,
  })

  const aadhaar = user?.aadhaar
    ? showAadhaar
      ? user.aadhaar.replace(/(\d{4})(?=\d)/g, '$1 ')
      : `•••• •••• ${user.aadhaar.slice(-4)}`
    : '•••• •••• ••••'

  return (
    <div className="flex flex-col gap-8 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={form.name || user.name} src={form.avatar} size={72} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Profile photo</div>
          <p className="m-0 mt-0.5 text-xs text-muted">Recommended 400×400px. PNG, JPG or SVG under 2MB.</p>
          {avatarError && (
            <p role="alert" className="m-0 mt-1 text-xs text-neg">
              {avatarError}
            </p>
          )}
        </div>
        {!readOnly && (
          <div className="flex gap-2">
            {form.avatar && (
              <button
                type="button"
                onClick={() => setField('avatar', null)}
                className="h-11 cursor-pointer rounded-lg border border-line bg-panel px-4 text-sm font-semibold text-ink hover:bg-bg"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel px-4 text-sm font-semibold text-ink hover:bg-bg"
            >
              <Icon name="upload" size={16} />
              Upload photo
            </button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml" className="sr-only" tabIndex={-1} onChange={onFile} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
        <Heading>Personal details</Heading>
        <Field label="Full name" required error={errors.name}>
          <input type="text" autoComplete="name" {...text('name')} />
        </Field>
        <Field label="Email address" required error={errors.email}>
          <input type="email" autoComplete="email" {...text('email')} />
        </Field>
        <Field label="Phone number" required error={errors.phone}>
          {(p) => (
            <div className="flex">
              <span className="flex h-11 items-center rounded-l-lg border border-r-0 border-line bg-bg px-3 text-sm text-muted">+91</span>
              <input
                {...p}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                disabled={readOnly}
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                className={`${inputClass(errors.phone)} rounded-l-none`}
              />
            </div>
          )}
        </Field>
        <Field label="Date of birth">
          <input type="date" {...text('dob')} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-6">
        <Heading>Business details</Heading>
        <Field label="Shop name / business title" className="md:col-span-3">
          <input type="text" {...text('shop')} />
        </Field>
        <Field label="Registered street address" className="md:col-span-3">
          <input type="text" autoComplete="street-address" {...text('street')} />
        </Field>
        <Field label="City" className="md:col-span-2">
          <input type="text" autoComplete="address-level2" {...text('city')} />
        </Field>
        <Field label="State" className="md:col-span-2">
          <input type="text" autoComplete="address-level1" {...text('state')} />
        </Field>
        <Field label="Pincode" error={errors.pincode} className="md:col-span-2">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            {...text('pincode', {
              onChange: (e) => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6)),
            })}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
        <Heading>Identity (KYC verified)</Heading>
        <Field label="PAN identification number" hint="Verified by KYC, so it can't be edited here.">
          {(p) => (
            <div className="relative">
              <input {...p} readOnly value={user?.pan || 'ABCDE1234F'} className={`${inputClass()} pr-10 font-mono`} />
              <Icon name="lock" size={16} className="absolute top-3.5 right-3 text-muted" />
            </div>
          )}
        </Field>
        <Field label="Aadhaar number" hint="Linked and verified, so it can't be edited here.">
          {(p) => (
            <div className="relative">
              <input {...p} readOnly value={aadhaar} className={`${inputClass()} pr-12 font-mono`} />
              <button
                type="button"
                onClick={() => setShowAadhaar((v) => !v)}
                aria-label={showAadhaar ? 'Hide Aadhaar number' : 'Show Aadhaar number'}
                className="absolute top-1 right-1 flex size-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted hover:text-ink"
              >
                <Icon name={showAadhaar ? 'eyeOff' : 'eye'} size={16} />
              </button>
            </div>
          )}
        </Field>
      </div>
    </div>
  )
}
