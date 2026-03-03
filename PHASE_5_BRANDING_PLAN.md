# Phase 5: Branding & Customization - Implementation Plan

**Status**: Ready to Start
**Prerequisites**: Phase 4 (75% complete - sufficient to proceed)
**Estimated Duration**: 5-7 days
**Risk Level**: LOW

---

## Overview

Transform the application from a single-branded system to a fully white-labeled SaaS platform where each organization can customize their branding, colors, logos, and visual identity.

---

## Goals

1. Remove all hardcoded "IFERP" branding
2. Enable dynamic logo and color customization per organization
3. Implement tenant-branded emails
4. Create admin UI for branding management
5. Apply branding across all pages and components

---

## Current State Analysis

### Hardcoded Branding Found (52 instances)
\`\`\`
app/(auth)/login/page.tsx: 2 instances
app/(auth)/signup/page.tsx: 2 instances
app/(auth)/verify-email/page.tsx: 2 instances
app/(dashboard)/layout.tsx: 1 instance
app/layout.tsx: 2 instances (title, description)
app/page.tsx: 1 instance
components/ui/logo.tsx: 1 instance
components/auth/login-form.tsx: 3 instances
lib/auth.ts: 3 instances
lib/payment.ts: 1 instance
... (and 30+ more files)
\`\`\`

### Branding Elements to Customize
1. **Logo** - Display organization logo everywhere
2. **Colors** - Primary, secondary, accent colors
3. **Text** - Organization name, tagline
4. **Emails** - Branded email templates
5. **Favicon** - Browser tab icon
6. **Page Titles** - Dynamic document titles

---

## Implementation Tasks

### Task 1: Create Branding Admin UI (Day 1-2)

**1.1 Create Branding Settings Page**
- Route: `/admin/settings/branding`
- Components:
  - Logo upload (Vercel Blob integration)
  - Color pickers (primary, secondary, accent)
  - Brand name input
  - Preview panel showing live changes
  - Save button with optimistic updates

**1.2 Logo Upload System**
\`\`\`typescript
// lib/branding.ts
export async function uploadLogo(file: File, organizationId: string) {
  // Upload to Vercel Blob
  // Update organization.logoUrl
  // Generate thumbnail
  // Return URL
}
\`\`\`

**1.3 Color Management**
- Color picker component
- Real-time preview
- Validation (contrast ratios, accessibility)
- Preset color schemes (professional, modern, bold)

---

### Task 2: Frontend Theme System (Day 2-3)

**2.1 Create Tenant Theme Provider**
\`\`\`typescript
// components/providers/tenant-theme-provider.tsx
'use client'

export function TenantThemeProvider({ 
  tenant,
  children 
}: { 
  tenant: TenantConfig
  children: React.ReactNode 
}) {
  useEffect(() => {
    // Inject CSS variables
    document.documentElement.style.setProperty(
      '--primary', 
      tenant.primaryColor || '#3B82F6'
    )
    // Update favicon
    // Update page title
  }, [tenant])
  
  return <>{children}</>
}
\`\`\`

**2.2 Update Root Layout**
\`\`\`typescript
// app/layout.tsx
export async function generateMetadata() {
  const tenant = await getTenantContext()
  return {
    title: `${tenant.brandName} | Conference Management`,
    description: `Manage conferences with ${tenant.brandName}`,
    icons: {
      icon: tenant.logoUrl || '/favicon.ico'
    }
  }
}
\`\`\`

**2.3 CSS Variable System**
\`\`\`css
/* globals.css */
:root {
  --primary: 59 130 246; /* Default blue */
  --secondary: 16 185 129; /* Default green */
  --accent: 139 92 246; /* Default purple */
}

/* These get overridden by TenantThemeProvider */
\`\`\`

---

### Task 3: Replace Hardcoded Branding (Day 3-4)

**3.1 Update Logo Component**
\`\`\`typescript
// components/ui/logo.tsx
export function Logo() {
  const tenant = useTenant() // Client component
  
  if (tenant?.logoUrl) {
    return <img src={tenant.logoUrl || "/placeholder.svg"} alt={tenant.brandName} />
  }
  
  return <span className="font-bold">{tenant?.brandName || 'CMS'}</span>
}
\`\`\`

**3.2 Update Authentication Pages**
- Replace "IFERP" with `{tenant.brandName}`
- Use dynamic logo
- Apply tenant colors

**3.3 Update Dashboard Components**
- Sidebar branding
- Header logo
- Footer text
- All static references to "IFERP"

**3.4 Create Search & Replace Strategy**
\`\`\`bash
# Find all IFERP references
grep -r "IFERP" app/ components/ lib/

# Replace with tenant variable
# "IFERP" → {tenant.brandName}
# "IFERP Conference" → {tenant.brandName}
# "admin@iferp.org" → {tenant.supportEmail}
\`\`\`

---

### Task 4: Email Template Branding (Day 4-5)

**4.1 Update Email Generator**
\`\`\`typescript
// lib/email-templates.ts
export function generateEmail(
  template: string,
  data: Record<string, string>,
  tenant: TenantConfig
) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          .header { 
            background: ${tenant.primaryColor};
            color: white;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${tenant.logoUrl}" alt="${tenant.brandName}"/>
          <h1>${tenant.brandName}</h1>
        </div>
        <div class="content">
          ${template}
        </div>
        <div class="footer">
          <p>Contact: ${tenant.supportEmail}</p>
          <p>© ${new Date().getFullYear()} ${tenant.brandName}</p>
        </div>
      </body>
    </html>
  `
}
\`\`\`

**4.2 Update All Email Templates**
- Welcome email
- Submission confirmation
- Review assignment
- Payment confirmation
- Certificate ready
- Password reset

---

### Task 5: Component Updates (Day 5-6)

**5.1 Create useTenant Hook**
\`\`\`typescript
// hooks/use-tenant.ts
'use client'

export function useTenant() {
  // Get tenant from context/state
  // Return tenant configuration
}
\`\`\`

**5.2 Update Major Components**
- Sidebar: Use tenant logo
- Header: Brand name
- Login/Signup: Tenant branding
- Dashboard: Organization name
- Certificates: Tenant logo on PDFs
- Invoices: Tenant details

**5.3 Create Brand Preview Component**
\`\`\`typescript
// components/admin/brand-preview.tsx
export function BrandPreview({ tenant }: { tenant: TenantConfig }) {
  // Show sample pages with branding applied
  // Used in branding settings UI
}
\`\`\`

---

### Task 6: Testing & Polish (Day 6-7)

**6.1 Create Test Organizations**
- "TechConf" - Blue/Modern theme
- "AcademicSummit" - Green/Professional theme
- "InnovateFest" - Purple/Bold theme

**6.2 Visual Testing Checklist**
- [ ] Logo appears on all pages
- [ ] Colors applied consistently
- [ ] Emails show correct branding
- [ ] Certificates have org logo
- [ ] No "IFERP" references visible
- [ ] Favicon updates per tenant
- [ ] Page titles dynamic

**6.3 Cross-Browser Testing**
- Chrome, Firefox, Safari, Edge
- Mobile responsive
- Color contrast (accessibility)

---

## Technical Architecture

### Branding Data Flow
\`\`\`
1. Request arrives → Middleware extracts tenant
2. Tenant context injected into headers
3. Server components use getTenantContext()
4. Client components use useTenant() hook
5. CSS variables applied via TenantThemeProvider
6. Components render with tenant.* properties
\`\`\`

### Organization Model (Already in Schema)
\`\`\`prisma
model Organization {
  logoUrl        String?
  faviconUrl     String?
  primaryColor   String? // #3B82F6
  secondaryColor String?
  accentColor    String?
  brandName      String  // Display name
  tagline        String?
  supportEmail   String
  // ... existing fields
}
\`\`\`

---

## Files to Create/Modify

### New Files (8)
1. `app/(dashboard)/admin/settings/branding/page.tsx` - Branding admin UI
2. `components/admin/branding-settings.tsx` - Settings form
3. `components/admin/brand-preview.tsx` - Preview component
4. `components/providers/tenant-theme-provider.tsx` - Theme injection
5. `hooks/use-tenant.ts` - Client-side tenant hook
6. `lib/branding.ts` - Branding utilities
7. `components/ui/color-picker.tsx` - Color selection
8. `components/ui/logo-upload.tsx` - File upload component

### Files to Modify (40+)
- All authentication pages
- Dashboard layout
- Sidebar component
- Header component
- Email templates (8 files)
- Payment-related pages (invoices)
- Certificate generator
- lib/auth.ts (remove hardcoded emails)
- lib/payment.ts (dynamic bank details)
- app/layout.tsx (dynamic metadata)

---

## Success Criteria

**Phase 5 Complete When:**
- [ ] Zero "IFERP" references in user-visible UI
- [ ] Logo upload and display working
- [ ] Colors customizable and applied globally
- [ ] Emails show tenant branding
- [ ] 3 test organizations with different themes
- [ ] Admin can change branding in < 5 minutes
- [ ] Changes reflect immediately (no cache issues)
- [ ] Accessibility maintained (contrast ratios)

---

## Risks & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Color contrast issues | Medium | Validate contrast ratios in UI |
| Logo size inconsistencies | Low | Enforce size limits, auto-resize |
| Cache issues (logo not updating) | Medium | Use cache-busting URLs |
| Performance (CSS injection) | Low | CSS variables are performant |
| Missing fallbacks | Low | Always provide default values |

---

## Next Phase Preview

**Phase 6: Subscription & Billing**
- Stripe integration for subscriptions
- Plan selection UI
- Usage monitoring
- Billing portal
- Payment history

---

## Estimated Timeline

\`\`\`
Day 1-2: Branding admin UI + logo upload
Day 3-4: Replace hardcoded branding (40+ files)
Day 4-5: Email template updates
Day 5-6: Component updates + theme system
Day 6-7: Testing + polish

Total: 5-7 days
\`\`\`

**Ready to begin Phase 5 implementation!**
