# IFERP CMS -- Product Roadmap

**Version:** 1.0  
**Date:** February 16, 2026  
**Product:** IFERP Conference Management System (CMS)  

---

## Executive Summary

The IFERP CMS is a multi-tenant SaaS platform for managing academic conferences, institutional partnerships, newsletters, and communication. This roadmap defines **what** we are building across 8 core modules, broken into phased deliverables with clear functional scope for each item.

---

## Module 1: Organization Creation (via SuperAdmin -- Sponsored)

**Owner:** SuperAdmin  
**Purpose:** Allow the platform operator (IFERP SuperAdmin) to create and provision new organizations (tenants) on the platform, each representing a conference organizer, university, or partner institution.

### Phase 1: Core Org Provisioning

| # | Feature | What It Does |
|---|---------|-------------|
| 1.1 | **Organization Creation Form** | SuperAdmin fills in: org name, slug (URL prefix), primary contact email, contact phone, country, organization type (university, company, society). System creates a new tenant record in the database. |
| 1.2 | **Admin User Assignment** | During org creation, SuperAdmin specifies the first Admin user (name + email). System sends an invitation email with a magic-link to set up their account. This user becomes the Org Admin. |
| 1.3 | **Module Subscription Selection** | SuperAdmin selects which modules the new org gets access to (CMS, Campus Partner, Newsletters, etc.) and sets pricing overrides if needed. Modules are toggled on/off per org. |
| 1.4 | **Branding Setup** | SuperAdmin uploads the org's logo, sets primary brand color, and configures the org display name. This branding appears on all org-facing pages (login, dashboards, emails). |
| 1.5 | **Domain Configuration** | SuperAdmin assigns a subdomain (e.g., `orgname.cms.iferp.in`) or a custom domain. System provisions DNS verification and SSL. |
| 1.6 | **Billing Plan Assignment** | SuperAdmin assigns a billing plan (Free Trial, Starter, Pro, Enterprise) with monthly/annual pricing. Sets trial duration if applicable. |

### Phase 2: Org Lifecycle Management

| # | Feature | What It Does |
|---|---------|-------------|
| 2.1 | **Organization Listing Dashboard** | SuperAdmin sees a table of all organizations with: name, status (active/suspended/trial), module count, user count, creation date, last activity. Supports search and filters. |
| 2.2 | **Organization Suspension** | SuperAdmin can suspend an org (e.g., non-payment). Suspended orgs: users see a "suspended" banner, all write operations blocked, data preserved. Reversible. |
| 2.3 | **Organization Deletion** | SuperAdmin initiates a deletion request. System enforces a 90-day grace period. Org Admin is notified and can cancel. After 90 days, all org data is permanently purged. |
| 2.4 | **Impersonation / Login-As** | SuperAdmin can "login as" any Org Admin to troubleshoot issues. All actions during impersonation are logged in the audit trail with the SuperAdmin's identity. |
| 2.5 | **Usage Monitoring** | SuperAdmin sees per-org usage: storage consumed, emails sent, API calls, active users. Alerts when an org approaches plan limits. |

---

## Module 2: Organization Client Package (TBD)

**Owner:** Product Team  
**Purpose:** Define the tiered offering (packages) that each organization subscribes to, determining their feature access, usage limits, and pricing.

### Phase 1: Package Definition

| # | Feature | What It Does |
|---|---------|-------------|
| 2.1 | **Package Tiers** | Define 3-4 standard packages (e.g., Starter, Professional, Enterprise). Each tier specifies: included modules, user seat limits, storage quota, email send limits, and support level. |
| 2.2 | **Module Bundling** | Each package bundles specific modules. E.g., Starter = CMS only; Professional = CMS + Newsletters + WhatsApp; Enterprise = All modules + priority support. |
| 2.3 | **Usage Limits per Package** | Define measurable limits: max conferences/year, max submissions/conference, max email sends/month, storage in GB, max users. Enforced at the API level. |
| 2.4 | **Upgrade/Downgrade Flow** | Org Admin can request an upgrade (self-serve or via sales). Downgrade checks for usage exceeding the lower tier's limits and warns before proceeding. |

