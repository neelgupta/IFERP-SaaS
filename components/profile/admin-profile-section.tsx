"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Shield, Building, Key, Users, Settings, Database, Save, Check } from "lucide-react"
import { useState } from "react"

interface AdminProfileSectionProps {
  onSave: () => void
  isLoading: boolean
  saveSuccess: boolean
  isSuperAdmin?: boolean
}

export function AdminProfileSection({
  onSave,
  isLoading,
  saveSuccess,
  isSuperAdmin = false,
}: AdminProfileSectionProps) {
  const [formData, setFormData] = useState({
    adminTitle: "",
    department: "",
  })

  // Read-only permissions display
  const permissions = isSuperAdmin
    ? [
        { name: "User Management", granted: true },
        { name: "Conference Management", granted: true },
        { name: "System Settings", granted: true },
        { name: "Billing & Payments", granted: true },
        { name: "Audit Logs", granted: true },
        { name: "Multi-Organization Access", granted: true },
        { name: "Platform Configuration", granted: true },
      ]
    : [
        { name: "User Management", granted: true },
        { name: "Conference Management", granted: true },
        { name: "System Settings", granted: true },
        { name: "Billing & Payments", granted: false },
        { name: "Audit Logs", granted: true },
      ]

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">{isSuperAdmin ? "Super Admin" : "Admin"} Profile</h3>
        {isSuperAdmin && <Badge variant="destructive">Super Admin</Badge>}
      </div>

      <div className="space-y-6">
        {/* Admin Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="adminTitle">Admin Title</Label>
            <Input
              id="adminTitle"
              value={formData.adminTitle}
              onChange={(e) => setFormData({ ...formData, adminTitle: e.target.value })}
              placeholder="e.g., System Administrator"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="e.g., IT Administration"
            />
          </div>
        </div>

        {/* Permissions (Read-only) */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            Permissions
          </Label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {permissions.map((perm) => (
              <div
                key={perm.name}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  perm.granted ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"
                }`}
              >
                <span className={perm.granted ? "text-green-800" : "text-gray-500"}>{perm.name}</span>
                <Badge variant={perm.granted ? "default" : "secondary"} className="text-xs">
                  {perm.granted ? "Granted" : "Not Available"}
                </Badge>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Contact Super Admin to modify permissions</p>
        </div>

        {/* Quick Access */}
        <div className="space-y-3">
          <Label>Quick Access</Label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button variant="outline" className="h-auto py-3 flex-col gap-1 bg-transparent">
              <Users className="h-5 w-5" />
              <span className="text-xs">Users</span>
            </Button>
            <Button variant="outline" className="h-auto py-3 flex-col gap-1 bg-transparent">
              <Settings className="h-5 w-5" />
              <span className="text-xs">Settings</span>
            </Button>
            <Button variant="outline" className="h-auto py-3 flex-col gap-1 bg-transparent">
              <Database className="h-5 w-5" />
              <span className="text-xs">Audit Logs</span>
            </Button>
            <Button variant="outline" className="h-auto py-3 flex-col gap-1 bg-transparent">
              <Building className="h-5 w-5" />
              <span className="text-xs">Organization</span>
            </Button>
          </div>
        </div>

        {/* Security Notice */}
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h4 className="font-medium text-yellow-800 mb-2">Security Reminder</h4>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• All admin actions are logged in the audit trail</li>
            <li>• Use strong passwords and enable 2FA</li>
            <li>• Review user access permissions regularly</li>
            <li>• Report suspicious activity immediately</li>
          </ul>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={onSave} disabled={isLoading}>
          {isLoading ? (
            <span>Saving...</span>
          ) : saveSuccess ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </Card>
  )
}
