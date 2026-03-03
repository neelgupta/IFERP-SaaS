"use client"

import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"

export default function CredentialsDocPage() {
  const downloadMarkdown = () => {
    const markdown = `# Conference Management Platform - Login Credentials & URLs

## Primary Login URL (Unified Authentication)

**Main Login Portal:** \`/login\`

This is the primary authentication endpoint for all users. After the Odoo-style implementation, users authenticate here and access all subscribed modules.

---

## Module-Specific Login URLs (Legacy/Alternative Access)

### 1. Campus Partner Institution Admin
- **URL:** \`/campus-partner/login\`
- **Purpose:** Campus Partner institution administrator access

### 2. Faculty Members
- **URL:** \`/faculty/login\`
- **Purpose:** Faculty member portal access

### 3. Students
- **URL:** \`/student/login\`
- **Purpose:** Student portal access

---

## Demo Mode Credentials

When running without a database (DEMO_MODE), use these credentials:

### Conference Management System Users

| Role | Email | Password | Dashboard Path |
|------|-------|----------|----------------|
| **System Admin** | admin@iferp.org | admin123 | /admin |
| **Event Manager** | eventmanager@iferp.org | admin123 | /event-manager |
| **Editorial Board** | editorial@iferp.org | admin123 | /editorial |
| **Reviewer** | reviewer@example.com | reviewer123 | /reviewer |
| **Author** | author@example.com | author123 | /dashboard |

### Platform Super Admin

| Role | Email | Password | Dashboard Path |
|------|-------|----------|----------------|
| **Super Admin** | superadmin@platform.com | super123 | /super-admin |

### Campus Partner Users (Requires Invitation)

| Role | Email | Access Method |
|------|-------|---------------|
| **Faculty** | [faculty-email]@university.edu | Invitation link |
| **Student** | [student-email]@university.edu | Invitation link |

---

## Organization-Specific Admin Credentials

Multiple organizations can exist on the platform with their own admin accounts:

| Organization | Email | Default Password |
|--------------|-------|------------------|
| **IFERP** | admin@iferp.org | admin123 |
| **Example Org** | admin@example.com | admin123 |
| **IEEE** | admin@ieee.org | admin123 |

---

## Invitation-Based Access URLs

### Reviewer Invitation
- **URL:** \`/reviewer/invite/[TOKEN]\`
- **Purpose:** Accept reviewer invitation and create account
- **Email:** Sent by admin to invited reviewers

### Faculty Invitation
- **URL:** \`/faculty/accept-invite/[TOKEN]\`
- **Purpose:** Accept faculty invitation and create account
- **Email:** Sent by campus partner admin

### Student Invitation
- **URL:** \`/student/accept-invite/[TOKEN]\`
- **Purpose:** Accept student invitation and create account
- **Email:** Sent by campus partner admin

---

## Authentication Flow Summary

### For Conference Management Users
1. Visit \`/login\`
2. Enter email and password
3. Redirected based on role:
   - Admin → \`/admin\`
   - Event Manager → \`/event-manager\`
   - Editorial → \`/editorial\`
   - Reviewer → \`/reviewer\`
   - Author → \`/dashboard\`
4. If multiple modules subscribed → See module switcher

### For Campus Partner Users (After Unified Implementation)
1. Visit \`/login\` (unified)
2. Enter email and password
3. System detects module access
4. Shows module dashboard with Campus Partner access

### For Invited Users (Faculty/Student)
1. Receive invitation email with token link
2. Click link to accept invitation page
3. Set password and complete profile
4. Redirected to login
5. Login with created credentials

---

## Email Configuration

### Default System Emails
- **Support:** support@conference-system.com
- **No-Reply:** noreply@example.com
- **IFERP Support:** support@iferp.org
- **IFERP Contact:** contact@iferp.org

### Organization-Specific Emails
Each organization can configure:
- Support email
- Contact email
- No-reply sender address

---

## Quick Reference: Login by User Type

\`\`\`
┌─────────────────────────────────────────────────────┐
│  USER TYPE          │  LOGIN URL      │  EMAIL      │
├─────────────────────────────────────────────────────┤
│  Super Admin        │  /login         │  superadmin@platform.com │
│  Org Admin (IFERP)  │  /login         │  admin@iferp.org │
│  Event Manager      │  /login         │  eventmanager@iferp.org │
│  Editorial Board    │  /login         │  editorial@iferp.org │
│  Reviewer           │  /login         │  reviewer@example.com │
│  Author             │  /login         │  author@example.com │
│  Campus Partner     │  /login         │  [varies by institution] │
│  Faculty            │  /login         │  [faculty@university.edu] │
│  Student            │  /login         │  [student@university.edu] │
└─────────────────────────────────────────────────────┘
\`\`\`

---

## Module Access After Login

### With Unified Authentication (Current Implementation)
After logging in at \`/login\`, users see:

**If Admin with multiple modules:**
\`\`\`
/modules (Module Dashboard)
├── Conference Management System
└── Campus Partner Program
\`\`\`

**Module Switcher (in header):**
Users can switch between subscribed modules using the dropdown in the top-right header.

---

## Special Access Endpoints

### Super Admin Dashboard
- **URL:** \`/super-admin\`
- **Access:** Only superadmin@platform.com
- **Features:** Manage all organizations, billing, modules

### Organization Signup
- **URL:** \`/signup/organization\`
- **Purpose:** Create new organization account
- **Selects:** Primary modules during signup

### Campus Partner Application
- **URL:** \`/signup/campus-partner\`
- **Purpose:** Institution applies for campus partner program
- **Result:** Application submitted for approval

---

## Password Reset Flow

1. Visit \`/forgot-password\`
2. Enter email address
3. Receive OTP via email
4. Visit \`/reset-password\` with OTP
5. Set new password

---

## OTP Verification

For demo mode, use: **123456** (universal demo OTP)

For production, OTP is sent via email and expires in 10 minutes.

---

## Platform Architecture

### Unified Authentication (Odoo-Style)
- Single login for all modules
- Dynamic navigation based on subscribed modules
- Role-based access control per module
- Module switcher for multi-module organizations

### Multi-Module Support
Organizations can subscribe to:
- **Conference Management System** (Primary Module)
- **Campus Partner Program** (Primary Module)
- **Journal Management** (Primary Module)
- **Advanced Analytics** (Add-on Module)

---

*Generated: ${new Date().toLocaleString()}*
*Platform Version: 2.0.0*
*Architecture: Multi-Module SaaS with Unified Authentication*
`

    const blob = new Blob([markdown], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "platform-credentials.md"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-3xl font-bold">Platform Credentials</h1>
          <p className="mt-2 text-muted-foreground">
            Download the complete documentation with all login URLs and credentials
          </p>
        </div>

        <Button onClick={downloadMarkdown} size="lg" className="w-full">
          <Download className="mr-2 h-5 w-5" />
          Download Credentials (Markdown)
        </Button>

        <div className="text-sm text-muted-foreground">
          <p>This document includes:</p>
          <ul className="mt-2 space-y-1 text-left">
            <li>• All login URLs and authentication endpoints</li>
            <li>• Demo mode credentials for testing</li>
            <li>• Module-specific access information</li>
            <li>• Invitation flow documentation</li>
            <li>• Quick reference tables</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