### Phase 2: Billing and Invoicing

| # | Feature | What It Does |
|---|---------|-------------|
| 2.5 | **Subscription Billing** | Monthly/annual billing cycle. System generates invoices, sends payment reminders, and tracks payment status. Integrates with payment gateway for auto-charge. |
| 2.6 | **Overage Charges** | When an org exceeds package limits (e.g., extra emails, extra storage), system tracks overages and adds them to the next invoice at a defined per-unit rate. |
| 2.7 | **Trial Management** | New orgs start with a 14/30-day free trial of a selected package. System sends reminders at 7 days, 3 days, and 1 day before expiry. Trial expiry downgrades to a free/limited plan. |

---

## Module 3: Org Client Admin Features

**Owner:** Org Admin  
**Purpose:** The day-to-day management tools available to the Admin of each organization (conference organizer).

### Phase 1: Dashboard and Overview (BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 3.1 | **Admin Dashboard** | Overview showing: total submissions, registrations, upcoming conferences, recent activity, quick-action buttons. | Built |
| 3.2 | **Conference Management** | Create/edit/archive conferences. Set conference name, dates, venue, tracks, registration fees, deadlines. | Built |
| 3.3 | **User Management** | Invite users, assign roles, deactivate accounts, view login history. | Built |
| 3.4 | **Settings Panel** | General settings (org name, timezone), branding (logo, colors), SMTP config, payment gateway config, storage settings, tax config. | Built |

### Phase 2: Communication Tools (BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 3.5 | **Email Messaging** | Compose and send emails to contacts. Inbox, sent, starred views. Thread-based conversations. | Built |
| 3.6 | **Newsletter Campaigns** | Create email campaigns with HTML editor, select contact groups, schedule sends, view open/click analytics. | Built |
| 3.7 | **WhatsApp Integration** | Connect WhatsApp Business via MSG91. Send template messages, manage conversations, view delivery logs. | Built |
| 3.8 | **Email Templates** | Create reusable email templates for conference notifications (acceptance, rejection, payment confirmation). | Built |

### Phase 3: Advanced Admin Tools (BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 3.9 | **Analytics Dashboard** | Submission trends, registration revenue, geographic distribution of attendees, conversion funnels. | Built |
| 3.10 | **Audit Logs** | Track all admin actions: who did what, when, from which IP. Filterable by user, action type, date range. | Built |
| 3.11 | **Data Sources** | Import contacts from CSV, sync from external databases, manage contact groups for targeted communication. | Built |
| 3.12 | **Monitoring** | System health checks via BetterStack/Sentry integration. Uptime monitoring, error tracking, incident alerts. | Built |

### Phase 4: Pending Admin Features

| # | Feature | What It Does |
|---|---------|-------------|
| 3.13 | **Billing Dashboard** | Org Admin sees their current plan, usage vs. limits, invoice history, and can request upgrades. |
| 3.14 | **Module Marketplace** | Browse available add-on modules, see pricing, read descriptions, and subscribe/unsubscribe with one click. |
| 3.15 | **Exchange Rate Management** | For international conferences: configure currency conversion rates, set auto-fetch from API, or enter manual rates. |

---

## Module 4: Organization RBAC (Role-Based Access Control)

**Owner:** Org Admin / SuperAdmin  
**Purpose:** Control who can access what within an organization. Ensure users only see and do what their role permits.

