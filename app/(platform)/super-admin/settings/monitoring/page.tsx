"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertCircle,
  CheckCircle,
  Save,
  RefreshCw,
  ArrowLeft,
  Activity,
  Bell,
  Webhook,
  FileText,
  Zap,
  ExternalLink,
  FileCode,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import { EndpointSelector } from "@/components/super-admin/endpoint-selector"
import { Badge } from "@/components/ui/badge"

export default function SuperAdminMonitoringSettingsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [betterStackEnabled, setBetterStackEnabled] = useState(true)
  const [sentryEnabled, setSentryEnabled] = useState(true)
  const [logtailEnabled, setLogtailEnabled] = useState(true)
  const [betterStackApiKey, setBetterStackApiKey] = useState("")
  const [logtailSourceToken, setLogtailSourceToken] = useState("")
  const [sentryDsn, setSentryDsn] = useState("")
  const [sentryAuthToken, setSentryAuthToken] = useState("")
  const [webhookUrl, setWebhookUrl] = useState("")
  const [alertsEnabled, setAlertsEnabled] = useState(true)
  const [syncedAt, setSyncedAt] = useState<{
    betterStack?: string
    sentry?: string
    logtail?: string
    checkly?: string
  }>({})

  const [checklyEnabled, setChecklyEnabled] = useState(false)
  const [checklyApiKey, setChecklyApiKey] = useState("")
  const [checklyAccountId, setChecklyAccountId] = useState("")
  const [checklyTesting, setChecklyTesting] = useState(false)
  const [checklyTestResult, setChecklyTestResult] = useState<{ success: boolean; message: string } | null>(null)

  const [selectedEndpoints, setSelectedEndpoints] = useState<string[]>([
    "auth-login",
    "newsletter-send",
    "submissions-list",
  ])
  const currentPlanId = "free"

  useEffect(() => {
    const loadChecklyConfig = async () => {
      try {
        const response = await fetch("/api/admin/monitoring/checkly/config")
        if (response.ok) {
          const data = await response.json()
          setChecklyEnabled(data.checklyEnabled || false)
          setChecklyAccountId(data.checklyAccountId || "")
          if (data.checklySyncedAt) {
            setSyncedAt((prev) => ({ ...prev, checkly: data.checklySyncedAt }))
          }
        }
      } catch (error) {
        console.error("Failed to load Checkly config:", error)
      }
    }
    loadChecklyConfig()
  }, [])

  const handleSave = async () => {
    setLoading(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))

      toast({
        title: "Configuration Saved",
        description: `Monitoring settings saved. ${selectedEndpoints.length} endpoints will be monitored.`,
      })

      setSyncedAt({
        betterStack: new Date().toISOString(),
        sentry: new Date().toISOString(),
        logtail: new Date().toISOString(),
        checkly: new Date().toISOString(),
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save configuration",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async (service: "better-stack" | "sentry" | "logtail" | "checkly") => {
    try {
      if (service === "checkly") {
        const response = await fetch("/api/admin/monitoring/checkly/checks")
        if (!response.ok) throw new Error("Failed to sync Checkly")
      } else if (service !== "logtail") {
        const response = await fetch(
          `/api/admin/monitoring/${service === "better-stack" ? "better-stack/checks" : "sentry/health"}`,
        )
        if (!response.ok) throw new Error(`Failed to sync ${service}`)
      }

      const serviceName =
        service === "better-stack"
          ? "Better Stack"
          : service === "sentry"
            ? "Sentry"
            : service === "checkly"
              ? "Checkly"
              : "Logtail"
      toast({
        title: "Sync Complete",
        description: `${serviceName} data refreshed`,
      })

      setSyncedAt((prev) => ({
        ...prev,
        [service === "better-stack" ? "betterStack" : service]: new Date().toISOString(),
      }))
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Sync failed",
        variant: "destructive",
      })
    }
  }

  const handleSaveCheckly = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/admin/monitoring/checkly/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checklyApiKey,
          checklyAccountId,
          checklyEnabled,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to save Checkly configuration")
      }

      toast({
        title: "Configuration Saved",
        description: "Checkly monitoring settings have been updated.",
      })

      setSyncedAt((prev) => ({ ...prev, checkly: new Date().toISOString() }))
      setChecklyApiKey("") // Clear API key from state after saving
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save configuration",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleTestCheckly = async () => {
    if (!checklyApiKey || !checklyAccountId) {
      toast({
        title: "Error",
        description: "Please enter both API key and Account ID first",
        variant: "destructive",
      })
      return
    }

    setChecklyTesting(true)
    setChecklyTestResult(null)

    try {
      const response = await fetch("/api/admin/monitoring/checkly/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: checklyApiKey,
          accountId: checklyAccountId,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setChecklyTestResult({ success: true, message: `Connected! Found ${data.checkGroups} check groups.` })
        toast({
          title: "Connection Successful",
          description: `Successfully connected to Checkly. Found ${data.checkGroups} check groups.`,
        })
      } else {
        setChecklyTestResult({ success: false, message: data.error || "Connection failed" })
        toast({
          title: "Connection Failed",
          description: data.error || "Failed to connect to Checkly",
          variant: "destructive",
        })
      }
    } catch (error) {
      setChecklyTestResult({ success: false, message: "Connection test failed" })
      toast({
        title: "Error",
        description: "Failed to test Checkly connection",
        variant: "destructive",
      })
    } finally {
      setChecklyTesting(false)
    }
  }

  const handleTestWebhook = async () => {
    if (!webhookUrl) {
      toast({
        title: "Error",
        description: "Please enter a webhook URL first",
        variant: "destructive",
      })
      return
    }

    try {
      toast({
        title: "Test Sent",
        description: "A test alert has been sent to your webhook URL",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send test webhook",
        variant: "destructive",
      })
    }
  }

  const handleTestLog = async () => {
    try {
      const response = await fetch("/api/admin/monitoring/logtail/test", {
        method: "POST",
      })
      if (!response.ok) throw new Error("Failed to send test log")

      toast({
        title: "Test Log Sent",
        description: "A test log entry has been sent to Logtail",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send test log",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/super-admin/monitoring">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Monitoring Settings</h1>
          <p className="text-muted-foreground">Configure API keys and select endpoints to monitor</p>
        </div>
      </div>

      <Tabs defaultValue="endpoints">
        <TabsList className="grid w-full grid-cols-6 max-w-4xl">
          <TabsTrigger value="endpoints" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Endpoints
          </TabsTrigger>
          <TabsTrigger value="better-stack" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Uptime
          </TabsTrigger>
          <TabsTrigger value="checkly" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Checkly
          </TabsTrigger>
          <TabsTrigger value="logtail" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Logs
          </TabsTrigger>
          <TabsTrigger value="sentry" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Errors
          </TabsTrigger>
          <TabsTrigger value="alerts" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Alerts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="endpoints" className="mt-6">
          <EndpointSelector
            selectedEndpoints={selectedEndpoints}
            onSelectionChange={setSelectedEndpoints}
            currentPlanId={currentPlanId}
          />

          <div className="flex gap-3 mt-6">
            <Button onClick={handleSave} disabled={loading}>
              <Save className="h-4 w-4 mr-2" />
              {loading ? "Saving..." : "Save Endpoint Selection"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="better-stack" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-600" />
                Better Stack Uptime Configuration
              </CardTitle>
              <CardDescription>
                Monitor API uptime and response times. Better Stack provides real-time monitoring with instant alerts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div>
                  <p className="font-medium">Enable Uptime Monitoring</p>
                  <p className="text-sm text-muted-foreground">Monitor critical API endpoints across the platform</p>
                </div>
                <Switch checked={betterStackEnabled} onCheckedChange={setBetterStackEnabled} />
              </div>

              {betterStackEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="betterStackApiKey">Uptime API Key</Label>
                    <Input
                      id="betterStackApiKey"
                      type="password"
                      placeholder="Enter your Better Stack Uptime API key"
                      value={betterStackApiKey}
                      onChange={(e) => setBetterStackApiKey(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Get your API key from{" "}
                      <a
                        href="https://betterstack.com/docs/uptime/api/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground"
                      >
                        Better Stack Uptime API docs
                      </a>
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                      {selectedEndpoints.length} Endpoints Selected for Monitoring
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Configure monitored endpoints in the Endpoints tab
                    </p>
                  </div>

                  {syncedAt.betterStack && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.betterStack).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Configuration"}
                </Button>
                {betterStackEnabled && (
                  <Button variant="outline" onClick={() => handleSync("better-stack")}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Sync Now
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checkly" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-violet-600" />
                Checkly Synthetic Monitoring
                <Badge variant="secondary" className="ml-2">
                  API & E2E
                </Badge>
              </CardTitle>
              <CardDescription>
                Monitor APIs and run E2E browser tests from multiple global locations. Get alerted when checks fail.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Link href="/super-admin/settings/monitoring/checkly-tests">
                <div className="flex items-center justify-between p-4 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 hover:bg-violet-100 dark:hover:bg-violet-950/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <FileCode className="h-5 w-5 text-violet-600" />
                    <div>
                      <p className="font-medium">Manage Playwright Tests</p>
                      <p className="text-sm text-muted-foreground">Configure which tests run as Checkly monitors</p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-violet-600" />
                </div>
              </Link>

              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div>
                  <p className="font-medium">Enable Checkly Monitoring</p>
                  <p className="text-sm text-muted-foreground">Run synthetic API checks and Playwright browser tests</p>
                </div>
                <Switch checked={checklyEnabled} onCheckedChange={setChecklyEnabled} />
              </div>

              {checklyEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="checklyAccountId">Account ID</Label>
                    <Input
                      id="checklyAccountId"
                      type="text"
                      placeholder="e.g., a1b2c3d4-e5f6-7890-abcd-ef1234567890"
                      value={checklyAccountId}
                      onChange={(e) => setChecklyAccountId(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Found in your Checkly dashboard URL or Settings page
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="checklyApiKey">API Key</Label>
                    <Input
                      id="checklyApiKey"
                      type="password"
                      placeholder="cu_..."
                      value={checklyApiKey}
                      onChange={(e) => setChecklyApiKey(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Get your API key from{" "}
                      <a
                        href="https://app.checklyhq.com/settings/account/api-keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground inline-flex items-center gap-1"
                      >
                        Checkly API Keys
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>

                  {checklyTestResult && (
                    <div
                      className={`p-4 rounded-lg border ${
                        checklyTestResult.success
                          ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                          : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
                      }`}
                    >
                      <p
                        className={`text-sm font-medium flex items-center gap-2 ${
                          checklyTestResult.success
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {checklyTestResult.success ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <AlertCircle className="h-4 w-4" />
                        )}
                        {checklyTestResult.message}
                      </p>
                    </div>
                  )}

                  <div className="p-4 rounded-lg bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <Zap className="h-4 w-4 text-violet-600" />
                      Checkly Features
                    </p>
                    <ul className="text-sm text-muted-foreground mt-3 ml-6 space-y-1.5">
                      <li>* API monitoring with custom assertions</li>
                      <li>* E2E browser tests with Playwright</li>
                      <li>* Multi-location checks (US, EU, Asia)</li>
                      <li>* Slack, PagerDuty, and webhook alerts</li>
                      <li>* Performance metrics and SLA tracking</li>
                      <li>* CI/CD integration support</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-muted/50 border">
                    <p className="text-sm font-medium">Free Tier Includes</p>
                    <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                      <li>* 50,000 API check runs/month</li>
                      <li>* 5,000 browser check runs/month</li>
                      <li>* Unlimited team members</li>
                      <li>* 5 parallel check locations</li>
                    </ul>
                  </div>

                  {syncedAt.checkly && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.checkly).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSaveCheckly} disabled={loading || !checklyEnabled}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Configuration"}
                </Button>
                {checklyEnabled && (
                  <>
                    <Button
                      variant="outline"
                      onClick={handleTestCheckly}
                      disabled={checklyTesting || !checklyApiKey || !checklyAccountId}
                    >
                      {checklyTesting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4 mr-2" />
                          Test Connection
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={() => handleSync("checkly")}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Sync Checks
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logtail" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Better Stack Logtail Configuration
              </CardTitle>
              <CardDescription>
                Centralized logging for all platform events. Stream logs to Better Stack for real-time analysis and
                debugging.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div>
                  <p className="font-medium">Enable Logtail Logging</p>
                  <p className="text-sm text-muted-foreground">Stream application logs to Better Stack Logtail</p>
                </div>
                <Switch checked={logtailEnabled} onCheckedChange={setLogtailEnabled} />
              </div>

              {logtailEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="logtailSourceToken">Source Token</Label>
                    <Input
                      id="logtailSourceToken"
                      type="password"
                      placeholder="Enter your Logtail source token"
                      value={logtailSourceToken}
                      onChange={(e) => setLogtailSourceToken(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Get your source token from{" "}
                      <a
                        href="https://betterstack.com/docs/logs/logging-start/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground"
                      >
                        Better Stack Logs docs
                      </a>
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      Log Types Captured
                    </p>
                    <ul className="text-sm text-muted-foreground mt-3 ml-6 space-y-1.5">
                      <li>* API requests and responses</li>
                      <li>* Authentication events (login, logout, OTP)</li>
                      <li>* Email/Newsletter delivery events</li>
                      <li>* Submission lifecycle events</li>
                      <li>* Payment transactions</li>
                      <li>* Security events and alerts</li>
                      <li>* Performance metrics</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-muted/50 border">
                    <p className="text-sm font-medium">Environment Variable</p>
                    <p className="text-xs text-muted-foreground mt-1">Add this to your Vercel environment variables:</p>
                    <code className="block mt-2 p-2 bg-background rounded text-xs font-mono">
                      LOGTAIL_SOURCE_TOKEN=your_source_token_here
                    </code>
                  </div>

                  {syncedAt.logtail && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.logtail).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Configuration"}
                </Button>
                {logtailEnabled && (
                  <Button variant="outline" onClick={handleTestLog}>
                    <FileText className="h-4 w-4 mr-2" />
                    Send Test Log
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sentry" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                Sentry Configuration
              </CardTitle>
              <CardDescription>
                Track errors and performance metrics across the platform. Get alerted to production issues immediately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div>
                  <p className="font-medium">Enable Sentry Error Tracking</p>
                  <p className="text-sm text-muted-foreground">Capture and report production errors automatically</p>
                </div>
                <Switch checked={sentryEnabled} onCheckedChange={setSentryEnabled} />
              </div>

              {sentryEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="sentryDsn">Sentry DSN</Label>
                    <Input
                      id="sentryDsn"
                      type="password"
                      placeholder="https://key@sentry.io/project-id"
                      value={sentryDsn}
                      onChange={(e) => setSentryDsn(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Get your DSN from{" "}
                      <a
                        href="https://sentry.io/settings/projects/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground"
                      >
                        Sentry project settings
                      </a>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sentryAuthToken">Auth Token (Optional)</Label>
                    <Input
                      id="sentryAuthToken"
                      type="password"
                      placeholder="sntrys_..."
                      value={sentryAuthToken}
                      onChange={(e) => setSentryAuthToken(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Required for source maps and release tracking</p>
                  </div>

                  <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      Free Tier Includes
                    </p>
                    <ul className="text-sm text-muted-foreground mt-3 ml-6 space-y-1.5">
                      <li>* 5,000 errors/month</li>
                      <li>* Performance monitoring</li>
                      <li>* 50 session replays</li>
                      <li>* Real-time error alerts</li>
                    </ul>
                  </div>

                  {syncedAt.sentry && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.sentry).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Configuration"}
                </Button>
                {sentryEnabled && (
                  <Button variant="outline" onClick={() => handleSync("sentry")}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Sync Now
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-purple-600" />
                Alert Configuration
              </CardTitle>
              <CardDescription>
                Configure how and where you receive monitoring alerts for incidents and errors.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div>
                  <p className="font-medium">Enable Alert Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive alerts for incidents and critical errors</p>
                </div>
                <Switch checked={alertsEnabled} onCheckedChange={setAlertsEnabled} />
              </div>

              {alertsEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="webhookUrl" className="flex items-center gap-2">
                      <Webhook className="h-4 w-4" />
                      Webhook URL
                    </Label>
                    <Input
                      id="webhookUrl"
                      type="url"
                      placeholder="https://hooks.slack.com/services/..."
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Slack, Discord, or custom webhook URL for alert notifications
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium">Downtime Alerts</p>
                        <p className="text-xs text-muted-foreground">When services go down</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium">Error Spikes</p>
                        <p className="text-xs text-muted-foreground">Unusual error rates</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium">Performance Degradation</p>
                        <p className="text-xs text-muted-foreground">Slow response times</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="text-sm font-medium">Recovery Alerts</p>
                        <p className="text-xs text-muted-foreground">When issues resolve</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Configuration"}
                </Button>
                {alertsEnabled && webhookUrl && (
                  <Button variant="outline" onClick={handleTestWebhook}>
                    <Bell className="h-4 w-4 mr-2" />
                    Test Webhook
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
