# Complete Login URLs and Email Credentials Guide

**Conference Management System - Authentication Documentation**

Last Updated: December 2025

---

## Primary Login URL (Unified Authentication)

**Main Login Portal:** `https://[your-domain]/login`

This is the primary authentication endpoint for all users in the Conference Management System. After the Odoo-style implementation, users authenticate here and access all subscribed modules.

---

## Module-Specific Login URLs (Legacy/Alternative Access)

### 1. Campus Partner Institution Admin
- **URL:** `https://[your-domain]/campus-partner/login`
- **Purpose:** Campus Partner institution administrator access

### 2. Faculty Members
- **URL:** `https://[your-domain]/faculty/login`
- **Purpose:** Faculty member portal access

### 3. Students
- **URL:** `https://[your-domain]/student/login`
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
- **URL:** `https://[your-domain]/reviewer/invite/[TOKEN]`
- **Purpose:** Accept reviewer invitation and create account
- **Email:** Sent by admin to invited reviewers

### Faculty Invitation
- **URL:** `https://[your-domain]/faculty/accept-invite/[TOKEN]`
- **Purpose:** Accept faculty invitation and create account
- **Email:** Sent by campus partner admin

### Student Invitation
- **URL:** `https://[your-domain]/student/accept-invite/[TOKEN]`
- **Purpose:** Accept student invitation and create account
- **Email:** Sent by campus partner admin

---

## Authentication Flow Summary

### For Conference Management Users

1. Visit `/login`
2. Enter email and password
3. Redirected based on role:
   - Admin → `/admin`
   - Event Manager → `/event-manager`
   - Editorial → `/editorial`
   - Reviewer → `/reviewer`
   - Author → `/dashboard`
4. If multiple modules subscribed → See module switcher

### For Campus Partner Users (After Unified Implementation)

1. Visit `/login` (unified)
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
│  USER TYPE          │  LOGIN URL      │  EMAIL                      │
├─────────────────────────────────────────────────────┤
│  Super Admin        │  /login         │  superadmin@platform.com    │
│  Org Admin (IFERP)  │  /login         │  admin@iferp.org            │
│  Event Manager      │  /login         │  eventmanager@iferp.org     │
│  Editorial Board    │  /login         │  editorial@iferp.org        │
│  Reviewer           │  /login         │  reviewer@example.com       │
│  Author             │  /login         │  author@example.com         │
│  Campus Partner     │  /login         │  [varies by institution]    │
│  Faculty            │  /login         │  [faculty@university.edu]   │
│  Student            │  /login         │  [student@university.edu]   │
└─────────────────────────────────────────────────────┘
\`\`\`

---

## Module Access After Login

### With Unified Authentication (Current Implementation)

After logging in at `/login`, users see:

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
- **URL:** `/super-admin`
- **Access:** Only superadmin@platform.com
- **Features:** Manage all organizations, billing, modules

### Organization Signup
- **URL:** `/signup/organization`
- **Purpose:** Create new organization account
- **Selects:** Primary modules during signup

### Campus Partner Application
- **URL:** `/signup/campus-partner`
- **Purpose:** Institution applies for campus partner program
- **Result:** Application submitted for approval

---

## Password Reset Flow

1. Visit `/forgot-password`
2. Enter email address
3. Receive OTP via email
4. Visit `/reset-password` with OTP
5. Set new password

---

## OTP Verification

For demo mode, use: **123456** (universal demo OTP)

For production, OTP is sent via email and expires in 10 minutes.

---

## Campus Partner Module URLs

### Institution Signup
- **URL:** `/signup/campus-partner`
- **Purpose:** Apply for campus partner program
- **Flow:**
  1. Fill application form
  2. Select subscription tier (Spark/Rise/Excel/Global)
  3. Choose regional pricing zone
  4. Submit for admin approval

### Faculty Portal
- **Accept Invitation:** `/faculty/accept-invite/[TOKEN]`
- **Login:** `/faculty/login` or unified `/login`
- **Dashboard:** `/faculty/dashboard`

### Student Portal
- **Accept Invitation:** `/student/accept-invite/[TOKEN]`
- **Login:** `/student/login` or unified `/login`
- **Dashboard:** `/student/dashboard`

---

## Multi-Module Architecture (Odoo-Style)

### How It Works

The platform now uses a unified authentication system similar to Odoo:

1. **Single Login:** All users login at `/login`
2. **Module Detection:** System checks which modules the organization subscribes to
3. **Dynamic Dashboard:** Users see only modules they have access to
4. **Module Switcher:** Header dropdown to switch between subscribed modules
5. **Role-Based Navigation:** Sidebar adapts based on current module and user role

### Example: Multi-Module User

\`\`\`
User: professor@stanford.edu
Organization: Stanford University
Subscribed Modules: Conference Management + Campus Partner

After Login:
├── /modules (Shows both module cards)
├── Select "Conference Management" → /admin (if admin role)
│   └── Navigation: Conferences, Submissions, Reviews, Users
├── Select "Campus Partner" → /faculty (if faculty profile)
│   └── Navigation: Courses, Publications, Students, Analytics
└── Module Switcher (Header): Quick switch between modules
\`\`\`

---

## Database Schema Notes

### User Model Structure

The platform uses a unified User model with module-specific profiles:

\`\`\`prisma
model User {
  email             String
  role              UserRole  // ADMIN, AUTHOR, REVIEWER, etc.
  
  // Campus Partner Extensions
  facultyProfile    FacultyProfile?
  studentProfile    StudentProfile?
  
  // Module Access Groups
  groups            UserGroup[]
}

model UserGroup {
  moduleId    String  // "module-cms", "module-campus-partner"
  role        String  // Role within that module
}
\`\`\`

This allows:
- One email = One account
- Multiple roles across modules
- Unified authentication experience

---

## Security Notes

### Session Management
- Sessions stored in HTTP-only cookies
- Session timeout: 24 hours of inactivity
- Refresh token rotation enabled

### Password Requirements
- Minimum 8 characters
- Demo mode bypasses validation for testing

### Role-Based Access Control (RBAC)
- Permissions checked at route level
- API endpoints validate user permissions
- Middleware handles authentication guards

---

## Support & Troubleshooting

### Common Issues

**Can't Access Module:**
- Check organization's subscribedModules array
- Verify user has appropriate UserGroup for that module

**Login Redirect Loop:**
- Clear browser cookies
- Check demo mode configuration
- Verify session storage

**Module Switcher Not Showing:**
- User's organization must have multiple modules subscribed
- Check UserGroup assignments

### Contact

For production issues:
- Platform Support: support@platform.com
- Organization Admin: Check your org settings for support email

---

## Changelog

**December 2025:**
- Implemented Odoo-style unified authentication
- Added UserGroup model for flexible permissions
- Created module dashboard and switcher
- Extended User model with Campus Partner profiles

**November 2025:**
- Added Campus Partner module
- Implemented invitation system for faculty/students
- Created module subscription lifecycle management

---

**End of Documentation**