### Phase 1: Core Roles (PARTIALLY BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 4.1 | **Role Definitions** | System has predefined roles: SuperAdmin, Admin, Editorial, Reviewer, Author, Sales Team, Event Ops, Event Manager, Campus Partner Admin. Each role has a fixed set of route permissions. | Built |
| 4.2 | **Route-Level Access Control** | Middleware checks the user's role against the requested URL path. E.g., `/admin/*` requires ADMIN or SUPERADMIN. Unauthorized users get a 401 response. | Built |
| 4.3 | **Role Assignment** | Org Admin assigns roles when inviting users. A user can have one role per organization. | Built |

### Phase 2: Granular Permissions

| # | Feature | What It Does |
|---|---------|-------------|
| 4.4 | **Custom Roles** | Org Admin can create custom roles (e.g., "Junior Reviewer" with read-only access to submissions but no assignment power). Define a name + select from a permission checklist. |
| 4.5 | **Permission Groups** | Group permissions logically: "Submission Management" (view, create, edit, delete, assign), "Communication" (send emails, manage templates), "Financial" (view payments, issue refunds). |
| 4.6 | **Feature-Level Permissions** | Beyond route-level: control specific actions within a page. E.g., a Sales Team member can view campaigns but cannot delete them. Enforced via `hasPermission("campaign.delete")` checks. |
| 4.7 | **Multi-Role Support** | A user can hold multiple roles simultaneously (e.g., Admin + Reviewer). Permissions are merged (union of all role permissions). |
| 4.8 | **Invitation-Based Onboarding** | When Org Admin invites a user with a role, the invitee receives an email with a magic link. On first login, their account is created with the assigned role pre-attached. |

### Phase 3: Audit and Compliance

| # | Feature | What It Does |
|---|---------|-------------|
| 4.9 | **Permission Audit Log** | Track all role changes: who assigned/removed which role, when, to whom. Accessible to Org Admin and SuperAdmin. |
| 4.10 | **Session Management** | View active sessions per user. Org Admin can force-logout a user or revoke all sessions for a role. |
| 4.11 | **Temporary Access** | Grant time-limited access (e.g., a reviewer gets access for 30 days during the review period). System auto-revokes after expiry. |

---

## Module 5: CMS Module (Conference Management System)

**Owner:** Org Admin / Authors / Reviewers  
**Purpose:** The core product -- end-to-end management of academic conferences from paper submission to certificate generation.

### Phase 1: Submission Workflow (BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 5.1 | **Paper Submission Portal** | Authors submit papers with: title, abstract, keywords, full paper PDF, track selection. System validates file format/size. | Built |
| 5.2 | **Submission Dashboard** | Admin sees all submissions in a filterable table: status, track, submission date, assigned reviewers. Bulk actions (assign, change status). | Built |
| 5.3 | **Plagiarism Detection** | Integrated plagiarism checking. Admin can run manual checks or auto-check on submission. Results show similarity percentage and matched sources. | Built |
| 5.4 | **Editorial Screening** | Editorial team does a first-pass review before assigning to peer reviewers. Can desk-reject, request revisions, or forward to review. | Built |

### Phase 2: Review Management (BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 5.5 | **Reviewer Invitation** | Admin invites reviewers by email. Reviewers accept/decline. System tracks reviewer expertise areas for matching. | Built |
| 5.6 | **Paper-Reviewer Assignment** | Admin assigns 2-3 reviewers per paper. Can use auto-assign (based on keywords/expertise) or manual assign. Conflict-of-interest checks. | Built |
| 5.7 | **Review Submission** | Reviewers fill a structured review form: overall rating, confidence level, detailed comments (for authors), confidential comments (for editor). | Built |
| 5.8 | **Decision Workflow** | Based on reviews, Admin/Editor makes a decision: Accept, Minor Revision, Major Revision, Reject. Author is notified via email with the decision and reviewer comments. | Built |

