import { useEffect, useState } from 'react'
import Icon from '../../components/common/Icon'
import Field, { inputClass } from '../../components/forms/Field'
import FormFooter from '../../components/forms/FormFooter'
import { authService } from '../../services/auth/authService'

const empty = { current: '', next: '', confirm: '' }

export default function SecurityTab() {
  const [pw, setPw] = useState(empty)
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(t)
  }, [notice])

  const set = (k) => (e) => {
    setPw((p) => ({ ...p, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!pw.current) er.current = 'Enter your current password'
    if (pw.next.length < 8) er.next = 'Use at least 8 characters'
    if (pw.confirm !== pw.next) er.confirm = 'Passwords do not match'
    setErrors(er)
    if (Object.keys(er).length) return
    try {
      await authService.changePassword({
        currentPassword: pw.current,
        newPassword: pw.next,
        confirmPassword: pw.confirm,
      })
      setPw(empty)
      setNotice('Password updated')
    } catch (err) {
      setErrors({ current: err?.message || 'Failed to update password' })
    }
  }

  const field = (key, label, autoComplete) => (
    <Field label={label} required error={errors[key]}>
      {(p) => (
        <div className="relative">
          <input
            {...p}
            type={show ? 'text' : 'password'}
            autoComplete={autoComplete}
            value={pw[key]}
            onChange={set(key)}
            className={`${inputClass(errors[key])} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide passwords' : 'Show passwords'}
            className="absolute top-1 right-1 flex size-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted hover:text-ink"
          >
            <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
          </button>
        </div>
      )}
    </Field>
  )

  const dirty = Boolean(pw.current || pw.next || pw.confirm)

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid max-w-xl grid-cols-1 gap-4 p-5 sm:p-6">
        <h3 className="m-0 border-b border-line pb-2 text-sm font-semibold">Change password</h3>
        {field('current', 'Current password', 'current-password')}
        {field('next', 'New password', 'new-password')}
        {field('confirm', 'Confirm new password', 'new-password')}
      </div>
      <FormFooter
        note="Use at least 8 characters."
        notice={notice}
        saveLabel="Update Password"
        canSave={dirty}
        canCancel={dirty}
        onCancel={() => {
          setPw(empty)
          setErrors({})
        }}
      />
    </form>
  )
}
