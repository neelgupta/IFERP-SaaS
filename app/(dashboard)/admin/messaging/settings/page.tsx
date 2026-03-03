"use client"

import { useState, useEffect } from "react"
import {
  Save,
  Eye,
  EyeOff,
  TestTube,
  CheckCircle,
  XCircle,
  Loader2,
  Info,
  Copy,
  Check,
  ShieldCheck,
  CheckCircle2,
  Webhook,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"

type ConnectionStatus = "untested" | "testing" | "connected" | "failed"

export default function MessagingSettingsPage() {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [settings, setSettings] = useState({
    emailProvider: "sendgrid",
    fromEmail: "noreply@iferp.org",
    fromName: "IFERP Conference Team",
    replyToEmail: "support@iferp.org",
    sendgridApiKey: "",
    sendgridApiKeyLastFour: "",
    sendgridVerified: false,
    sendgridInboundDomain: "",
    sendgridWebhookSecret: "",
    enableContactDetection: true,
    blockOnViolation: true,
    notifyAdminOnViolation: true,
    retentionDays: "365",
    enableAuditLogging: true,
    enableDataMasking: true,
  })

  const [hasNewApiKey, setHasNewApiKey] = useState(false)
  const [webhookCopied, setWebhookCopied] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("untested")
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [showApiKeys, setShowApiKeys] = useState({
    sendgrid: false,
    webhookSecret: false,
  })

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch("/api/messaging/settings")
        if (response.ok) {
          const data = await response.json()
          if (data.settings) {
            setSettings(data.settings)
            if (data.settings.sendgridVerified) {
              setConnectionStatus("connected")
            }
          }
        }
      } catch (error) {
        console.error("[v0] Error fetching settings:", error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSettings()
  }, [])

  const copyWebhookUrl = async () => {
    const webhookUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/sendgrid/inbound`
    await navigator.clipboard.writeText(webhookUrl)
    setWebhookCopied(true)
    setTimeout(() => setWebhookCopied(false), 2000)
    toast({
      title: "Copied!",
      description: "Webhook URL copied to clipboard.",
    })
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      console.log("[v0] Saving settings:", { ...settings, sendgridApiKey: hasNewApiKey ? "[NEW KEY]" : "[MASKED]" })

      const response = await fetch("/api/messaging/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          sendgridApiKey: hasNewApiKey ? settings.sendgridApiKey : undefined,
        }),
      })

      const data = await response.json()
      console.log("[v0] Save response:", data)

      if (response.ok) {
        if (data.keyUpdated) {
          setHasNewApiKey(false)
          setSettings((prev) => ({
            ...prev,
            sendgridApiKey: "••••••••",
            sendgridApiKeyLastFour: settings.sendgridApiKey.slice(-4),
            sendgridVerified: false,
          }))
          setConnectionStatus("untested")
        }

        toast({
          title: "Settings saved",
          description: data.keyUpdated
            ? "Settings saved. Please test the connection to verify your API key."
            : "Your messaging settings have been updated successfully.",
        })
      } else {
        throw new Error(data.error || data.details || "Failed to save")
      }
    } catch (error) {
      console.error("[v0] Save error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestConnection = async () => {
    if (hasNewApiKey) {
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
      const response = await fetch("/api/messaging/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: settings.emailProvider,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setConnectionStatus("connected")
        setConnectionError(null)
        setSettings((prev) => ({ ...prev, sendgridVerified: true }))
        toast({
          title: "Connection successful",
          description: data.message || "Email provider connection verified.",
        })
      } else {
        setConnectionStatus("failed")
        const errorMsg = data.error || "Could not connect to the email provider."
        setConnectionError(errorMsg)
        setSettings((prev) => ({ ...prev, sendgridVerified: false }))
        toast({
          title: "Connection failed",
          description: errorMsg,
          variant: "destructive",
        })
      }
    } catch {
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
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant="destructive" className="cursor-help">
                  <XCircle className="mr-1 h-3 w-3" />
                  Failed
                </Badge>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-xs">
                <p className="text-sm">{connectionError || "Connection test failed"}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )
      default:
        return null
    }
  }

  const renderProviderApiFields = () => {
    const hasExistingKey = settings.sendgridApiKey === "••••••••" || settings.sendgridApiKeyLastFour

    return (
      <div className="space-y-4 pt-4 border-t">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">SendGrid Configuration</h4>
          {getConnectionBadge()}
        </div>

        <Alert className="bg-green-50 border-green-200">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Secure:</strong> Your API key is stored encrypted on the server and never sent to the browser after
            saving.
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <Label htmlFor="sendgridApiKey">
            API Key
            {hasExistingKey && !hasNewApiKey && (
              <span className="ml-2 text-xs text-muted-foreground">
                (ends in ...{settings.sendgridApiKeyLastFour || "••••"})
              </span>
            )}
          </Label>
          <div className="relative">
            <Input
              id="sendgridApiKey"
              type={showApiKeys.sendgrid ? "text" : "password"}
              placeholder={
                hasExistingKey && !hasNewApiKey ? "Enter new key to replace existing" : "SG.xxxxxxxxxxxxxxxxxxxxxx"
              }
              value={hasNewApiKey ? settings.sendgridApiKey : hasExistingKey ? "" : settings.sendgridApiKey}
              onChange={(e) => {
                setSettings({ ...settings, sendgridApiKey: e.target.value })
                setHasNewApiKey(true)
                setConnectionStatus("untested")
              }}
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full px-3"
              onClick={() => setShowApiKeys({ ...showApiKeys, sendgrid: !showApiKeys.sendgrid })}
            >
              {showApiKeys.sendgrid ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>

          {hasExistingKey && !hasNewApiKey && (
            <p className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle className="h-3 w-3" />
              API key is securely stored
            </p>
          )}
          {hasNewApiKey && (
            <p className="text-xs text-amber-600">
              New key entered. Click &quot;Save Changes&quot; to store it securely.
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            Get your API key from{" "}
            <a
              href="https://app.sendgrid.com/settings/api_keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              SendGrid Dashboard
            </a>
          </p>
        </div>
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            SendGrid supports both outbound email and inbound parse webhooks for reply tracking.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const renderInboundParseConfig = () => {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Webhook className="h-5 w-5 text-primary" />
            <CardTitle>Inbound Parse Webhook</CardTitle>
          </div>
          <CardDescription>
            Configure SendGrid to forward customer email replies back to your system for reply tracking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              This webhook receives customer email replies and automatically adds them to message threads. Follow the
              steps below to configure SendGrid Inbound Parse.
            </AlertDescription>
          </Alert>

          {/* Step 1: Webhook URL */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                1
              </span>
              Copy Your Webhook URL
            </h4>
            <p className="text-sm text-muted-foreground ml-8">
              This is the endpoint where SendGrid will send incoming email replies:
            </p>
            <div className="flex gap-2 ml-8">
              <Input
                readOnly
                value={`${typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/sendgrid/inbound`}
                className="font-mono text-xs bg-muted"
              />
              <Button variant="outline" size="icon" onClick={copyWebhookUrl}>
                {webhookCopied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <Separator />

          {/* Step 2: Configure SendGrid */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                2
              </span>
              Configure in SendGrid Dashboard
            </h4>
            <ol className="text-sm space-y-2 text-muted-foreground list-decimal list-inside ml-8">
              <li>
                Go to{" "}
                <a
                  href="https://app.sendgrid.com/settings/parse"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline inline-flex items-center gap-1"
                >
                  SendGrid Inbound Parse Settings
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>Click &quot;Add Host &amp; URL&quot;</li>
              <li>
                Enter your inbound domain (e.g., <code className="bg-muted px-1 rounded">replies.yourdomain.com</code>)
              </li>
              <li>Paste the webhook URL above into the destination URL field</li>
              <li>
                Enable &quot;<strong>POST the raw, full MIME message</strong>&quot;
              </li>
              <li>Click &quot;Add&quot; to save</li>
            </ol>
          </div>

          <Separator />

          {/* Step 3: DNS Configuration */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                3
              </span>
              Configure MX Records (DNS)
            </h4>
            <p className="text-sm text-muted-foreground ml-8">
              Add these MX records to your DNS provider for the inbound subdomain:
            </p>
            <div className="bg-muted p-4 rounded-lg font-mono text-xs space-y-1 ml-8">
              <p>
                <span className="text-muted-foreground">Type:</span> <strong>MX</strong>
              </p>
              <p>
                <span className="text-muted-foreground">Host:</span> <strong>replies</strong> (or your subdomain)
              </p>
              <p>
                <span className="text-muted-foreground">Value:</span> <strong>mx.sendgrid.net</strong>
              </p>
              <p>
                <span className="text-muted-foreground">Priority:</span> <strong>10</strong>
              </p>
            </div>
          </div>

          <Separator />

          {/* Step 4: Configuration Fields */}
          <div className="space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                4
              </span>
              Save Your Configuration
            </h4>

            <div className="grid gap-4 md:grid-cols-2 ml-8">
              <div className="space-y-2">
                <Label htmlFor="inboundDomain">Inbound Domain</Label>
                <Input
                  id="inboundDomain"
                  placeholder="replies.yourdomain.com"
                  value={settings.sendgridInboundDomain}
                  onChange={(e) => setSettings({ ...settings, sendgridInboundDomain: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">The subdomain you configured in SendGrid</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="webhookSecret">Webhook Secret (Optional)</Label>
                <div className="relative">
                  <Input
                    id="webhookSecret"
                    type={showApiKeys.webhookSecret ? "text" : "password"}
                    placeholder="For signature verification"
                    value={settings.sendgridWebhookSecret}
                    onChange={(e) => setSettings({ ...settings, sendgridWebhookSecret: e.target.value })}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowApiKeys({ ...showApiKeys, webhookSecret: !showApiKeys.webhookSecret })}
                  >
                    {showApiKeys.webhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Used to verify incoming webhook requests</p>
              </div>
            </div>
          </div>

          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Once configured, replies sent to your inbound domain will automatically appear in message threads. The
              system extracts thread IDs from the Reply-To address to route responses correctly.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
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
          <h1 className="text-3xl font-bold tracking-tight">Messaging Settings</h1>
          <p className="text-muted-foreground">Configure email and security settings</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      {/* Email Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Email Configuration</CardTitle>
          <CardDescription>Configure outgoing email settings and provider API keys</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="provider">Email Provider</Label>
              <Select
                value={settings.emailProvider}
                onValueChange={(value) => {
                  setSettings({ ...settings, emailProvider: value })
                  setConnectionStatus("untested")
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sendgrid">SendGrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromEmail">From Email</Label>
              <Input
                id="fromEmail"
                value={settings.fromEmail}
                onChange={(e) => setSettings({ ...settings, fromEmail: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fromName">From Name</Label>
              <Input
                id="fromName"
                value={settings.fromName}
                onChange={(e) => setSettings({ ...settings, fromName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="replyTo">Reply-To Email</Label>
              <Input
                id="replyTo"
                value={settings.replyToEmail}
                onChange={(e) => setSettings({ ...settings, replyToEmail: e.target.value })}
              />
            </div>
          </div>

          {renderProviderApiFields()}

          <div className="flex justify-end pt-4">
            <Button variant="outline" onClick={handleTestConnection} disabled={connectionStatus === "testing"}>
              {connectionStatus === "testing" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4 mr-2" />
              )}
              Test Connection
            </Button>
          </div>
        </CardContent>
      </Card>

      {renderInboundParseConfig()}

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Security & Compliance</CardTitle>
          <CardDescription>Configure contact information protection</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Contact Information Detection</Label>
              <p className="text-sm text-muted-foreground">Detect emails, phones, and social media links in messages</p>
            </div>
            <Switch
              checked={settings.enableContactDetection}
              onCheckedChange={(checked) => setSettings({ ...settings, enableContactDetection: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Block on Violation</Label>
              <p className="text-sm text-muted-foreground">Prevent sending messages containing contact information</p>
            </div>
            <Switch
              checked={settings.blockOnViolation}
              onCheckedChange={(checked) => setSettings({ ...settings, blockOnViolation: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Notify Admin on Violation</Label>
              <p className="text-sm text-muted-foreground">Send notification to admins when violations occur</p>
            </div>
            <Switch
              checked={settings.notifyAdminOnViolation}
              onCheckedChange={(checked) => setSettings({ ...settings, notifyAdminOnViolation: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Data Masking for Sales Team</Label>
              <p className="text-sm text-muted-foreground">Hide contact information from sales team members</p>
            </div>
            <Switch
              checked={settings.enableDataMasking}
              onCheckedChange={(checked) => setSettings({ ...settings, enableDataMasking: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Audit & Retention */}
      <Card>
        <CardHeader>
          <CardTitle>Audit & Retention</CardTitle>
          <CardDescription>Configure logging and data retention</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Audit Logging</Label>
              <p className="text-sm text-muted-foreground">Log all messaging activities and policy violations</p>
            </div>
            <Switch
              checked={settings.enableAuditLogging}
              onCheckedChange={(checked) => setSettings({ ...settings, enableAuditLogging: checked })}
            />
          </div>
          <Separator />
          <div className="space-y-2">
            <Label>Data Retention Period</Label>
            <Select
              value={settings.retentionDays}
              onValueChange={(value) => setSettings({ ...settings, retentionDays: value })}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="90">90 days</SelectItem>
                <SelectItem value="180">180 days</SelectItem>
                <SelectItem value="365">1 year</SelectItem>
                <SelectItem value="730">2 years</SelectItem>
                <SelectItem value="0">Forever</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Messages and audit logs older than this period will be archived
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