### Phase 3: Registration and Payments (PARTIALLY BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 5.9 | **Registration Categories** | Define categories: Author (presenting), Listener, Student, Industry. Each with different fees. Early bird, regular, and late pricing tiers. | Built |
| 5.10 | **Multi-Currency Payments** | Attendees pay in their local currency. System uses exchange rates to convert. Supports Razorpay, Stripe, PayPal gateways. | Built |
| 5.11 | **Registration Wizard** | Public-facing multi-step form: Personal Info > Participation Type > Presentation Type > Category Selection > Group Participants > Payment. | Partially Built |
| 5.12 | **Registration Analytics** | Dashboard showing: total registrations by category, revenue collected, geographic distribution, daily registration trends. | Built |
| 5.13 | **Lead Management** | Track interested attendees who started but didn't complete registration. Sales team can follow up via email/WhatsApp. | Built |

### Phase 4: Event Execution

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 5.14 | **Session Scheduling** | Create sessions with: title, date/time, room/virtual link, chair, presenters. Drag-and-drop schedule builder. Multi-track support. | Built |
| 5.15 | **QR Attendance** | Generate unique QR codes per attendee. Scan at venue entry for check-in. Real-time attendance dashboard. | Built |
| 5.16 | **Virtual Attendance** | For hybrid conferences: generate and manage virtual attendance links. Track online participant engagement. | Built |
| 5.17 | **Certificate Generation** | Auto-generate certificates (presentation, participation, reviewer) with conference branding. QR code on certificate for verification. | Built |
| 5.18 | **Camera-Ready Submission** | After acceptance, authors submit final (camera-ready) version. Admin reviews formatting compliance before proceedings inclusion. | Built |

### Phase 5: Post-Conference

| # | Feature | What It Does |
|---|---------|-------------|
| 5.19 | **Proceedings Generation** | Compile all accepted papers into conference proceedings PDF with table of contents, author index, and ISBN. |
| 5.20 | **Feedback Collection** | Send post-conference survey to attendees. Collect ratings on sessions, speakers, venue, food. Aggregate results for reporting. |
| 5.21 | **Financial Reconciliation** | Summary report: total revenue, gateway fees, refunds, net income. Exportable for accounting. |

---

## Module 6: Conference Registration Flow

**Owner:** Public Users (Attendees)  
**Purpose:** The public-facing experience for attendees registering for a conference -- from landing page to payment confirmation.

### Phase 1: Pre-Registration

| # | Feature | What It Does |
|---|---------|-------------|
| 6.1 | **Conference Landing Page** | Public page showing: conference name, dates, venue, call for papers, registration fees, important dates, committee members, contact info. SEO-optimized. |
| 6.2 | **Account Creation** | New users sign up with email + OTP verification. Existing users log in. Account is required before starting registration. |
| 6.3 | **Conference Discovery** | If an org has multiple conferences, user sees a list/grid of upcoming conferences they can register for. |

### Phase 2: Registration Wizard (PARTIALLY BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 6.4 | **Step 1: Personal Information** | Full name, email (pre-filled if logged in), phone with country code, affiliation (university/company), designation. WhatsApp number option. | Partially Built |
| 6.5 | **Step 2: Participation Type** | Choose: In-Person or Virtual. Venue details shown for in-person; virtual platform info shown for online. | Built |
| 6.6 | **Step 3: Presentation Type** | Choose: Listener (attending only) or Presenter/Speaker (presenting a paper). If presenter, link to their submitted paper. | Built |
| 6.7 | **Step 4: Category Selection** | Choose registration category (Author, Student, Industry, etc.). Fee displayed based on category + early/regular/late period. | Built |
| 6.8 | **Step 5: Group Participants** | Option to register additional participants (co-authors, colleagues). Add name + email for each. Group discount applied if configured. | Built |
| 6.9 | **Step 6: Payment** | Select payment method (Razorpay, Stripe, PayPal, bank transfer). Apply promo code if available. See itemized fee breakdown. Complete payment. | Built |

### Phase 3: Post-Registration

