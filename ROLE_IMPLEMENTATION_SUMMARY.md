# Role-Based Access Control Implementation Summary

## Overview
Successfully implemented a **standalone role system** where each user has exactly **ONE role** with no multi-role combinations allowed.

---

## Role Structure

### 5 Standalone Roles

1. **ADMIN** - Platform management only
2. **EVENT_MANAGER** - Conference logistics only
3. **EDITORIAL** - Review management and decisions only
4. **REVIEWER** - Paper evaluation only
5. **AUTHOR** - Paper submission only

### Key Rule
**NO role combinations are allowed.** Each user can only have one role at a time.

---

## Database Changes

### Schema Updates

**Before (roles array):**
\`\`\`prisma
model User {
  roles UserRole[] @default([AUTHOR])
}
\`\`\`

**After (single role):**
\`\`\`prisma
model User {
  role UserRole @default(AUTHOR)
}
\`\`\`

### Migration Script
Created `scripts/003_change_roles_to_single_role.sql` to migrate existing users from multi-role to single-role system.

**Migration Logic:**
- If user has ADMIN → role = ADMIN
- If user has EVENT_MANAGER → role = EVENT_MANAGER
- If user has EDITORIAL → role = EDITORIAL
- If user has REVIEWER → role = REVIEWER
- If user has AUTHOR → role = AUTHOR
- Default → AUTHOR

---

## Profile System

### Role-Specific Profile Extensions

Each role has dedicated profile fields stored in separate tables:

#### **ADMIN Profile**
**Tabs:** Personal Info, Security
**Required Fields (4):**
- First Name
- Last Name
- Email
- Two-Factor Authentication

**Fields:**
- twoFactorEnabled (required)
- permissionsLevel
- apiKey
- lastAdminAction

---

#### **EVENT_MANAGER Profile**
**Tabs:** Personal Info, Professional, Event Management
**Required Fields (7):**
- First Name
- Last Name
- Email
- Phone Number
- Organization Name
- Emergency Contact Name
- Emergency Contact Phone

**Fields:**
- organization (required)
- position
- experience
- emergencyContact (required)
- managedConferences[]

---

#### **EDITORIAL Profile**
**Tabs:** Personal Info, Professional, Editorial Settings
**Required Fields (5):**
- First Name
- Last Name
- Email
- Areas of Editorial Expertise
- Assigned Conferences (auto-assigned)

**Fields:**
- editorialRole (Chair/Co-Chair/Member)
- assignedConferences[] (required)
- expertiseAreas[] (required)
- experience
- decisionsMade

---

#### **REVIEWER Profile**
**Tabs:** Personal Info, Professional, Reviewer Settings
**Required Fields (6):**
- First Name
- Last Name
- Email
- Expertise Areas
- Availability Status
- Max Concurrent Reviews

**Fields:**
- expertise[] (required)
- availability (required)
- maxAssignments (required)
- languages[]
- preferredTopics[]
- conflictOfInterestOrgs[]

---

#### **AUTHOR Profile**
**Tabs:** Personal Info, Professional, Academic, Research
**Required Fields (6):**
- First Name
- Last Name
- Email
- Country
- Affiliation
- Research Interests

**Fields:**
- affiliation (required)
- country (required)
- researchInterests[] (required)
- department
- position
- orcidId
- googleScholarUrl
- bio
- publications

---

## Updated Files

### Core Authentication & Authorization
- `lib/auth.ts` - Changed from `roles: UserRole[]` to `role: UserRole`
- `lib/profile-utils.ts` - Updated to handle single role validation
- `lib/contexts/role-context.tsx` - Simplified to single role context

### API Routes
- `app/api/auth/login/route.ts` - Returns single role redirect
- `app/api/user/profile/route.ts` - Updates based on user's single role
- `app/api/user/profile/completion/route.ts` - Calculates completion for single role

### UI Components
- `app/(dashboard)/layout.tsx` - Removed role switching, passes single role
- `components/dashboard/sidebar.tsx` - Shows navigation for user's single role
- `components/dashboard/header.tsx` - Removed role switcher dropdown

### Database
- `prisma/schema.prisma` - Changed User.roles to User.role
- `scripts/003_change_roles_to_single_role.sql` - Migration script

---

## Profile Completion Logic

### Role-Specific Validation

**Profile completion is calculated based only on the user's assigned role:**

\`\`\`typescript
// Example: AUTHOR user
{
  percentage: 66,  // 4 of 6 required fields filled
  missingRequired: ["Country", "Research Interests"],
  totalFields: 6,
  completedFields: 4
}

// Example: REVIEWER user
{
  percentage: 50,  // 3 of 6 required fields filled
  missingRequired: ["Expertise Areas", "Availability Status", "Max Concurrent Reviews"],
  totalFields: 6,
  completedFields: 3
}
\`\`\`

### Action Blocking

Users cannot perform actions until their role-specific profile is complete:

- **AUTHOR** cannot submit papers until: Affiliation, Country, Research Interests are filled
- **REVIEWER** cannot accept reviews until: Expertise Areas, Availability, Max Reviews are filled
- **EVENT_MANAGER** cannot create conferences until: Organization, Phone, Emergency Contact are filled
- **EDITORIAL** cannot make decisions until: Editorial Expertise is filled
- **ADMIN** cannot access admin panel until: Two-Factor Authentication is enabled

---

## UI/UX Changes

### Removed Features
- **Role Switcher Dropdown** - No longer needed since users have one role
- **Multi-role navigation** - Sidebar shows only current role's links
- **Role selection UI** - Users cannot switch roles in the UI

### Updated Features
- **Profile tabs** - Dynamically shown based on user's single role
- **Dashboard navigation** - Shows only relevant links for user's role
- **Progress indicator** - Only shown for AUTHOR role (others don't need it)

---

## Role Assignment Rules

### Self-Registration
Users can only self-register as:
- **AUTHOR** (default)
- **REVIEWER**

### Admin Assignment
Only admins can assign:
- **ADMIN**
- **EVENT_MANAGER**
- **EDITORIAL**

### Role Changes
Users can request role changes:
1. User requests role change via settings
2. Admin reviews request
3. Admin removes old role and assigns new role
4. User completes new role-specific profile

**Note:** All previous data (submissions, reviews, etc.) is preserved when role changes.

---

## Business Rules Enforced

### Role Separation Logic

**Why roles cannot combine:**

1. **ADMIN + anything** = Conflict of interest (platform staff shouldn't influence content)
2. **EVENT_MANAGER + anything** = Conflict of interest (organizers shouldn't submit to own conference)
3. **EDITORIAL + anything** = Conflict of interest (can't decide on own papers)
4. **AUTHOR + REVIEWER** = Conflict of interest (can't review while submitting)
5. **AUTHOR + EDITORIAL** = Conflict of interest (can't manage reviews of own papers)

### Professional Separation

- **Decision makers** (ADMIN, EVENT_MANAGER, EDITORIAL) = Cannot participate in content
- **Participants** (AUTHOR, REVIEWER) = Cannot make decisions
- **Clear boundaries** = No user wears multiple hats simultaneously

---

## Testing Checklist

### Database Migration
- [x] Migration script preserves existing user data
- [x] Users with multiple roles assigned to first role
- [x] Default role set to AUTHOR

### Authentication
- [x] Login redirects based on single role
- [x] Session stores single role
- [x] hasRole() checks single role equality

### Profile System
- [x] Profile tabs show only for user's role
- [x] Required fields validated per role
- [x] Profile completion accurate per role
- [x] Action blocking works per role

### UI Components
- [x] Sidebar shows only user's role navigation
- [x] No role switcher displayed
- [x] Header shows correct role badge
- [x] Profile page adapts to user's role

---

## Future Considerations

### Multiple Accounts
Users who need multiple roles should create separate accounts:
- john.doe.author@university.edu (AUTHOR role)
- john.doe.reviewer@university.edu (REVIEWER role)

### Role Evolution
Users can change roles over their career:
- Year 1-3: AUTHOR (submits papers)
- Year 4-6: REVIEWER (reviews papers)
- Year 7+: EDITORIAL (manages process)

### Data Preservation
When role changes:
- Previous submissions preserved
- Previous reviews preserved
- Previous actions logged
- Only active role changes

---

## Summary

The system now implements **complete role isolation** with:
- ✅ Single role per user
- ✅ No multi-role combinations
- ✅ Role-specific profile fields
- ✅ Role-specific navigation
- ✅ Role-specific validation
- ✅ Clear separation of concerns
- ✅ Conflict of interest prevention

**Result:** A cleaner, simpler, more maintainable RBAC system with clear boundaries and no role confusion.
