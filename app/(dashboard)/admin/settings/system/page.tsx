"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Shield, Globe, AlertCircle } from "lucide-react"

export default function SystemSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [securitySettings, setSecuritySettings] = useState({
    requireEmailVerification: true,
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    ssoEnabled: false,
    twoFactorRequired: false,
    ipWhitelist: "",
  })

  const [monitoringSettings, setMonitoringSettings] = useState({
    betterStackEnabled: false,
    sentryEnabled: false,
    status: "UNCONFIGURED",
  })

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }

    fetchSystemSettings()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchSystemSettings = async () => {
    try {
      const [secRes, monRes] = await Promise.all([
        fetch("/api/admin/system-settings/security"),
        fetch("/api/admin/system-settings/monitoring"),
      ])

      if (secRes.ok) {
        const settings = await secRes.json()
        setSecuritySettings(settings)
      }

      if (monRes.ok) {
        const settings = await monRes.json()
        setMonitoringSettings(settings)
      }
    } catch (error) {
      console.error("[v0] Error fetching system settings:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSecurity = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/system-settings/security", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(securitySettings),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to save security settings")
      }

      toast({
        title: "Success",
        description: "Security settings updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error saving security settings:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveMonitoring = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/system-settings/monitoring", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          betterStackEnabled: monitoringSettings.betterStackEnabled,
          sentryEnabled: monitoringSettings.sentryEnabled,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to save monitoring settings")
      }

      toast({
        title: "Success",
        description: "Monitoring settings updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error saving monitoring settings:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-8">Loading system settings...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">System Settings</h1>
        <p className="text-muted-foreground">Configure system-wide settings and security policies</p>
      </div>

      <Tabs defaultValue="security">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="security">
            <Shield className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="monitoring">
            <Globe className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Monitoring</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="security" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Configure authentication and security policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Require Email Verification</p>
                  <p className="text-sm text-muted-foreground">Users must verify email before accessing the system</p>
                </div>
                <Switch
                  checked={securitySettings.requireEmailVerification}
                  onCheckedChange={(checked) =>
                    setSecuritySettings({ ...securitySettings, requireEmailVerification: checked })
                  }
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Session Timeout (days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={90}
                    value={securitySettings.sessionTimeout}
                    onChange={(e) =>
                      setSecuritySettings({ ...securitySettings, sessionTimeout: Number.parseInt(e.target.value) })
                    }
                  />
                  <p className="text-xs text-muted-foreground">Days before requiring re-login</p>
                </div>
                <div className="space-y-2">
                  <Label>Max Login Attempts</Label>
                  <Input
                    type="number"
                    min={3}
                    max={10}
                    value={securitySettings.maxLoginAttempts}
                    onChange={(e) =>
                      setSecuritySettings({ ...securitySettings, maxLoginAttempts: Number.parseInt(e.target.value) })
                    }
                  />
                  <p className="text-xs text-muted-foreground">Attempts before account lockout</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Two-Factor Authentication Required</p>
                  <p className="text-sm text-muted-foreground">Enforce 2FA for all admin users</p>
                </div>
                <Switch
                  checked={securitySettings.twoFactorRequired}
                  onCheckedChange={(checked) =>
                    setSecuritySettings({ ...securitySettings, twoFactorRequired: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Single Sign-On (SSO)</p>
                  <p className="text-sm text-muted-foreground">Enable SSO authentication</p>
                </div>
                <Switch
                  checked={securitySettings.ssoEnabled}
                  onCheckedChange={(checked) => setSecuritySettings({ ...securitySettings, ssoEnabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label>IP Whitelist</Label>
                <Input
                  placeholder="Enter comma-separated IP addresses (optional)"
                  value={securitySettings.ipWhitelist || ""}
                  onChange={(e) => setSecuritySettings({ ...securitySettings, ipWhitelist: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">Leave empty to allow all IPs</p>
              </div>

              <Button onClick={handleSaveSecurity} disabled={saving}>
                {saving ? "Saving..." : "Save Security Settings"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Monitoring Integration</CardTitle>
              <CardDescription>Configure monitoring and error tracking services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Better Stack (Uptime Monitoring)</p>
                  <p className="text-sm text-muted-foreground">Monitor your infrastructure uptime and performance</p>
                </div>
                <Switch
                  checked={monitoringSettings.betterStackEnabled}
                  onCheckedChange={(checked) =>
                    setMonitoringSettings({ ...monitoringSettings, betterStackEnabled: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Sentry (Error Tracking)</p>
                  <p className="text-sm text-muted-foreground">Track and monitor application errors in real-time</p>
                </div>
                <Switch
                  checked={monitoringSettings.sentryEnabled}
                  onCheckedChange={(checked) =>
                    setMonitoringSettings({ ...monitoringSettings, sentryEnabled: checked })
                  }
                />
              </div>

              <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 flex gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-blue-900">Status</p>
                  <p className="text-sm text-blue-800">{monitoringSettings.status}</p>
                </div>
              </div>

              <Button onClick={handleSaveMonitoring} disabled={saving}>
                {saving ? "Saving..." : "Save Monitoring Settings"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