| # | Feature | What It Does |
|---|---------|-------------|
| 6.10 | **Confirmation Email** | Automated email with: registration ID, QR code for check-in, payment receipt, conference details, calendar invite (.ics file). |
| 6.11 | **Registration Dashboard** | Registered user sees: their registration status, payment status, presentation slot (if speaker), certificate download (post-event). |
| 6.12 | **Amendment/Cancellation** | User can request changes (e.g., switch from in-person to virtual) or cancel. Refund policy enforced automatically based on days before event. |

---

## Module 7: Sales Module

**Owner:** Sales Team  
**Purpose:** Tools for the IFERP sales team to drive registrations, manage leads, and communicate with potential attendees and partners.

### Phase 1: Lead Management

| # | Feature | What It Does |
|---|---------|-------------|
| 7.1 | **Lead Dashboard** | Sales team sees all leads: name, email, phone, source (website, referral, data import), status (new, contacted, interested, registered, lost), assigned salesperson. |
| 7.2 | **Lead Import** | Import leads from CSV or external databases (data sources). Deduplicate against existing contacts. Auto-assign to sales team members based on region/conference. |
| 7.3 | **Lead Scoring** | Automatic scoring based on: engagement (opened emails, clicked links), profile completeness, past conference attendance. High-score leads prioritized in the dashboard. |
| 7.4 | **Lead Status Pipeline** | Visual pipeline (Kanban-style): New > Contacted > Interested > Negotiating > Registered > Lost. Drag leads between stages. |

### Phase 2: Communication Tools (PARTIALLY BUILT)

| # | Feature | What It Does | Status |
|---|---------|-------------|--------|
| 7.5 | **Email Outreach** | Sales team sends personalized emails to leads. Templates for: conference invitation, follow-up, special offer, deadline reminder. Track opens/clicks. | Built |
| 7.6 | **WhatsApp Outreach** | Send WhatsApp messages to leads via MSG91 integration. Template messages for initial contact; free-form messages for ongoing conversations. | Built |
| 7.7 | **Newsletter Campaigns** | Sales team creates and sends newsletter campaigns to contact groups. HTML editor, scheduling, spam score check, analytics. | Built |
| 7.8 | **Bulk Broadcast** | Send WhatsApp template messages to a large contact list (e.g., all leads for a specific conference). Track delivery, read receipts. | Built |

### Phase 3: Sales Analytics

| # | Feature | What It Does |
|---|---------|-------------|
| 7.9 | **Conversion Funnel** | Visualize: Total Leads > Contacted > Interested > Registered. Conversion rate at each stage. Filter by conference, salesperson, time period. |
| 7.10 | **Salesperson Performance** | Per-salesperson metrics: leads assigned, contacts made, conversions, revenue generated. Leaderboard view. |
| 7.11 | **Revenue Tracking** | Total registration revenue attributed to sales team efforts. Breakdown by conference, category, payment method. |
| 7.12 | **Activity Log** | Timeline of all sales activities: emails sent, calls made, WhatsApp messages, status changes. Per-lead and per-salesperson views. |

### Phase 4: Sales Automation

| # | Feature | What It Does |
|---|---------|-------------|
| 7.13 | **Auto Follow-Up Sequences** | Define a sequence: Day 0 = intro email, Day 3 = WhatsApp message, Day 7 = follow-up email, Day 14 = final reminder. Auto-triggered when a lead enters a stage. |
| 7.14 | **Deadline-Based Campaigns** | Auto-send "early bird ending" reminders 7/3/1 days before deadline. Auto-switch pricing tier on deadline date. |
| 7.15 | **Re-engagement Campaigns** | Auto-identify inactive leads (no response in 30+ days). Send re-engagement email/WhatsApp with a special incentive. |

---

## Module 8: Campus Partner Program (for IFERP)

**Owner:** Campus Partner Admin / IFERP Admin  
**Purpose:** Manage institutional partnerships where universities/colleges subscribe to IFERP's Campus Partner program for research collaboration, faculty development, and student engagement benefits.

