"use client"

import { useParams } from "next/navigation"
import { PLATFORM_ROLES, PLATFORM_PERMISSIONS, PLATFORM_ADMIN_USERS } from "@/lib/data/platform-roles"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeft, Save, Shield } from "lucide-react"
import Link from "next/link"

export default function RoleDetailsPage() {
  const params = useParams()
  const roleId = params.roleId as string

  const role = PLATFORM_ROLES.find((r) => r.id === roleId)

  if (!role) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <p className="text-lg text-muted-foreground">Role not found</p>
        <Link href="/super-admin/rbac">
          <Button variant="outline" className="mt-4 bg-transparent">
            Back to RBAC
          </Button>
        </Link>
      </div>
    )
  }

  const usersWithRole = PLATFORM_ADMIN_USERS.filter((u) => u.roleId === roleId)

  const permissionGroups = {
    Organizations: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("organizations.")),
    Subscriptions: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("subscriptions.")),
    Modules: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("modules.")),
    Settings: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("settings.")),
    Analytics: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("analytics.")),
    RBAC: Object.keys(PLATFORM_PERMISSIONS).filter((p) => p.startsWith("rbac.")),
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/super-admin/rbac">
          <Button variant="ghost" size="sm" className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to RBAC
          </Button>
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{role.name}</h1>
              {role.isSystem && <Badge variant="secondary">System Role</Badge>}
            </div>
            <p className="text-muted-foreground">{role.description}</p>
          </div>
          {!role.isSystem && (
            <Button className="gap-2">
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Stats */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Role Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Permissions</span>
                <span className="font-medium">{role.permissions.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Users with Role</span>
                <span className="font-medium">{usersWithRole.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">{new Date(role.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-semibold mb-4">Users with this Role</h3>
            <div className="space-y-2">
              {usersWithRole.length > 0 ? (
                usersWithRole.map((user) => (
                  <div key={user.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm font-medium">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    <Badge variant={user.isActive ? "default" : "secondary"} className="text-xs">
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No users assigned</p>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Permissions Matrix */}
        <Card className="lg:col-span-2 p-6">
          <h3 className="font-semibold mb-6">Permissions</h3>

          <div className="space-y-6">
            {Object.entries(permissionGroups).map(([group, permissions]) => (
              <div key={group}>
                <h4 className="font-medium mb-3 text-sm">{group}</h4>
                <div className="space-y-2 ml-4">
                  {permissions.map((permission) => {
                    const isChecked = role.permissions.includes(permission as any)
                    return (
                      <div key={permission} className="flex items-center gap-3">
                        <Checkbox id={permission} checked={isChecked} disabled={role.isSystem} />
                        <label
                          htmlFor={permission}
                          className={`text-sm cursor-pointer ${role.isSystem ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          {PLATFORM_PERMISSIONS[permission as keyof typeof PLATFORM_PERMISSIONS]}
                        </label>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {role.isSystem && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                This is a system role and cannot be modified. Permissions are fixed by the platform.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
