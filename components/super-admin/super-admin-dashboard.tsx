"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, Calendar, FileText, Globe, AlertCircle } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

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

export function SuperAdminDashboard({ organizations }: { organizations: Organization[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<string>("all")

  const filteredOrgs = organizations.filter((org) => {
    if (filter === "all") return true
    return org.status === filter
  })

  const whiteLabelStats = {
    withCustomDomain: organizations.filter((o) => o.primaryDomain).length,
    subdomainOnly: organizations.filter((o) => !o.primaryDomain).length,
  }

  const handleSuspend = async (orgId: string) => {
    if (!confirm("Are you sure you want to suspend this organization?")) return

    try {
      await fetch(`/api/super-admin/organizations/${orgId}/suspend`, {
        method: "POST",
      })
      window.location.reload()
    } catch (error) {
      console.error("Failed to suspend organization:", error)
    }
  }

  const handleActivate = async (orgId: string) => {
    try {
      await fetch(`/api/super-admin/organizations/${orgId}/activate`, {
        method: "POST",
      })
      window.location.reload()
    } catch (error) {
      console.error("Failed to activate organization:", error)
    }
  }

  return (
    <div>
      {/* White-Label Adoption Card */}
      <Card className="p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">White-Label Adoption</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Custom Domain Active</p>
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">{whiteLabelStats.withCustomDomain}</span>
              <span className="text-sm text-muted-foreground">
                (
                {organizations.length > 0
                  ? ((whiteLabelStats.withCustomDomain / organizations.length) * 100).toFixed(0)
                  : 0}
                %)
              </span>
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">Subdomain Only</p>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              <span className="text-2xl font-bold">{whiteLabelStats.subdomainOnly}</span>
              <span className="text-sm text-muted-foreground">
                (
                {organizations.length > 0
                  ? ((whiteLabelStats.subdomainOnly / organizations.length) * 100).toFixed(0)
                  : 0}
                %)
              </span>
            </div>
          </div>
          <div className="flex items-center">
            <Button asChild variant="outline">
              <a href="/super-admin/domains">View Domain Management →</a>
            </Button>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        <Button variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>
          All
        </Button>
        <Button variant={filter === "ACTIVE" ? "default" : "outline"} onClick={() => setFilter("ACTIVE")}>
          Active
        </Button>
        <Button variant={filter === "TRIAL" ? "default" : "outline"} onClick={() => setFilter("TRIAL")}>
          Trial
        </Button>
        <Button variant={filter === "SUSPENDED" ? "default" : "outline"} onClick={() => setFilter("SUSPENDED")}>
          Suspended
        </Button>
      </div>

      {/* Organizations List */}
      <div className="space-y-4">
        {filteredOrgs.map((org) => (
          <Card key={org.id} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">{org.brandName}</h3>
                  <Badge variant={org.status === "ACTIVE" ? "default" : "secondary"}>{org.status}</Badge>
                  <Badge variant="outline">{org.subscriptionPlan}</Badge>
                  {org.primaryDomain && (
                    <Badge variant="default" className="gap-1 bg-green-600">
                      <Globe className="h-3 w-3" />
                      Custom Domain
                    </Badge>
                  )}
                </div>

                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>
                    <span className="font-medium">Domain:</span> {org.subdomain}
                    {org.primaryDomain && ` → ${org.primaryDomain}`}
                  </p>
                  <p>
                    <span className="font-medium">Created:</span>{" "}
                    {formatDistanceToNow(new Date(org.createdAt), { addSuffix: true })}
                  </p>
                  {org.trialEndsAt && (
                    <p>
                      <span className="font-medium">Trial ends:</span>{" "}
                      {formatDistanceToNow(new Date(org.trialEndsAt), { addSuffix: true })}
                    </p>
                  )}
                </div>

                <div className="flex gap-6 mt-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4" />
                    <span>{org._count.users} users</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4" />
                    <span>{org._count.conferences} conferences</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <FileText className="h-4 w-4" />
                    <span>{org._count.submissions} submissions</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                {org.status === "SUSPENDED" ? (
                  <Button size="sm" onClick={() => handleActivate(org.id)}>
                    Activate
                  </Button>
                ) : (
                  <Button size="sm" variant="destructive" onClick={() => handleSuspend(org.id)}>
                    Suspend
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
