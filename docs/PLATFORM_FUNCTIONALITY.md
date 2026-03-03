# IFERP Whitelabeled SaaS Platform - Complete Functionality Documentation

## Platform Overview

IFERP is a multi-tenant, whitelabeled SaaS platform for conference management and campus partnership. It supports multiple modules, custom branding per organization, and role-based access control.

---

## Modules

### 1. Conference Management System (module-cms)

**Purpose:** Complete conference management for paper submission, peer review, payments, and certificate generation.

### 2. Campus Partner (module-campus-partner)

**Purpose:** Educational institution partnership management for faculty, students, publications, and academic activities.

---

## User Roles & Their Functions

### Platform Level (Super Admin)

| Role | Description | Access |
|------|-------------|--------|
| **Super Admin** | Platform owner (IFERP staff) | Full platform access |

**Super Admin Functions:**

| Page | Functions |
|------|-----------|
| Dashboard | Platform-wide metrics and overview |
| Organizations | Create, manage, activate/suspend tenant organizations |
| Plans | Define subscription plans and pricing |
| Modules | Manage available modules for subscription |
| Billing | Platform-wide billing and revenue |
| Analytics | Cross-organization metrics |
| RBAC | Role-based access control configuration |
| Payment Gateways | Configure Stripe, Razorpay, PayPal, etc. |
| Tax Administration | GST, VAT, tax rules configuration |
| Domains | Custom domain mapping for tenants |
| Partners | Partner network management |
| Credentials | API keys, third-party integrations |
| Support | Tenant support ticket management |
| Knowledge Base | Help documentation management |
| Alerts | System alerts and notifications |
| Settings | Platform-wide settings |

---

### Conference Management Module Roles

| Role | Description |
|------|-------------|
| **Admin** | Conference administrator (SaaS Client Admin) |
| **Editorial** | Editorial team managing reviews |
| **Event Manager** | On-ground event coordination |
| **Reviewer** | Peer review of submissions |
| **Author** | Paper submission and registration |

---

#### Admin (Conference Administrator)

| Page | Functions |
|------|-----------|
| Dashboard | Conference metrics, submissions overview |
| Submissions | View all submissions, assign reviewers, manage decisions |
| User Management | Manage authors, reviewers, staff |
| Reviewers | Reviewer pool management, assignments |
| Conferences | Create/edit conferences, dates, tracks |
| Sessions | Session scheduling and management |
| QR Scanner | Attendance verification |
| Plagiarism | Plagiarism check results |
| Analytics | Submission stats, reviewer performance |
| Email Templates | Customize notification emails |
| Marketplace | Add-on modules and integrations |
| Billing | Conference billing and payments |
| Settings | Branding, domains, payment gateways, tax |
| Database Seed | Demo data generation |

---

#### Editorial Team

| Page | Functions |
|------|-----------|
| Dashboard | Review metrics overview |
| All Submissions | Filter and search submissions |
| Reviewer Management | Assign/reassign reviewers |
| Decisions | Accept/reject/revision decisions |
| Camera Ready | Final paper version management |
| Reports | Editorial analytics and reports |

---

#### Event Manager

| Page | Functions |
|------|-----------|
| Dashboard | Event day overview |
| Conferences | View conference details |
| Sessions | Session management and scheduling |
| QR Scanner | Attendee check-in |
| Analytics | Attendance metrics |
| Settings | Event-specific settings |

---

#### Reviewer

| Page | Functions |
|------|-----------|
| Dashboard | Assigned papers overview |
| Invitations | Accept/decline review invitations |
| Assignments | Papers assigned for review |
| Completed | History of completed reviews |

---

#### Author

| Page | Functions |
|------|-----------|
| Dashboard | Submission status overview |
| My Submissions | View and track submissions |
| New Submission | Submit new paper |
| Calendar | Conference dates and deadlines |
| Certificates | Download participation certificates |
| Conference Passes | Virtual/physical pass management |
| Pay & Register | Payment and registration checkout |

---

### Campus Partner Module Roles

| Role | Description |
|------|-------------|
| **Admin** | Campus Partner administrator (SaaS Client Admin) |
| **Faculty** | Faculty member at partner institution |
| **Student** | Student at partner institution |

---

#### Campus Partner Admin

| Page | Functions |
|------|-----------|
| Dashboard | Institution metrics, faculty/student overview |
| Profile | Institution profile management |
| Activity Plan | Academic activity planning |
| Analytics | Institution-wide analytics |
| Faculty | Faculty directory, invite, bulk import, view profiles |
| Students | Student directory, invite, bulk import, view profiles |
| Invitations | Bulk invitations, invitation history |
| Conferences | Discover and register for conferences |
| Events | Upcoming events and workshops |
| Publications | Faculty/student publications tracking |
| Inbox | Internal messaging |
| Notifications | System notifications |

---

#### Faculty Portal

| Page | Functions |
|------|-----------|
| Dashboard | Personal metrics, courses, publications |
| My Courses | Course management |
| My Students | Student roster and progress |
| Publications | Personal publication record |
| Certifications | Professional certifications |
| Profile | Personal profile management |

---

#### Student Portal

| Page | Functions |
|------|-----------|
| Dashboard | Personal progress, assignments |
| My Courses | Enrolled courses |
| Assignments | Assignment submissions |
| Achievements | Badges and accomplishments |
| Profile | Personal profile management |

---

## Shared/Common Features

| Feature | Description |
|---------|-------------|
| Multi-tenant | Each organization has isolated data |
| Custom Branding | Logo, colors, domain per tenant |
| Authentication | Email/password, OTP, demo login |
| Role Switching | Users can have multiple roles |
| Module Switching | Admins can switch between subscribed modules |
| Notifications | In-app notification system |
| Settings | Profile, privacy settings |
| Calendar | Event and deadline management |
| Virtual Sessions | Online session attendance |

---

## Admin Settings Pages

| Setting Page | Functions |
|--------------|-----------|
| General | Organization name, timezone |
| Branding | Logo, colors, favicon |
| Domains | Custom domain configuration |
| Payment Gateways | Stripe, Razorpay setup |
| Tax | GST, tax rates |
| Exchange Rates | Multi-currency support |
| System | System-level configurations |
| Usage | API usage and limits |

---

## Key Platform Features

| Feature | Description |
|---------|-------------|
| Whitelabeling | Full custom branding per organization |
| Multi-module | Subscribe to multiple modules |
| Role-based Access | Granular permissions per role |
| Multi-currency | Support for multiple currencies |
| Multi-payment Gateway | Stripe, Razorpay, PayPal, Bank Transfer |
| Plagiarism Check | Integrated plagiarism detection |
| Certificate Generation | Automated certificate creation |
| QR-based Attendance | Session check-in via QR codes |
| Email Templates | Customizable notification emails |
| Analytics | Comprehensive reporting |

---

## Access Control Matrix

### Module Visibility

| User Type | Module Switcher | Other Modules Section |
|-----------|-----------------|----------------------|
| Super Admin | Yes | Yes |
| SaaS Client Admin (Conference Admin, Campus Partner Admin) | Yes | Yes |
| Editorial Team | No | No |
| Event Manager | No | No |
| Reviewer | No | No |
| Author | No | No |
| Faculty | No | No |
| Student | No | No |

---

## Technical Architecture

- **Framework:** Next.js 14+ (App Router)
- **Styling:** Tailwind CSS v4
- **UI Components:** shadcn/ui
- **Authentication:** Custom session-based auth with OTP support
- **Multi-tenancy:** Subdomain-based tenant isolation
- **Database:** SQL (via Supabase/Neon integration)

---

*Last Updated: December 2025*
