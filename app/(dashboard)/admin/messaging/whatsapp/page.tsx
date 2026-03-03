"use client"

import { useState, useEffect } from "react"
import {
  Save,
  Eye,
  EyeOff,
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
  MessageSquare,
  Smartphone,
  Globe,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type ConnectionStatus = "untested" | "testing" | "connected" | "failed"
type Provider = "msg91" | "twilio"
type Region = "india" | "international"

interface WhatsAppSettings {
  provider: Provider
  region: Region
  apiKey: string
  apiKeyLastFour: string
  authToken: string
  authTokenLastFour: string
  accountSid: string
  senderId: string
  businessNumber: string
  webhookSecret: string
  webhookUrl: string
  isActive: boolean
  isVerified: boolean
}

export default function WhatsAppSettingsPage() {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [settings, setSettings] = useState<WhatsAppSettings>({
    provider: "msg91",
    region: "india",
    apiKey: "",
    apiKeyLastFour: "",
    authToken: "",
    authTokenLastFour: "",
    accountSid: "",
    senderId: "",
    businessNumber: "",
    webhookSecret: "",
    webhookUrl: "",
    isActive: false,
    isVerified: false,
  })

  const [hasNewApiKey, setHasNewApiKey] = useState(false)
  const [hasNewAuthToken, setHasNewAuthToken] = useState(false)
  const [webhookCopied, setWebhookCopied] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("untested")
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [showApiKeys, setShowApiKeys] = useState({
    apiKey: false,
    authToken: false,
    webhookSecret: false,
  })

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch("/api/admin/whatsapp/config")
        if (response.ok) {
          const data = await response.json()
          if (data.config) {
            setSettings({
              provider: data.config.provider || "msg91",
              region: data.config.region || "india",
              apiKey: data.config.apiKey ? "••••••••" : "",
              apiKeyLastFour: data.config.apiKeyLastFour || "",
              authToken: data.config.authToken ? "••••••••" : "",
              authTokenLastFour: data.config.authTokenLastFour || "",
              accountSid: data.config.accountSid || "",
              senderId: data.config.senderId || "",
              businessNumber: data.config.businessNumber || "",
              webhookSecret: data.config.webhookSecret || "",
              webhookUrl: data.config.webhookUrl || "",
              isActive: data.config.isActive || false,
              isVerified: data.config.isVerified || false,
            })
            if (data.config.isVerified) {
              setConnectionStatus("connected")
            }
          }
        }
      } catch (error) {
        console.error("[v0] Error fetching WhatsApp settings:", error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSettings()
  }, [])

  const copyWebhookUrl = async () => {
    const webhookUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/${settings.provider}/whatsapp`
    await navigator.clipboard.writeText(webhookUrl)
    setWebhookCopied(true)
    setTimeout(() => setWebhookCopied(false), 2000)
    toast({
      title: "Copied!",
      description: "Webhook URL copied to clipboard.",
    })
  }

  const handleProviderChange = (provider: Provider) => {
    const region: Region = provider === "msg91" ? "india" : "international"
    setSettings({
      ...settings,
      provider,
      region,
      apiKey: "",
      apiKeyLastFour: "",
      authToken: "",
      authTokenLastFour: "",
      accountSid: "",
      senderId: "",
      businessNumber: "",
    })
    setHasNewApiKey(false)
    setHasNewAuthToken(false)
    setConnectionStatus("untested")
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload: Record<string, any> = {
        provider: settings.provider,
        region: settings.region,
        senderId: settings.senderId,
        businessNumber: settings.businessNumber,
        isActive: settings.isActive,
      }

      if (settings.provider === "msg91") {
        if (hasNewApiKey) {
          payload.apiKey = settings.apiKey
        }
      } else {
        payload.accountSid = settings.accountSid
        if (hasNewAuthToken) {
          payload.authToken = settings.authToken
        }
      }

      const response = await fetch("/api/admin/whatsapp/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (response.ok) {
        if (data.keyUpdated) {
          setHasNewApiKey(false)
          setHasNewAuthToken(false)
          if (settings.provider === "msg91") {
            setSettings((prev) => ({
              ...prev,
              apiKey: "••••••••",
              apiKeyLastFour: settings.apiKey.slice(-4),
              isVerified: false,
            }))
          } else {
            setSettings((prev) => ({
              ...prev,
              authToken: "••••••••",
              authTokenLastFour: settings.authToken.slice(-4),
              isVerified: false,
            }))
          }
          setConnectionStatus("untested")
        }

        toast({
          title: "Settings saved",
          description: data.keyUpdated
            ? "Settings saved. Please test the connection to verify your credentials."
            : "Your WhatsApp settings have been updated successfully.",
        })
      } else {
        throw new Error(data.error || "Failed to save")
      }
    } catch (error) {
      console.error("[v0] Save error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTestConnection = async () => {
    if ((settings.provider === "msg91" && hasNewApiKey) || (settings.provider === "twilio" && hasNewAuthToken)) {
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
      const response = await fetch("/api/admin/whatsapp/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: settings.provider }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setConnectionStatus("connected")
        setConnectionError(null)
        setSettings((prev) => ({ ...prev, isVerified: true }))
        toast({
          title: "Connection successful",
          description: data.message || "WhatsApp provider connection verified.",
        })
      } else {
        setConnectionStatus("failed")
        const errorMsg = data.error || "Could not connect to the WhatsApp provider."
        setConnectionError(errorMsg)
        setSettings((prev) => ({ ...prev, isVerified: false }))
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

  const renderMsg91Config = () => {
    const hasExistingKey = settings.apiKey === "••••••••" || settings.apiKeyLastFour

    return (
      <div className="space-y-4">
        <Alert className="bg-green-50 border-green-200">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Secure:</strong> Your API key is stored encrypted on the server and never sent to the browser after
            saving.
          </AlertDescription>
        </Alert>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="msg91ApiKey">
              Auth Key
              {hasExistingKey && !hasNewApiKey && (
                <span className="ml-2 text-xs text-muted-foreground">
                  (ends in ...{settings.apiKeyLastFour || "••••"})
                </span>
              )}
            </Label>
            <div className="relative">
              <Input
                id="msg91ApiKey"
                type={showApiKeys.apiKey ? "text" : "password"}
                placeholder={hasExistingKey && !hasNewApiKey ? "Enter new key to replace" : "Your Msg91 Auth Key"}
                value={hasNewApiKey ? settings.apiKey : hasExistingKey ? "" : settings.apiKey}
                onChange={(e) => {
                  setSettings({ ...settings, apiKey: e.target.value })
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
                onClick={() => setShowApiKeys({ ...showApiKeys, apiKey: !showApiKeys.apiKey })}
              >
                {showApiKeys.apiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            {hasExistingKey && !hasNewApiKey && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Auth key is securely stored
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Get your Auth Key from{" "}
              <a
                href="https://control.msg91.com/#/authkey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Msg91 Dashboard
              </a>
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="senderId">Integrated Number ID (Sender ID)</Label>
            <Input
              id="senderId"
              placeholder="Your WhatsApp Integrated Number ID"
              value={settings.senderId}
              onChange={(e) => setSettings({ ...settings, senderId: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Find this in{" "}
              <a
                href="https://control.msg91.com/#/whatsapp-numbers"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                WhatsApp Numbers
              </a>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="businessNumber">Business WhatsApp Number</Label>
          <Input
            id="businessNumber"
            placeholder="+919876543210"
            value={settings.businessNumber}
            onChange={(e) => setSettings({ ...settings, businessNumber: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">Your registered WhatsApp Business number with country code</p>
        </div>
      </div>
    )
  }

  const renderTwilioConfig = () => {
    const hasExistingToken = settings.authToken === "••••••••" || settings.authTokenLastFour

    return (
      <div className="space-y-4">
        <Alert className="bg-green-50 border-green-200">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Secure:</strong> Your Auth Token is stored encrypted on the server and never sent to the browser
            after saving.
          </AlertDescription>
        </Alert>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="accountSid">Account SID</Label>
            <Input
              id="accountSid"
              placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={settings.accountSid}
              onChange={(e) => setSettings({ ...settings, accountSid: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Find this in your{" "}
              <a
                href="https://console.twilio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Twilio Console
              </a>
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="authToken">
              Auth Token
              {hasExistingToken && !hasNewAuthToken && (
                <span className="ml-2 text-xs text-muted-foreground">
                  (ends in ...{settings.authTokenLastFour || "••••"})
                </span>
              )}
            </Label>
            <div className="relative">
              <Input
                id="authToken"
                type={showApiKeys.authToken ? "text" : "password"}
                placeholder={hasExistingToken && !hasNewAuthToken ? "Enter new token to replace" : "Your Auth Token"}
                value={hasNewAuthToken ? settings.authToken : hasExistingToken ? "" : settings.authToken}
                onChange={(e) => {
                  setSettings({ ...settings, authToken: e.target.value })
                  setHasNewAuthToken(true)
                  setConnectionStatus("untested")
                }}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowApiKeys({ ...showApiKeys, authToken: !showApiKeys.authToken })}
              >
                {showApiKeys.authToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            {hasExistingToken && !hasNewAuthToken && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Auth token is securely stored
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="twilioBusinessNumber">WhatsApp Business Number</Label>
          <Input
            id="twilioBusinessNumber"
            placeholder="+14155238886"
            value={settings.businessNumber}
            onChange={(e) => setSettings({ ...settings, businessNumber: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">Your Twilio WhatsApp-enabled number with country code</p>
        </div>
      </div>
    )
  }

  const renderWebhookConfig = () => {
    const webhookUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/${settings.provider}/whatsapp`
    const docsUrl =
      settings.provider === "msg91"
        ? "https://docs.msg91.com/whatsapp"
        : "https://www.twilio.com/docs/whatsapp/api#webhook-setup"

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Webhook className="h-5 w-5 text-primary" />
            <CardTitle>Webhook Configuration</CardTitle>
          </div>
          <CardDescription>Configure webhooks to receive message delivery status and incoming messages</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Configure this webhook URL in your {settings.provider === "msg91" ? "Msg91" : "Twilio"} dashboard to
              receive delivery reports and incoming messages.
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                1
              </span>
              Copy Your Webhook URL
            </h4>
            <div className="flex gap-2 ml-8">
              <Input readOnly value={webhookUrl} className="font-mono text-xs bg-muted" />
              <Button variant="outline" size="icon" onClick={copyWebhookUrl}>
                {webhookCopied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                2
              </span>
              Configure in Provider Dashboard
            </h4>
            <div className="ml-8">
              <Button variant="outline" asChild>
                <a href={docsUrl} target="_blank" rel="noopener noreferrer">
                  View {settings.provider === "msg91" ? "Msg91" : "Twilio"} Documentation
                  <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-4 ml-8">
            <div className="space-y-2">
              <Label htmlFor="webhookSecret">Webhook Secret (Optional)</Label>
              <div className="relative">
                <Input
                  id="webhookSecret"
                  type={showApiKeys.webhookSecret ? "text" : "password"}
                  placeholder="For signature verification"
                  value={settings.webhookSecret}
                  onChange={(e) => setSettings({ ...settings, webhookSecret: e.target.value })}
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
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp Integration</h1>
          <p className="text-muted-foreground">Configure WhatsApp Business API for messaging</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleTestConnection} disabled={connectionStatus === "testing"}>
            {connectionStatus === "testing" ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <MessageSquare className="h-4 w-4 mr-2" />
            )}
            Test Connection
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Provider Selection */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              <CardTitle>WhatsApp Provider</CardTitle>
            </div>
            {getConnectionBadge()}
          </div>
          <CardDescription>Select your WhatsApp Business API provider based on your region</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable WhatsApp Integration</Label>
              <p className="text-sm text-muted-foreground">Allow sales team to communicate via WhatsApp</p>
            </div>
            <Switch
              checked={settings.isActive}
              onCheckedChange={(checked) => setSettings({ ...settings, isActive: checked })}
            />
          </div>

          <Separator />

          <Tabs value={settings.provider} onValueChange={(v) => handleProviderChange(v as Provider)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="msg91" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Msg91 (India)
              </TabsTrigger>
              <TabsTrigger value="twilio" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Twilio (International)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="msg91" className="mt-6">
              {renderMsg91Config()}
            </TabsContent>

            <TabsContent value="twilio" className="mt-6">
              {renderTwilioConfig()}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Webhook Configuration */}
      {renderWebhookConfig()}

      {/* Usage Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Getting Started</CardTitle>
          <CardDescription>Follow these steps to set up WhatsApp Business API</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4 text-sm">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                1
              </span>
              <div>
                <p className="font-medium">Create a WhatsApp Business Account</p>
                <p className="text-muted-foreground">
                  {settings.provider === "msg91"
                    ? "Sign up at msg91.com and complete your WhatsApp Business verification"
                    : "Sign up at twilio.com and apply for WhatsApp Business API access"}
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                2
              </span>
              <div>
                <p className="font-medium">Enter your API credentials above</p>
                <p className="text-muted-foreground">Copy your API keys from the provider dashboard and paste them here</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                3
              </span>
              <div>
                <p className="font-medium">Configure webhooks</p>
                <p className="text-muted-foreground">Set up the webhook URL in your provider dashboard to receive messages</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                4
              </span>
              <div>
                <p className="font-medium">Test the connection</p>
                <p className="text-muted-foreground">Click &quot;Test Connection&quot; to verify your setup is working</p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
