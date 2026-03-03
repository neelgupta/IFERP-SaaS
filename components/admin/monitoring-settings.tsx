"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, CheckCircle, Save, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function MonitoringSettings() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [betterStackEnabled, setBetterStackEnabled] = useState(false)
  const [sentryEnabled, setSentryEnabled] = useState(false)
  const [betterStackApiKey, setBetterStackApiKey] = useState("")
  const [sentryDsn, setSentryDsn] = useState("")
  const [syncedAt, setSyncedAt] = useState<{ betterStack?: string; sentry?: string }>({})

  const handleSave = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/admin/monitoring/integration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          betterStackEnabled,
          sentryEnabled,
          betterStackApiKey,
          sentryDsn,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save configuration")
      }

      toast({
        title: "Success",
        description: "Monitoring configuration saved",
      })

      setSyncedAt({
        betterStack: new Date().toISOString(),
        sentry: new Date().toISOString(),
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

  const handleSync = async (service: "better-stack" | "sentry") => {
    try {
      const response = await fetch(`/api/admin/monitoring/${service}/checks`)
      if (!response.ok) throw new Error(`Failed to sync ${service}`)

      toast({
        title: "Success",
        description: `${service === "better-stack" ? "Better Stack" : "Sentry"} synced`,
      })

      setSyncedAt((prev) => ({
        ...prev,
        [service === "better-stack" ? "betterStack" : "sentry"]: new Date().toISOString(),
      }))
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Sync failed",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Monitoring Settings</h1>
        <p className="text-muted-foreground">Configure uptime monitoring and error tracking</p>
      </div>

      <Tabs defaultValue="better-stack">
        <TabsList>
          <TabsTrigger value="better-stack">Better Stack (Uptime)</TabsTrigger>
          <TabsTrigger value="sentry">Sentry (Errors)</TabsTrigger>
        </TabsList>

        <TabsContent value="better-stack" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Better Stack Configuration</CardTitle>
              <CardDescription>
                Monitor API uptime and performance across your services. 10 monitors on free plan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Enable Better Stack Monitoring</p>
                  <p className="text-sm text-muted-foreground">Start monitoring your critical API endpoints</p>
                </div>
                <Switch checked={betterStackEnabled} onCheckedChange={setBetterStackEnabled} />
              </div>

              {betterStackEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <Input
                      type="password"
                      placeholder="Enter your Better Stack API key"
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
                        Better Stack API docs
                      </a>
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800">
                    <p className="text-sm">
                      <CheckCircle className="h-4 w-4 inline mr-2 text-blue-600" />
                      Monitors these endpoints:
                    </p>
                    <ul className="text-xs text-muted-foreground mt-2 ml-6 space-y-1">
                      <li>• /api/admin/newsletter/send</li>
                      <li>• /api/admin/messaging/contacts</li>
                      <li>• /api/auth/login</li>
                      <li>• /api/admin/permissions</li>
                    </ul>
                  </div>

                  {syncedAt.betterStack && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.betterStack).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3">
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

        <TabsContent value="sentry" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Sentry Configuration</CardTitle>
              <CardDescription>Track errors and performance metrics. 5,000 errors/month on free plan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Enable Sentry Error Tracking</p>
                  <p className="text-sm text-muted-foreground">Get alerted to production errors immediately</p>
                </div>
                <Switch checked={sentryEnabled} onCheckedChange={setSentryEnabled} />
              </div>

              {sentryEnabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Sentry DSN</Label>
                    <Input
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

                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800">
                    <p className="text-sm">
                      <AlertCircle className="h-4 w-4 inline mr-2 text-amber-600" />
                      Free tier includes:
                    </p>
                    <ul className="text-xs text-muted-foreground mt-2 ml-6 space-y-1">
                      <li>• 5,000 errors/month</li>
                      <li>• Performance monitoring</li>
                      <li>• 50 session replays</li>
                      <li>• Error tracking & alerts</li>
                    </ul>
                  </div>

                  {syncedAt.sentry && (
                    <p className="text-xs text-muted-foreground">
                      Last synced: {new Date(syncedAt.sentry).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3">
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
      </Tabs>
    </div>
  )
}