### Phase 1: Partnership Application and Onboarding

| # | Feature | What It Does |
|---|---------|-------------|
| 8.1 | **Application Portal** | Institutions submit a partnership application: institution name, type (university, college, research institute), location, contact person, area of interest, number of faculty/students. |
| 8.2 | **Application Review Dashboard** | IFERP Admin reviews applications: approve, reject, or request more info. See applicant details, auto-scored eligibility based on criteria. |
| 8.3 | **Tier Selection** | Approved institutions choose a subscription tier. Each tier has different benefits and pricing: |
|   | - **Spark** | Entry-level: basic conference discounts, access to webinars, limited plagiarism checks. Lowest price. |
|   | - **Rise** | Mid-level: everything in Spark + faculty development programs, student mentorship, co-hosting small events. |
|   | - **Excel** | Advanced: everything in Rise + priority conference slots, dedicated account manager, research collaboration matching. |
|   | - **Global** | Premium: everything in Excel + international conference access, global research network, unlimited plagiarism checks, co-branded events. |
| 8.4 | **Regional Pricing** | Three pricing zones based on geography. Zone 1 (high-income countries): full price. Zone 2 (middle-income): 30% discount. Zone 3 (low-income): 50% discount. Auto-detected from institution country. |
| 8.5 | **Onboarding Wizard** | After approval, partner institution Admin goes through setup: upload logo, add department details, invite initial faculty members, configure notification preferences. |

### Phase 2: Faculty and Student Management

| # | Feature | What It Does |
|---|---------|-------------|
| 8.6 | **Faculty Directory** | Campus Partner Admin adds faculty members: name, email, department, designation, research areas, publications. Faculty receive invitation emails to create their accounts. |
| 8.7 | **Faculty Profile Pages** | Each faculty member has a profile: bio, research interests, publications list, courses taught, conference participations. Visible within the partner dashboard. |
| 8.8 | **Student Directory** | Add students: name, email, program (UG/PG/PhD), department, research interests, supervisor (linked to a faculty member). Students receive invitation emails. |
| 8.9 | **Student Profile Pages** | Student profile: academic program, research area, publications, attended events, certificates earned, resume link. |
| 8.10 | **Bulk Import** | Upload a CSV of faculty or students (name, email, department, designation) to onboard an entire department at once. System validates and deduplicates. |

### Phase 3: Benefits and Activity Tracking

| # | Feature | What It Does |
|---|---------|-------------|
| 8.11 | **Benefit Catalog** | Display all benefits for the partner's tier: conference discounts (X% off registration), free plagiarism checks (N per year), workshop seats (N per year), publication support slots, etc. |
| 8.12 | **Benefit Usage Tracker** | Dashboard showing: benefits used vs. allocated. E.g., "Plagiarism Checks: 15/50 used", "Conference Discounts: 3/10 redeemed". Progress bars and alerts when nearing limits. |
| 8.13 | **Automated Benefit Redemption** | When a partner faculty/student registers for a conference, the system auto-applies the partnership discount. No manual coupon codes needed -- identified by their linked institution. |
| 8.14 | **Activity Plan** | Campus Partner Admin creates an annual activity plan: planned conferences, workshops, publications. Track actual vs. planned. Quarterly review reports. |
| 8.15 | **Event Registration** | Faculty/students can register for IFERP events (conferences, workshops, IFDP programs) directly from the partner dashboard. Partnership discounts auto-applied. |

### Phase 4: Research and Publications

