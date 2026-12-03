# White-Label Multi-Tenant Onboarding Guide

This directory implements runtime white-labeling without rebuilding the SPA:

## How Resolution Works (`tenantResolver.js`)
1. `?tenant=<slug>` query parameter (persisted in `sessionStorage` across routes).
2. `VITE_DEFAULT_TENANT` environment variable (if set to a non-default slug).
3. Custom domain map (`portal.clienta.com -> client-a`) or subdomain extraction (`clienta.yourdomain.com -> clienta`).
4. Fallback to `default` (NYRO Technologies).

## Onboarding a New Client
1. Add brand assets under `public/tenants/<slug>/` (`logo.svg`, `favicon.svg`).
2. Register the client entry in `src/tenants/tenantConfig.js` with `slug`, `name`, `title`, `faviconUrl`, `logoUrl`, `theme`, and `features`.
3. Optionally configure `VITE_TENANT_BOOTSTRAP_URL` for remote theme overrides.
4. Configure DNS CNAME for `<slug>.yourdomain.com` (or custom domain mapping in `tenantResolver.js`).
