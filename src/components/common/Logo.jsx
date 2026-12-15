import { useTenant } from '../../tenants/TenantProvider'

export default function Logo({ collapsed = false }) {
  const { tenant } = useTenant()

  return (
    <div
      className={`h-16 flex items-center gap-3 border-b border-borderSubtle transition-all duration-200 ${
        collapsed ? 'px-5 lg:px-0 lg:justify-center' : 'px-5'
      }`}
    >
      {/* If tenant configured image logo */}
      {tenant.logo?.type === 'image' && tenant.logo?.url ? (
        <img
          src={tenant.logo.url}
          alt={tenant.name || 'NYRO Technologies'}
          className="h-8 w-auto object-contain shrink-0"
        />
      ) : tenant.logo?.type === 'text' ? (
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-sm shadow-xs"
          style={{ background: tenant.theme?.colorPrimary || '#2E489E' }}
        >
          {tenant.shortName ? tenant.shortName.slice(0, 2).toUpperCase() : 'CO'}
        </div>
      ) : (
        /* Exact Geometric Folded 'N' Emblem Matching Official NYRO Logo */
        <svg className="w-8 h-8 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Left Vertical Pillar - Midnight Navy */}
          <rect x="4" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
          
          {/* Right Vertical Pillar - Midnight Navy */}
          <rect x="24.5" y="4" width="7.5" height="28" fill="#0F1E3D" className="dark:fill-[#94A9D8]" />
          
          {/* Top-Right Triangle Fold - Signature Vibrant Vermilion Orange */}
          <polygon points="24.5,4 32,4 32,12.5" fill="#E6552B" />
          
          {/* Diagonal Ribbon - Signature Royal Cobalt Blue */}
          <polygon points="4,4 11.5,4 32,32 24.5,32" fill="#2E489E" className="dark:fill-[#4E76E6]" />
          
          {/* Subtle Geometric Layer Shadow on Left Top */}
          <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.45" />
        </svg>
      )}

      {/* Brand Typography Lockup */}
      <div className={`flex flex-col leading-none min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
        <span className="text-[1.125rem] font-black tracking-[0.05em] text-[#0F1E3D] dark:text-white truncate">
          {tenant.shortName || 'NYRO'}
        </span>
        <span className="text-[0.625rem] font-bold tracking-[0.24em] text-[#2E489E] dark:text-[#6A8BFA] mt-1 uppercase truncate">
          {tenant.logo?.subtext || 'TECHNOLOGIES'}
        </span>
      </div>
    </div>
  )
}