| # | Feature | What It Does |
|---|---------|-------------|
| 8.16 | **Publication Submissions** | Faculty/students submit research publications through the partner portal. Tagged with SDG alignment (UN Sustainable Development Goals). Routed to IFERP for journal/proceedings consideration. |
| 8.17 | **SDG Tracking Dashboard** | Visual dashboard showing the institution's research output mapped to 17 UN SDGs. Charts: publications per SDG, year-over-year trend, comparison with peer institutions. |
| 8.18 | **Research Collaboration Matching** | Faculty members set their research interests and "looking for collaboration" flag. System suggests matches: other faculty across IFERP's partner network with complementary expertise. Facilitates introductions. |
| 8.19 | **Co-Authored Publications** | Track papers co-authored between faculty from different partner institutions. Encourage cross-institutional research with bonus benefit credits. |

### Phase 5: Workshops and Development Programs

| # | Feature | What It Does |
|---|---------|-------------|
| 8.20 | **IFDP Workshop Registration** | International Faculty Development Program (IFDP) workshops: faculty browse available workshops, register (seats allocated from partnership benefits), receive joining instructions. |
| 8.21 | **OBE Workshop Management** | Outcome-Based Education (OBE) workshops: similar to IFDP. Track faculty attendance, completion certificates, impact assessment (faculty surveys 3 months after workshop). |
| 8.22 | **Workshop Calendar** | Partner dashboard shows all upcoming workshops (IFDP, OBE, webinars). Faculty can filter by topic, date, mode (online/in-person). Integrated with benefit allocation. |
| 8.23 | **Certificate Issuance** | Auto-generate workshop completion certificates with IFERP + institution co-branding. QR-verified. Added to faculty/student profile automatically. |

### Phase 6: Reporting and MoU Management

| # | Feature | What It Does |
|---|---------|-------------|
| 8.24 | **MoU Document Management** | Store the signed Memorandum of Understanding (MoU) between IFERP and the partner institution. Track MoU status: draft, sent for signing, active, expiring, renewed. Auto-remind 60/30 days before expiry. |
| 8.25 | **Annual Institutional Report** | Auto-generated yearly report for each partner institution covering: total publications, conference participations, workshop attendances, SDG contributions, benefits utilized, faculty/student growth. Downloadable as branded PDF. |
| 8.26 | **Partnership Health Score** | Composite score (0-100) based on: activity level, benefit utilization, publication output, event participation, renewal likelihood. IFERP Admin uses this to prioritize engagement efforts. |
| 8.27 | **Renewal Management** | 90 days before subscription expiry: auto-send renewal reminder to Campus Partner Admin. Show renewal options (same tier, upgrade, downgrade). Streamlined one-click renewal with payment. |

---

## Phasing Summary

| Phase | Timeline | Modules Covered | Key Milestone |
|-------|----------|----------------|---------------|
| **Phase 1** | Current | CMS (core), Admin Features, Partial RBAC, Communication Tools | Conference management fully operational |
| **Phase 2** | Next | Org Creation, RBAC Completion, Registration Flow, Sales Module (core) | Multi-tenant provisioning live, sales team equipped |
| **Phase 3** | Following | Client Package, Sales Automation, Campus Partner (Phases 1-3) | Partnership program launched, billing automated |
| **Phase 4** | Future | Campus Partner (Phases 4-6), Journal Management, Advanced Analytics | Full campus partner ecosystem, research collaboration live |

---

## Current Build Status

| Module | Status |
|--------|--------|
| Org Creation (SuperAdmin) | Not started |
| Org Client Package | Not started |
| Org Client Admin Features | 80% built (dashboard, users, settings, communication, analytics all live) |
| Org RBAC | 60% built (roles defined, route-level access built; custom roles, granular permissions pending) |
| CMS Module | 90% built (submission, review, sessions, certificates, registration all live; proceedings, feedback pending) |
| Conf. Registration Flow | 70% built (wizard steps built; landing page, post-registration features pending) |
| Sales Module | 40% built (email, WhatsApp, newsletters built; lead pipeline, analytics, automation pending) |
| Campus Partner for IFERP | 30% built (pages scaffolded, data models defined; core functionality pending) |

---

*This document should be reviewed and updated quarterly as features are delivered and priorities shift.*
