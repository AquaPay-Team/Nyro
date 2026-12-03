import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { userService } from '../../services/users/userService'
import { authService } from '../../services/auth/authService'
import ProfileModalHeader from './components/ProfileModalHeader'
import ProfilePassportSidebar from './components/ProfilePassportSidebar'
import ProfileEditForm from './components/ProfileEditForm'
import ProfilePasswordForm from './components/ProfilePasswordForm'

const mapUserToForm = (u = {}) => ({
  fullName: u?.name || 'Karan Gehlot',
  email: u?.email || 'KaranGehlot2002@gmail.com',
  phone: u?.phone || '9104202120',
  dob: u?.dob || '2002-05-15',
  address: u?.street || 'Station Road, Opp. Axis Bank',
  shopName: u?.shop || 'NYRO Pay Point #132',
  panNumber: u?.pan || 'ABCDE1234F',
  aadhaarNumber: u?.aadhaar || '987654321098',
  state: u?.state || 'Rajasthan',
  city: u?.city || 'Jodhpur',
  pincode: u?.pincode || '342001',
})

export default function ProfileModal({ isOpen, onClose, onSave, onShowToast }) {
  const { user: authUser, updateUser } = useAuth()
  const [activeTab, setActiveTab] = useState('edit') // 'edit' | 'password'
  const [profileImage, setProfileImage] = useState(authUser?.avatar || null)
  const [showAadhaar, setShowAadhaar] = useState(false)
  const fileInputRef = useRef(null)

  const [formData, setFormData] = useState(() => mapUserToForm(authUser))

  useEffect(() => {
    if (isOpen && authUser) {
      setFormData(mapUserToForm(authUser))
      setProfileImage(authUser.avatar || null)
    }
  }, [isOpen, authUser])

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)

  if (!isOpen) return null

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        onShowToast?.('File size exceeds 2MB limit')
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        setProfileImage(reader.result)
        onShowToast?.('Profile photo updated')
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemovePhoto = () => {
    setProfileImage(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
    onShowToast?.('Profile photo reset to default')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (activeTab === 'edit') {
      const updates = {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        dob: formData.dob,
        street: formData.address,
        shop: formData.shopName,
        pan: formData.panNumber,
        aadhaar: formData.aadhaarNumber,
        state: formData.state,
        city: formData.city,
        pincode: formData.pincode,
        avatar: profileImage,
      }
      try {
        await userService.updateProfile(updates)
      } catch {
        // Persist locally when offline/demo
      }
      updateUser(updates)
      onSave?.(formData)
      onShowToast?.('Merchant profile saved successfully')
      onClose()
    } else {
      if (!passwordData.currentPassword) {
        onShowToast?.('Please enter your current password')
        return
      }
      if (passwordData.newPassword.length < 8) {
        onShowToast?.('New password must be at least 8 characters')
        return
      }
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        onShowToast?.('New passwords do not match')
        return
      }
      try {
        await authService.changePassword({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        })
        onShowToast?.('Password updated successfully')
        onClose()
      } catch (err) {
        onShowToast?.(err?.message || 'Unable to update password')
      }
    }
  }

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text).then(() => {
      onShowToast?.(`Copied ${label}: ${text}`)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E3D]/60 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="bg-surface border border-borderDefault rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden my-auto transition-all">
        <ProfileModalHeader onClose={onClose} />

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-borderSubtle">
          <ProfilePassportSidebar
            formData={formData}
            profileImage={profileImage}
            showAadhaar={showAadhaar}
            onToggleAadhaar={() => setShowAadhaar((prev) => !prev)}
            onCopy={copyToClipboard}
          />

          <div className="lg:col-span-8 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-borderSubtle pb-4 mb-6">
                <div className="inline-flex p-1 bg-subtle rounded-xl border border-borderDefault gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('edit')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'edit'
                        ? 'bg-surface text-inkPrimary shadow-xs'
                        : 'text-inkSecondary hover:text-inkPrimary'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>General Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('password')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      activeTab === 'password'
                        ? 'bg-surface text-inkPrimary shadow-xs'
                        : 'text-inkSecondary hover:text-inkPrimary'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>Security &amp; Password</span>
                  </button>
                </div>

                <div className="hidden sm:block text-[11px] text-inkMuted">
                  Last updated: Today, 09:30 AM
                </div>
              </div>

              {activeTab === 'edit' ? (
                <ProfileEditForm
                  formData={formData}
                  setFormData={setFormData}
                  onChange={handleChange}
                  profileImage={profileImage}
                  fileInputRef={fileInputRef}
                  onImageUpload={handleImageUpload}
                  onRemovePhoto={handleRemovePhoto}
                  onSubmit={handleSubmit}
                />
              ) : (
                <ProfilePasswordForm
                  passwordData={passwordData}
                  setPasswordData={setPasswordData}
                  showPassword={showPassword}
                  setShowPassword={setShowPassword}
                  onSubmit={handleSubmit}
                />
              )}
            </div>

            <div className="pt-5 mt-6 border-t border-borderSubtle flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[11.5px] text-inkMuted text-center sm:text-left">
                Updates sync immediately across your NYRO merchant sessions.
              </p>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-inkSecondary hover:text-inkPrimary hover:bg-subtle border border-borderDefault transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  form={activeTab === 'edit' ? 'profileForm' : 'passwordForm'}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center gap-1.5 hover:opacity-95 btn-brand"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
