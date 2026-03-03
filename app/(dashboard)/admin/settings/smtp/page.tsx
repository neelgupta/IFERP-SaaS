"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Save,
  Eye,
  EyeOff,
  TestTube,
  CheckCircle2,
  XCircle,
  Loader2,
  Info,
  Mail,
  Server,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useRole } from "@/lib/contexts/role-context"

type ConnectionStatus = "untested" | "testing" | "connected" | "failed"

export default function SmtpSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("untested")
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const [settings, setSettings] = useState({
    smtpHost: "",
    smtpPort: "587",
    smtpUser: "",
    smtpPass: "",
    smtpSecure: false,
    fromEmail: "",
    fromName: "",
    isVerified: false,
  })

  const [hasNewPassword, setHasNewPassword] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }

    fetchSettings()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/admin/settings/smtp")
      if (response.ok) {
        const data = await response.json()
        if (data.settings) {
          setSettings({
            smtpHost: data.settings.smtpHost || "",
            smtpPort: String(data.settings.smtpPort || 587),
            smtpUser: data.settings.smtpUser || "",
            smtpPass: data.settings.hasPassword ? "••••••••" : "",
            smtpSecure: data.settings.smtpSecure || false,
            fromEmail: data.settings.fromEmail || "",
            fromName: data.settings.fromName || "",
            isVerified: data.settings.isVerified || false,
          })
          if (data.settings.isVerified) {
            setConnectionStatus("connected")
          }
        }
      }
    } catch (error) {
      console.error("[v0] Error fetching SMTP settings:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const response = await fetch("/api/admin/settings/smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          smtpPort: Number.parseInt(settings.smtpPort),
          smtpPass: hasNewPassword ? settings.smtpPass : undefined,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        if (data.passwordUpdated) {
          setHasNewPassword(false)
          setSettings((prev) => ({
            ...prev,
            smtpPass: "••••••••",
            isVerified: false,
          }))
          setConnectionStatus("untested")
        }

        toast({
          title: "Settings saved",
          description: data.passwordUpdated
            ? "SMTP settings saved. Please test the connection to verify."
            : "Your SMTP settings have been updated successfully.",
        })
      } else {
        throw new Error(data.error || "Failed to save settings")
      }
    } catch (error) {
      console.error("[v0] Save error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestConnection = async () => {
    if (hasNewPassword) {
      toast({
        title: "Save Required",
        description: "Please save your settings before testing the connection.",
        variant: "destructive",
      })
      return
    }

    setConnectionStatus("testing")
    setConnectionError(null)

    try {
      const response = await fetch("/api/admin/settings/smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setConnectionStatus("connected")
        setConnectionError(null)
        setSettings((prev) => ({ ...prev, isVerified: true }))
        toast({
          title: "Connection successful",
          description: data.message || "SMTP server connection verified successfully.",
        })
      } else {
        setConnectionStatus("failed")
        const errorMsg = data.error || "Could not connect to the SMTP server."
        setConnectionError(errorMsg)
        setSettings((prev) => ({ ...prev, isVerified: false }))
        toast({
          title: "Connection failed",
          description: errorMsg,
          variant: "destructive",
        })
      }
    } catch (error) {
      setConnectionStatus("failed")
      const errorMsg = "Network error. Please check your connection."
      setConnectionError(errorMsg)
      toast({
        title: "Connection failed",
        description: errorMsg,
        variant: "destructive",
      })
    }
  }

  const handleSendTestEmail = async () => {
    if (connectionStatus !== "connected") {
      toast({
        title: "Test Connection First",
        description: "Please test and verify the SMTP connection before sending a test email.",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch("/api/admin/settings/smtp/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Test email sent",
          description: `A test email was sent to ${data.sentTo}. Please check your inbox.`,
        })
      } else {
        toast({
          title: "Failed to send test email",
          description: data.error || "Could not send test email.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send test email. Please try again.",
        variant: "destructive",
      })
    }
  }

  const getConnectionBadge = () => {
    switch (connectionStatus) {
      case "testing":
        return (
          <Badge variant="secondary">
            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            Testing
          </Badge>
        )
      case "connected":
        return (
          <Badge variant="default" className="bg-green-500 hover:bg-green-600">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Connected
          </Badge>
        )
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="mr-1 h-3 w-3" />
            Failed
          </Badge>
        )
      default:
        return <Badge variant="outline">Not Tested</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">SMTP Settings</h1>
          <p className="text-muted-foreground">
            Configure SMTP for authentication emails, OTP codes, and team invitations
          </p>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Purpose:</strong> SMTP is used for sending authentication emails (OTP codes), password resets, and
          team member invitations. For bulk email campaigns (Messaging App & Newsletter), configure SendGrid in their
          respective settings pages.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Server Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-5 w-5 text-primary" />
                <CardTitle>Server Configuration</CardTitle>
              </div>
              {getConnectionBadge()}
            </div>
            <CardDescription>Configure your SMTP server connection details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smtpHost">SMTP Host</Label>
                <Input
                  id="smtpHost"
                  placeholder="smtp.example.com"
                  value={settings.smtpHost}
                  onChange={(e) => {
                    setSettings({ ...settings, smtpHost: e.target.value })
                    setConnectionStatus("untested")
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtpPort">Port</Label>
                <Select
                  value={settings.smtpPort}
                  onValueChange={(value) => {
                    setSettings({
                      ...settings,
                      smtpPort: value,
                      smtpSecure: value === "465",
                    })
                    setConnectionStatus("untested")
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="587">587 (STARTTLS - Recommended)</SelectItem>
                    <SelectItem value="465">465 (SSL/TLS)</SelectItem>
                    <SelectItem value="25">25 (Unencrypted - Not Recommended)</SelectItem>
                    <SelectItem value="2525">2525 (Alternative)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="smtpUser">Username</Label>
                <Input
                  id="smtpUser"
                  placeholder="username or email"
                  value={settings.smtpUser}
                  onChange={(e) => {
                    setSettings({ ...settings, smtpUser: e.target.value })
                    setConnectionStatus("untested")
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="smtpPass">Password</Label>
                <div className="relative">
                  <Input
                    id="smtpPass"
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      settings.smtpPass === "••••••••" ? "Enter new password to change" : "Password or App Password"
                    }
                    value={
                      hasNewPassword ? settings.smtpPass : settings.smtpPass === "••••••••" ? "" : settings.smtpPass
                    }
                    onChange={(e) => {
                      setSettings({ ...settings, smtpPass: e.target.value })
                      setHasNewPassword(true)
                      setConnectionStatus("untested")
                    }}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {settings.smtpPass === "••••••••" && !hasNewPassword && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    Password is securely stored
                  </p>
                )}
                {hasNewPassword && (
                  <p className="text-xs text-amber-600">
                    New password entered. Click "Save Changes" to store it securely.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="smtpSecure" className="font-medium">
                  Use SSL/TLS
                </Label>
                <p className="text-xs text-muted-foreground">Enable for port 465, disable for port 587 (STARTTLS)</p>
              </div>
              <Switch
                id="smtpSecure"
                checked={settings.smtpSecure}
                onCheckedChange={(checked) => {
                  setSettings({ ...settings, smtpSecure: checked })
                  setConnectionStatus("untested")
                }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={handleTestConnection}
                disabled={connectionStatus === "testing" || !settings.smtpHost || !settings.smtpUser}
              >
                {connectionStatus === "testing" ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <TestTube className="h-4 w-4 mr-2" />
                )}
                Test Connection
              </Button>
              {connectionStatus === "connected" && (
                <Button variant="outline" onClick={handleSendTestEmail}>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Test Email
                </Button>
              )}
            </div>

            {connectionStatus === "failed" && connectionError && (
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>{connectionError}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Sender Information */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              <CardTitle>Sender Information</CardTitle>
            </div>
            <CardDescription>Configure the default sender details for outgoing emails</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email Address</Label>
              <Input
                id="fromEmail"
                type="email"
                placeholder="noreply@yourdomain.com"
                value={settings.fromEmail}
                onChange={(e) => setSettings({ ...settings, fromEmail: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                This email address will appear in the "From" field of sent emails
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fromName">From Name</Label>
              <Input
                id="fromName"
                placeholder="Your Organization Name"
                value={settings.fromName}
                onChange={(e) => setSettings({ ...settings, fromName: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">The display name that appears alongside the email address</p>
            </div>

            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                <strong>Tip:</strong> Use a verified email address from your domain to improve deliverability and avoid
                spam filters.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* Usage Information */}
      <Card>
        <CardHeader>
          <CardTitle>Email Configuration Overview</CardTitle>
          <CardDescription>How different email providers are used in the system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-4 bg-green-50 border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 rounded-md bg-green-500 text-white">
                  <Mail className="h-4 w-4" />
                </div>
                <h4 className="font-semibold text-green-900">SMTP (This Page)</h4>
              </div>
              <ul className="text-sm text-green-800 space-y-1">
                <li>• Authentication OTP codes</li>
                <li>• Password reset emails</li>
                <li>• Team member invitations</li>
                <li>• System notifications</li>
              </ul>
            </div>

            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 rounded-md bg-primary text-primary-foreground">
                  <Mail className="h-4 w-4" />
                </div>
                <h4 className="font-semibold">Messaging App SendGrid</h4>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Paper communications</li>
                <li>• Inbound email parsing</li>
                <li>• Reply tracking</li>
              </ul>
              <Button
                variant="link"
                className="px-0 h-auto mt-2"
                onClick={() => router.push("/admin/messaging/settings")}
              >
                Configure in Messaging Settings →
              </Button>
            </div>

            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 rounded-md bg-primary text-primary-foreground">
                  <Mail className="h-4 w-4" />
                </div>
                <h4 className="font-semibold">Newsletter SendGrid</h4>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Bulk email campaigns</li>
                <li>• Subscriber management</li>
                <li>• Open/click tracking</li>
              </ul>
              <Button
                variant="link"
                className="px-0 h-auto mt-2"
                onClick={() => router.push("/admin/newsletters/settings")}
              >
                Configure in Newsletter Settings →
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
