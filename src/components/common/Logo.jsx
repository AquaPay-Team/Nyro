import { useTenant } from '../../tenants/TenantProvider'

export default function Logo() {
  const { tenant } = useTenant()

  return (
    <div className="h-16 px-5 flex items-center gap-3 border-b border-borderSubtle">
      {/* Dynamic or Default Emblem */}
      {tenant.logo?.type === 'text' ? (
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-sm shadow-xs"
          style={{ background: tenant.theme?.colorPrimary || 'var(--brand-primary)' }}
        >
          {tenant.shortName ? tenant.shortName.slice(0, 2).toUpperCase() : 'CO'}
        </div>
      ) : (
        /* Geometric Folded 'N' Emblem from NYRO Technologies Logo */
        <svg className="w-8 h-8 shrink-0" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Left Vertical Navy Pillar */}
          <rect x="4" y="4" width="7.5" height="28" fill={tenant.theme?.colorBrandNavy || '#0F1E3D'} />
          {/* Right Vertical Navy Pillar */}
          <rect x="4" y="4" width="7.5" height="28" fill={tenant.theme?.colorBrandNavy || '#0F1E3D'} transform="translate(20.5, 0)" />
          {/* Top-Right Triangle Fold */}
          <polygon points="24.5,4 32,4 32,12.5" fill={tenant.theme?.colorSecondary || '#E6552B'} />
          {/* Diagonal Ribbon */}
          <polygon points="4,4 11.5,4 32,32 24.5,32" fill={tenant.theme?.colorPrimary || '#2E489E'} />
          {/* Subtle Fold Shadow on Left Top */}
          <polygon points="4,4 11.5,4 11.5,14.2" fill="#091328" fillOpacity="0.35" />
        </svg>
      )}
      <div className="flex flex-col leading-none min-w-0">
        <span className="text-[1.0625rem] font-bold tracking-[0.04em] text-inkPrimary truncate">
          {tenant.shortName || 'NYRO'}
        </span>
        <span className="text-[0.625rem] font-medium tracking-[0.24em] text-brand mt-1 uppercase truncate">
          {tenant.logo?.subtext || 'Technologies'}
        </span>
      </div>
    </div>
  )
}
