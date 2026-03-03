"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, Copy, Check } from "lucide-react"
import { useState } from "react"

export function CredentialsDocument() {
  const [copied, setCopied] = useState(false)

  const handleDownload = () => {
    const content = generateDocumentContent()
    const blob = new Blob([content], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "conference-system-credentials.md"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleCopy = async () => {
    const content = generateDocumentContent()
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Credentials & Access Guide</h1>
          <p className="text-muted-foreground mt-2">Complete authentication documentation for all users and modules</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCopy} variant="outline">
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button onClick={handleDownload}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Primary Login URL (Unified Authentication)</CardTitle>
          <CardDescription>Main authentication endpoint for all users after Odoo-style implementation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-muted p-4 rounded-lg font-mono text-sm">https://[your-domain]/login</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Conference Management Demo Credentials</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4">Role</th>
                  <th className="text-left py-2 px-4">Email</th>
                  <th className="text-left py-2 px-4">Password</th>
                  <th className="text-left py-2 px-4">Dashboard Path</th>
                </tr>
              </thead>
              <tbody>
                {conferenceCredentials.map((cred, i) => (
                  <tr key={i} className="border-b">
                    <td className="py-2 px-4 font-medium">{cred.role}</td>
                    <td className="py-2 px-4 font-mono text-sm">{cred.email}</td>
                    <td className="py-2 px-4 font-mono text-sm">{cred.password}</td>
                    <td className="py-2 px-4 font-mono text-sm">{cred.path}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Platform Super Admin</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4">Role</th>
                  <th className="text-left py-2 px-4">Email</th>
                  <th className="text-left py-2 px-4">Password</th>
                  <th className="text-left py-2 px-4">Dashboard Path</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2 px-4 font-medium">Super Admin</td>
                  <td className="py-2 px-4 font-mono text-sm">superadmin@platform.com</td>
                  <td className="py-2 px-4 font-mono text-sm">super123</td>
                  <td className="py-2 px-4 font-mono text-sm">/super-admin</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Module-Specific Login URLs (Legacy Access)</CardTitle>
          <CardDescription>Alternative login endpoints for backward compatibility</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {legacyUrls.map((url, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">{url.title}</div>
                  <div className="font-mono text-sm text-muted-foreground mt-1">{url.url}</div>
                  <div className="text-sm text-muted-foreground mt-1">{url.description}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invitation-Based Access URLs</CardTitle>
          <CardDescription>Token-based invitation links sent via email</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {invitationUrls.map((url, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">{url.title}</div>
                  <div className="font-mono text-sm text-muted-foreground mt-1">{url.url}</div>
                  <div className="text-sm text-muted-foreground mt-1">{url.description}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Authentication Flow Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">For Conference Management Users</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>Visit /login</li>
                <li>Enter email and password</li>
                <li>Redirected based on role (Admin → /admin, Author → /dashboard, etc.)</li>
                <li>If multiple modules subscribed → See module switcher in header</li>
              </ol>
            </div>
            <div>
              <h4 className="font-medium mb-2">For Campus Partner Users</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>Visit /login (unified authentication)</li>
                <li>Enter email and password</li>
                <li>System detects module access via UserGroups</li>
                <li>Shows module dashboard with Campus Partner access</li>
              </ol>
            </div>
            <div>
              <h4 className="font-medium mb-2">For Invited Users (Faculty/Student/Reviewer)</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                <li>Receive invitation email with token link</li>
                <li>Click link to access invitation acceptance page</li>
                <li>Set password and complete profile</li>
                <li>Redirected to login page</li>
                <li>Login with created credentials</li>
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Special Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 bg-muted rounded-lg">
              <div className="font-medium">Password Reset Flow</div>
              <div className="text-sm text-muted-foreground mt-1">
                Visit /forgot-password → Enter email → Receive OTP → Visit /reset-password with OTP
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="font-medium">Demo Mode OTP</div>
              <div className="text-sm text-muted-foreground mt-1">
                Use <span className="font-mono">123456</span> for all OTP verifications in demo mode
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="font-medium">Module Switcher</div>
              <div className="text-sm text-muted-foreground mt-1">
                Users with multiple module access see a dropdown in the header to switch between modules
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const conferenceCredentials = [
  { role: "System Admin", email: "admin@iferp.org", password: "admin123", path: "/admin" },
  { role: "Event Manager", email: "eventmanager@iferp.org", password: "admin123", path: "/event-manager" },
  { role: "Editorial Board", email: "editorial@iferp.org", password: "admin123", path: "/editorial" },
  { role: "Reviewer", email: "reviewer@example.com", password: "reviewer123", path: "/reviewer" },
  { role: "Author", email: "author@example.com", password: "author123", path: "/dashboard" },
]

const legacyUrls = [
  {
    title: "Campus Partner Admin Login",
    url: "https://[your-domain]/campus-partner/login",
    description: "Institution administrator portal access",
  },
  {
    title: "Faculty Login",
    url: "https://[your-domain]/faculty/login",
    description: "Faculty member portal access",
  },
  {
    title: "Student Login",
    url: "https://[your-domain]/student/login",
    description: "Student portal access",
  },
]

const invitationUrls = [
  {
    title: "Reviewer Invitation",
    url: "https://[your-domain]/reviewer/invite/[TOKEN]",
    description: "Accept reviewer invitation and create account. Token sent via email by admin.",
  },
  {
    title: "Faculty Invitation",
    url: "https://[your-domain]/faculty/accept-invite/[TOKEN]",
    description: "Accept faculty invitation and create account. Token sent by campus partner admin.",
  },
  {
    title: "Student Invitation",
    url: "https://[your-domain]/student/accept-invite/[TOKEN]",
    description: "Accept student invitation and create account. Token sent by campus partner admin.",
  },
]

function generateDocumentContent(): string {
  return `# Conference Management System - Authentication Guide

## Primary Login URL (Unified Authentication)

**Main Login Portal:** https://[your-domain]/login

This is the primary authentication endpoint for all users after the Odoo-style implementation. Users authenticate here and access all subscribed modules.

---

## Demo Mode Credentials

### Conference Management System Users

| Role | Email | Password | Dashboard Path |
|------|-------|----------|----------------|
| System Admin | admin@iferp.org | admin123 | /admin |
| Event Manager | eventmanager@iferp.org | admin123 | /event-manager |
| Editorial Board | editorial@iferp.org | admin123 | /editorial |
| Reviewer | reviewer@example.com | reviewer123 | /reviewer |
| Author | author@example.com | author123 | /dashboard |

### Platform Super Admin

| Role | Email | Password | Dashboard Path |
|------|-------|----------|----------------|
| Super Admin | superadmin@platform.com | super123 | /super-admin |

---

## Module-Specific Login URLs (Legacy/Alternative Access)

### 1. Campus Partner Institution Admin
- **URL:** https://[your-domain]/campus-partner/login
- **Purpose:** Campus Partner institution administrator access

### 2. Faculty Members
- **URL:** https://[your-domain]/faculty/login
- **Purpose:** Faculty member portal access

### 3. Students
- **URL:** https://[your-domain]/student/login
- **Purpose:** Student portal access

---

## Invitation-Based Access URLs

### Reviewer Invitation
- **URL:** https://[your-domain]/reviewer/invite/[TOKEN]
- **Purpose:** Accept reviewer invitation and create account
- **Email:** Sent by admin to invited reviewers

### Faculty Invitation
- **URL:** https://[your-domain]/faculty/accept-invite/[TOKEN]
- **Purpose:** Accept faculty invitation and create account
- **Email:** Sent by campus partner admin

### Student Invitation
- **URL:** https://[your-domain]/student/accept-invite/[TOKEN]
- **Purpose:** Accept student invitation and create account
- **Email:** Sent by campus partner admin

---

## Authentication Flow Summary

### For Conference Management Users
1. Visit /login
2. Enter email and password
3. Redirected based on role:
   - Admin → /admin
   - Event Manager → /event-manager
   - Editorial → /editorial
   - Reviewer → /reviewer
   - Author → /dashboard
4. If multiple modules subscribed → See module switcher

### For Campus Partner Users (After Unified Implementation)
1. Visit /login (unified)
2. Enter email and password
3. System detects module access via UserGroups
4. Shows module dashboard with Campus Partner access

### For Invited Users (Faculty/Student/Reviewer)
1. Receive invitation email with token link
2. Click link to accept invitation page
3. Set password and complete profile
4. Redirected to login
5. Login with created credentials

---

## Quick Reference: Login by User Type

| USER TYPE | LOGIN URL | EMAIL |
|-----------|-----------|-------|
| Super Admin | /login | superadmin@platform.com |
| Org Admin (IFERP) | /login | admin@iferp.org |
| Event Manager | /login | eventmanager@iferp.org |
| Editorial Board | /login | editorial@iferp.org |
| Reviewer | /login | reviewer@example.com |
| Author | /login | author@example.com |
| Campus Partner | /login | [varies by institution] |
| Faculty | /login | [faculty@university.edu] |
| Student | /login | [student@university.edu] |

---

## Special Features

### Password Reset Flow
1. Visit /forgot-password
2. Enter email address
3. Receive OTP via email
4. Visit /reset-password with OTP
5. Set new password

### Demo Mode OTP
Use **123456** for all OTP verifications in demo mode.

### Module Access After Login
After logging in at /login, users see:

**If Admin with multiple modules:**
- /modules (Module Dashboard)
- Conference Management System
- Campus Partner Program

**Module Switcher (in header):**
Users can switch between subscribed modules using the dropdown in the top-right header.

---

## Super Admin Dashboard
- **URL:** /super-admin
- **Access:** Only superadmin@platform.com
- **Features:** Manage all organizations, billing, modules

## Organization Signup
- **URL:** /signup/organization
- **Purpose:** Create new organization account
- **Selects:** Primary modules during signup

## Campus Partner Application
- **URL:** /signup/campus-partner
- **Purpose:** Institution applies for campus partner program
- **Result:** Application submitted for approval

---

Generated: ${new Date().toISOString()}
Platform: Conference Management System with Multi-Module Architecture
`
}
