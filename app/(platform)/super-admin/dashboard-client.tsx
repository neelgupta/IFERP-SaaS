"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { SuperAdminDashboard } from "@/components/super-admin/super-admin-dashboard"

interface Organization {
  id: string
  brandName: string
  subdomain: string
  primaryDomain: string | null
  status: string
  subscriptionPlan: string
  trialEndsAt: Date | null
  subscriptionEndsAt: Date | null
  createdAt: Date
  _count: {
    users: number
    conferences: number
    submissions: number
  }
}

interface SuperAdminDashboardClientProps {
  organizations: Organization[]
  stats: {
    total: number
    active: number
    trial: number
    suspended: number
    totalUsers: number
    totalConferences: number
  }
}

export function SuperAdminDashboardClient({ organizations, stats }: SuperAdminDashboardClientProps) {
  const router = useRouter()

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">SaaS Platform Administration</h1>
          <p className="text-muted-foreground">Manage all SaaS client organizations from this central dashboard</p>
        </div>
        <Button onClick={() => router.push("/super-admin/organizations/create")}>
          <Plus className="h-4 w-4 mr-2" />
          Create Organization
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-8">
        <div className="rounded-lg border bg-card p-6">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-sm text-muted-foreground">Total Organizations</div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          <div className="text-sm text-muted-foreground">Active</div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-2xl font-bold text-blue-600">{stats.trial}</div>
          <div className="text-sm text-muted-foreground">On Trial</div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-2xl font-bold text-red-600">{stats.suspended}</div>
          <div className="text-sm text-muted-foreground">Suspended</div>
        </div>
        <div className="rounded-lg border bg-card p-6">
          <div className="text-2xl font-bold">{stats.totalUsers}</div>
          <div className="text-sm text-muted-foreground">Total Users</div>
        </div>
      </div>

      {organizations.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/20">
          <h3 className="text-lg font-semibold mb-2">No Organizations Yet</h3>
          <p className="text-muted-foreground mb-4">Create your first organization to get started</p>
          <Button onClick={() => router.push("/super-admin/organizations/create")}>
            <Plus className="h-4 w-4 mr-2" />
            Create Organization
          </Button>
        </div>
      ) : (
        <SuperAdminDashboard organizations={organizations} />
      )}
    </div>
  )
}
