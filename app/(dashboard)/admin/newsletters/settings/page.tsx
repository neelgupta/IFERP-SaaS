"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Save,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Loader2,
  Mail,
  Shield,
  Key,
  TestTube,
  ExternalLink,
  Info,
  AlertCircle,
  Lock,
  ShieldCheck,
  Server,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRole } from "@/lib/contexts/role-context"
import { useToast } from "@/hooks/use-toast"

type ConnectionStatus = "untested" | "testing" | "connected" | "failed"

export default function NewsletterSettingsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { activeRole, setActiveRole, userRoles } = useRole()

  const [settings, setSettings] = useState({
    // SMTP
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPass: "",
    smtpPassLastFour: "",
    smtpSecure: false,
    smtpVerified: false,
    // Mail-tester
    mailTesterApiKey: "",
    mailTesterApiKeyLastFour: "",
    // Default sender
    defaultFromEmail: "noreply@iferp.org",
    defaultFromName: "IFERP Conference Team",
    defaultReplyTo: "noreply@iferp.org",
    // Tracking
    enableOpenTracking: true,
    enableClickTracking: true,
    enableUnsubscribeTracking: true,
    // Limits
    dailySendLimit: 10000,
    monthlySendLimit: 100000,
    currentDailySent: 0,
    currentMonthlySent: 0,
  })

  const [hasNewSmtpPass, setHasNewSmtpPass] = useState(false)
  const [hasNewMailTesterKey, setHasNewMailTesterKey] = useState(false)

  const [showPasswords, setShowPasswords] = useState({
    smtp: false,
    mailTester: false,
  })

  const isSalesTeamMember = activeRole === "SALES_TEAM"

  const [smtpStatus, setSmtpStatus] = useState<ConnectionStatus>("untested")
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN" && activeRole !== "SALES_TEAM") {
      setActiveRole("ADMIN")
    }
    fetchSettings()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/admin/newsletter/settings")
      if (response.ok) {
        const data = await response.json()
        setSettings((prev) => ({ ...prev, ...data.settings }))
        if (data.settings.smtpVerified) {
          setSmtpStatus("connected")
        }
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const response = await fetch("/api/admin/newsletter/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          smtpPass: hasNewSmtpPass ? settings.smtpPass : undefined,
          mailTesterApiKey: hasNewMailTesterKey ? settings.mailTesterApiKey : undefined,
        }),
      })

      if (response.ok) {
        const data = await response.json()

        if (data.smtpPassUpdated) {
          setHasNewSmtpPass(false)
          setSettings((prev) => ({
            ...prev,
            smtpPass: "",
            smtpPassLastFour: settings.smtpPass.slice(-4),
            smtpVerified: false,
          }))
          setSmtpStatus("untested")
        }

        if (data.mailTesterKeyUpdated) {
          setHasNewMailTesterKey(false)
          setSettings((prev) => ({
            ...prev,
            mailTesterApiKey: "",
            mailTesterApiKeyLastFour: settings.mailTesterApiKey.slice(-4),
          }))
        }

        toast({
          title: "Settings saved",
          description:
            data.smtpPassUpdated || data.mailTesterKeyUpdated
              ? "Settings saved. Please test the connection to verify your SMTP credentials."
              : "Your newsletter settings have been updated successfully.",
        })
      } else {
        throw new Error("Failed to save")
      }
    } catch (error) {
      console.error("Failed to save settings:", error)
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestSmtp = async () => {
    if (hasNewSmtpPass) {
      toast({
        title: "Save Required",
        description: "Please save your settings before testing the connection.",
        variant: "destructive",
      })
      return
    }

    if (!settings.smtpHost || !settings.smtpUser) {
      toast({
        title: "SMTP Configuration Required",
        description: "Please enter SMTP host and username first.",
        variant: "destructive",
      })
      return
    }

    setSmtpStatus("testing")
    try {
      const response = await fetch("/api/admin/newsletter/test-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      const data = await response.json()

      if (data.success) {
        setSmtpStatus("connected")
        setSettings((prev) => ({ ...prev, smtpVerified: true }))
        toast({
          title: "Connection successful",
          description: "SMTP connection verified successfully.",
        })
      } else {
        setSmtpStatus("failed")
        setSettings((prev) => ({ ...prev, smtpVerified: false }))
        toast({
          title: "Connection failed",
          description: data.error || "Could not connect to SMTP server.",
          variant: "destructive",
        })
      }
    } catch {
      setSmtpStatus("failed")
      toast({
        title: "Connection failed",
        description: "Network error. Please check your connection.",
        variant: "destructive",
      })
    }
  }

  const getStatusBadge = (status: ConnectionStatus) => {
    switch (status) {
      case "testing":
        return (
          <Badge variant="secondary" className="gap-1">
            <Loader2 className="h-3 w-3 animate-spin" /> Testing...
          </Badge>
        )
      case "connected":
        return (
          <Badge className="gap-1 bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3" /> Connected
          </Badge>
        )
      case "failed":
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" /> Failed
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="gap-1">
            Not tested
          </Badge>
        )
    }
  }

  const hasExistingSmtpPass = settings.smtpPassLastFour && !hasNewSmtpPass
  const hasExistingMailTesterKey = settings.mailTesterApiKey === "••••••••" || settings.mailTesterApiKeyLastFour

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
          <h1 className="text-3xl font-bold tracking-tight">Newsletter Settings</h1>
          <p className="text-muted-foreground mt-2">Configure SMTP email delivery and tracking options</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="providers" className="space-y-6">
        <TabsList>
          <TabsTrigger value="providers" className="gap-2">
            <Server className="h-4 w-4" />
            SMTP Configuration
          </TabsTrigger>
          <TabsTrigger value="sender" className="gap-2">
            <Mail className="h-4 w-4" />
            Sender Settings
          </TabsTrigger>
          <TabsTrigger value="tracking" className="gap-2">
            <Shield className="h-4 w-4" />
            Tracking & Limits
          </TabsTrigger>
        </TabsList>

        {/* SMTP Configuration Tab */}
        <TabsContent value="providers" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100">
                    <Server className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle>SMTP Server</CardTitle>
                    <CardDescription>Configure your email delivery SMTP server (ClickSend, Mailgun, Amazon SES, Brevo, etc.)</CardDescription>
                  </div>
                </div>
                {getStatusBadge(smtpStatus)}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <ShieldCheck className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <strong>Secure:</strong> Your SMTP password is stored encrypted on the server and never sent to the browser after saving.
                </AlertDescription>
              </Alert>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Enter your SMTP server credentials from your email provider. Common providers include ClickSend, Mailgun, Amazon SES, Brevo (Sendinblue), and others.
                </AlertDescription>
              </Alert>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="smtpHost">SMTP Host</Label>
                  <Input
                    id="smtpHost"
                    placeholder="smtp.example.com"
                    value={settings.smtpHost}
                    onChange={(e) => {
                      setSettings({ ...settings, smtpHost: e.target.value })
                      setSmtpStatus("untested")
                    }}
                    disabled={isSalesTeamMember}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPort">SMTP Port</Label>
                  <Select
                    value={String(settings.smtpPort)}
                    onValueChange={(value) => {
                      const port = parseInt(value)
                      setSettings({
                        ...settings,
                        smtpPort: port,
                        smtpSecure: port === 465,
                      })
                      setSmtpStatus("untested")
                    }}
                    disabled={isSalesTeamMember}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="587">587 (TLS/STARTTLS - Recommended)</SelectItem>
                      <SelectItem value="465">465 (SSL)</SelectItem>
                      <SelectItem value="25">25 (Unencrypted - Not recommended)</SelectItem>
                      <SelectItem value="2525">2525 (Alternative TLS)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="smtpUser">SMTP Username</Label>
                  <Input
                    id="smtpUser"
                    placeholder="your-username or API key"
                    value={settings.smtpUser}
                    onChange={(e) => {
                      setSettings({ ...settings, smtpUser: e.target.value })
                      setSmtpStatus("untested")
                    }}
                    disabled={isSalesTeamMember}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPass">
                    SMTP Password
                    {hasExistingSmtpPass && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        (ends in ...{settings.smtpPassLastFour})
                      </span>
                    )}
                  </Label>
                  <div className="relative">
                    <Input
                      id="smtpPass"
                      type={showPasswords.smtp ? "text" : "password"}
                      placeholder={
                        hasExistingSmtpPass
                          ? "Enter new password to replace existing"
                          : "SMTP password or API key"
                      }
                      value={hasNewSmtpPass ? settings.smtpPass : ""}
                      onChange={(e) => {
                        setSettings({ ...settings, smtpPass: e.target.value })
                        setHasNewSmtpPass(true)
                        setSmtpStatus("untested")
                      }}
                      className="pr-10 font-mono"
                      disabled={isSalesTeamMember}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowPasswords({ ...showPasswords, smtp: !showPasswords.smtp })}
                      disabled={isSalesTeamMember}
                    >
                      {showPasswords.smtp ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {hasExistingSmtpPass && (
                    <p className="text-xs text-green-600 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Password is securely stored
                    </p>
                  )}
                  {hasNewSmtpPass && (
                    <p className="text-xs text-amber-600">
                      New password entered. Click &quot;Save Changes&quot; to store it securely.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={settings.smtpSecure}
                    onCheckedChange={(checked) => {
                      setSettings({ ...settings, smtpSecure: checked })
                      setSmtpStatus("untested")
                    }}
                    disabled={isSalesTeamMember}
                  />
                  <Label>Use SSL/TLS (auto-set based on port)</Label>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={handleTestSmtp}
                  disabled={smtpStatus === "testing" || hasNewSmtpPass || isSalesTeamMember}
                >
                  {smtpStatus === "testing" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <TestTube className="mr-2 h-4 w-4" />
                  )}
                  Test Connection
                </Button>
              </div>

              {isSalesTeamMember && (
                <Alert className="bg-blue-50 border-blue-200">
                  <Lock className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-700">
                    SMTP configuration is restricted to administrators only. Contact your admin to modify email settings.
                  </AlertDescription>
                </Alert>
              )}

              {/* Mail-tester Configuration */}
              <div className="pt-4 border-t">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-orange-100">
                        <Shield className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <CardTitle className="text-base">
                          Mail-tester.com
                          {hasExistingMailTesterKey && !hasNewMailTesterKey && (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              (ends in ...{settings.mailTesterApiKeyLastFour || "----"})
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>Spam score checking service</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertDescription>
                        Mail-tester checks your newsletter for spam triggers before sending. Get your API key from{" "}
                        <a
                          href="https://www.mail-tester.com/manager/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium underline"
                        >
                          Mail-tester Manager
                          <ExternalLink className="inline h-3 w-3 ml-1" />
                        </a>
                      </AlertDescription>
                    </Alert>

                    <div className="space-y-2">
                      <Label htmlFor="mailTesterApiKey">API Key</Label>
                      <div className="relative">
                        <Input
                          id="mailTesterApiKey"
                          type={showPasswords.mailTester ? "text" : "password"}
                          placeholder={
                            hasExistingMailTesterKey && !hasNewMailTesterKey
                              ? "Enter new key to replace existing"
                              : "Enter your Mail-tester API key"
                          }
                          value={
                            hasNewMailTesterKey
                              ? settings.mailTesterApiKey
                              : hasExistingMailTesterKey
                                ? ""
                                : settings.mailTesterApiKey
                          }
                          onChange={(e) => {
                            setSettings({ ...settings, mailTesterApiKey: e.target.value })
                            setHasNewMailTesterKey(true)
                          }}
                          className="pr-10 font-mono"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowPasswords({ ...showPasswords, mailTester: !showPasswords.mailTester })}
                        >
                          {showPasswords.mailTester ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>

                      {hasExistingMailTesterKey && !hasNewMailTesterKey && (
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          API key is securely stored
                        </p>
                      )}
                      {hasNewMailTesterKey && (
                        <p className="text-xs text-amber-600">
                          New key entered. Click &quot;Save Changes&quot; to store it securely.
                        </p>
                      )}

                      <p className="text-sm text-muted-foreground">
                        Each spam check consumes one credit. Check your credit balance in the Mail-tester dashboard.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sender Settings Tab */}
        <TabsContent value="sender" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Default Sender Information</CardTitle>
              <CardDescription>Configure the default sender details for newsletters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="defaultFromEmail">From Email</Label>
                  <Input
                    id="defaultFromEmail"
                    type="email"
                    value={settings.defaultFromEmail}
                    onChange={(e) => setSettings({ ...settings, defaultFromEmail: e.target.value })}
                    placeholder="newsletter@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="defaultFromName">From Name</Label>
                  <Input
                    id="defaultFromName"
                    value={settings.defaultFromName}
                    onChange={(e) => setSettings({ ...settings, defaultFromName: e.target.value })}
                    placeholder="Your Company Newsletter"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="defaultReplyTo">Reply-To Email</Label>
                  <Input
                    id="defaultReplyTo"
                    type="email"
                    value={settings.defaultReplyTo}
                    onChange={(e) => setSettings({ ...settings, defaultReplyTo: e.target.value })}
                    placeholder="support@example.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    Replies to your newsletters will be sent to this email address
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tracking & Limits Tab */}
        <TabsContent value="tracking" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Tracking</CardTitle>
              <CardDescription>Configure what engagement metrics to track (self-hosted tracking via pixel and link rewriting)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Open Tracking</Label>
                  <p className="text-sm text-muted-foreground">Track when recipients open your newsletters via tracking pixel</p>
                </div>
                <Switch
                  checked={settings.enableOpenTracking}
                  onCheckedChange={(checked) => setSettings({ ...settings, enableOpenTracking: checked })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Click Tracking</Label>
                  <p className="text-sm text-muted-foreground">Track when recipients click links in your newsletters via redirect</p>
                </div>
                <Switch
                  checked={settings.enableClickTracking}
                  onCheckedChange={(checked) => setSettings({ ...settings, enableClickTracking: checked })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Unsubscribe Tracking</Label>
                  <p className="text-sm text-muted-foreground">Track unsubscribe actions and manage preferences</p>
                </div>
                <Switch
                  checked={settings.enableUnsubscribeTracking}
                  onCheckedChange={(checked) => setSettings({ ...settings, enableUnsubscribeTracking: checked })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sending Limits</CardTitle>
              <CardDescription>Configure sending limits to prevent accidental mass emails</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Daily Send Limit</Label>
                    <span className="text-sm text-muted-foreground">
                      {settings.currentDailySent.toLocaleString()} / {settings.dailySendLimit.toLocaleString()}
                    </span>
                  </div>
                  <Progress value={(settings.currentDailySent / settings.dailySendLimit) * 100} />
                  <Input
                    type="number"
                    value={settings.dailySendLimit}
                    onChange={(e) => setSettings({ ...settings, dailySendLimit: Number.parseInt(e.target.value) || 0 })}
                    className="max-w-[200px]"
                  />
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Monthly Send Limit</Label>
                    <span className="text-sm text-muted-foreground">
                      {settings.currentMonthlySent.toLocaleString()} / {settings.monthlySendLimit.toLocaleString()}
                    </span>
                  </div>
                  <Progress value={(settings.currentMonthlySent / settings.monthlySendLimit) * 100} />
                  <Input
                    type="number"
                    value={settings.monthlySendLimit}
                    onChange={(e) =>
                      setSettings({ ...settings, monthlySendLimit: Number.parseInt(e.target.value) || 0 })
                    }
                    className="max-w-[200px]"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
