"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  ArrowLeft, Shield, Check, X, Loader2, RefreshCw, ExternalLink,
  Eye, EyeOff, AlertCircle, Clock, Users, Briefcase, ListTodo,
} from "lucide-react"

interface ZohoConfig {
  id?: string
  clientId: string
  clientSecretMasked: string
  refreshTokenMasked: string
  apiDomain: string
  authStatus: string
  lastAuthAt: string | null
  isActive: boolean
  lastSyncAt: string | null
  lastSyncStatus: string | null
  lastSyncError: string | null
  syncModules: {
    leads: boolean
    deals: boolean
    tasks: boolean
  }
}

interface SyncLog {
  id: string
  type: string
  description: string
  status: string
  details: any
  createdAt: string
}

export default function IntegrationsSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [configured, setConfigured] = useState(false)
  const [config, setConfig] = useState<ZohoConfig | null>(null)
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([])

  // Form state
  const [clientId, setClientId] = useState("")
  const [clientSecret, setClientSecret] = useState("")
  const [refreshToken, setRefreshToken] = useState("")
  const [apiDomain, setApiDomain] = useState("zoho.com")
  const [showSecret, setShowSecret] = useState(false)
  const [showToken, setShowToken] = useState(false)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") setActiveRole("ADMIN")
  }, [activeRole, setActiveRole, userRoles, router])

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings/integrations")
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setConfigured(data.configured)
      setConfig(data.config)
      setSyncLogs(data.syncLogs || [])
      if (data.config) {
        setClientId(data.config.clientId || "")
        setApiDomain(data.config.apiDomain || "zoho.com")
      }
    } catch {
      toast({ title: "Error", description: "Failed to load integration settings", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const handleSave = async () => {
    if (!clientId) {
      toast({ title: "Validation Error", description: "Client ID is required", variant: "destructive" })
      return
    }
    if (!configured && (!clientSecret || !refreshToken)) {
      toast({ title: "Validation Error", description: "Client Secret and Refresh Token are required for initial setup", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/admin/settings/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          clientSecret: clientSecret || undefined,
          refreshToken: refreshToken || undefined,
          apiDomain,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to save")
      }
      toast({ title: "Saved", description: "Zoho CRM credentials saved successfully" })
      setClientSecret("")
      setRefreshToken("")
      await loadConfig()
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const res = await fetch("/api/admin/settings/integrations/test", { method: "POST" })
      const data = await res.json()
      if (data.success) {
        toast({ title: "Connection Successful", description: data.message })
        await loadConfig()
      } else {
        toast({ title: "Connection Failed", description: data.error, variant: "destructive" })
      }
    } catch {
      toast({ title: "Error", description: "Failed to test connection", variant: "destructive" })
    } finally {
      setTesting(false)
    }
  }

  const handleToggleSync = async (module: string, enabled: boolean) => {
    if (!config) return
    const updated = { ...config.syncModules, [module]: enabled }
    try {
      await fetch("/api/admin/settings/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncModules: updated }),
      })
      setConfig({ ...config, syncModules: updated })
    } catch {
      toast({ title: "Error", description: "Failed to update sync settings", variant: "destructive" })
    }
  }

  const handleToggleActive = async (active: boolean) => {
    if (!config) return
    try {
      await fetch("/api/admin/settings/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: active }),
      })
      setConfig({ ...config, isActive: active })
      toast({ title: active ? "Integration Enabled" : "Integration Disabled" })
    } catch {
      toast({ title: "Error", description: "Failed to toggle integration", variant: "destructive" })
    }
  }

  const statusColor = (status: string) => {
    switch (status) {
      case "connected": return "text-green-600 bg-green-50 border-green-200"
      case "error": return "text-red-600 bg-red-50 border-red-200"
      default: return "text-amber-600 bg-amber-50 border-amber-200"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/admin/settings")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
          <p className="text-muted-foreground text-sm">Connect external services to sync data with your platform</p>
        </div>
        {configured && config && (
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={statusColor(config.authStatus)}>
              {config.authStatus === "connected" ? "Connected" : config.authStatus === "error" ? "Error" : "Pending"}
            </Badge>
            <Switch checked={config.isActive} onCheckedChange={handleToggleActive} />
          </div>
        )}
      </div>

      <Tabs defaultValue="zoho" className="space-y-4">
        <TabsList>
          <TabsTrigger value="zoho">Zoho CRM</TabsTrigger>
          <TabsTrigger value="logs">Sync Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="zoho" className="space-y-4">
          {/* Info banner */}
          <Card className="border-blue-200 bg-blue-50/50">
            <CardContent className="pt-4 pb-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                <div className="text-sm text-blue-900 space-y-1">
                  <p className="font-medium">How Zoho CRM sync works</p>
                  <p className="text-blue-700">When users submit papers, register for conferences, or make payments, their data is automatically synced to Zoho CRM as Leads, Deals, and Tasks for your sales team to act on.</p>
                  <a
                    href="https://www.zoho.com/crm/developer/docs/api/v8/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                  >
                    Zoho CRM API Docs <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Credentials */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5" />
                API Credentials
              </CardTitle>
              <CardDescription>
                Create a Self-Client in the{" "}
                <a
                  href="https://api-console.zoho.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-primary"
                >
                  Zoho API Console
                </a>{" "}
                and generate a refresh token with scope <code className="bg-muted px-1 py-0.5 rounded text-xs">ZohoCRM.modules.ALL</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="clientId">Client ID</Label>
                  <Input
                    id="clientId"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="1000.XXXXXXXXXXXXXXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apiDomain">Zoho Domain</Label>
                  <Select value={apiDomain} onValueChange={setApiDomain}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="zoho.com">zoho.com (US)</SelectItem>
                      <SelectItem value="zoho.in">zoho.in (India)</SelectItem>
                      <SelectItem value="zoho.eu">zoho.eu (Europe)</SelectItem>
                      <SelectItem value="zoho.com.au">zoho.com.au (Australia)</SelectItem>
                      <SelectItem value="zoho.jp">zoho.jp (Japan)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clientSecret">Client Secret {configured && <span className="text-xs text-muted-foreground">(leave blank to keep existing)</span>}</Label>
                <div className="relative">
                  <Input
                    id="clientSecret"
                    type={showSecret ? "text" : "password"}
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    placeholder={configured ? config?.clientSecretMasked || "**********" : "Enter client secret"}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowSecret(!showSecret)}
                  >
                    {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="refreshToken">Refresh Token {configured && <span className="text-xs text-muted-foreground">(leave blank to keep existing)</span>}</Label>
                <div className="relative">
                  <Input
                    id="refreshToken"
                    type={showToken ? "text" : "password"}
                    value={refreshToken}
                    onChange={(e) => setRefreshToken(e.target.value)}
                    placeholder={configured ? config?.refreshTokenMasked || "**********" : "1000.XXXXXXXX.XXXXXXXX"}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowToken(!showToken)}
                  >
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                  {configured ? "Update Credentials" : "Save Credentials"}
                </Button>
                {configured && (
                  <Button variant="outline" onClick={handleTest} disabled={testing}>
                    {testing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                    Test Connection
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Sync Modules */}
          {configured && config && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Sync Modules</CardTitle>
                <CardDescription>Choose which CRM modules receive data from your platform</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium">Leads</p>
                      <p className="text-xs text-muted-foreground">New users and paper submitters synced as CRM Leads</p>
                    </div>
                  </div>
                  <Switch
                    checked={config.syncModules.leads}
                    onCheckedChange={(val) => handleToggleSync("leads", val)}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-50 rounded-lg">
                      <Briefcase className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium">Deals</p>
                      <p className="text-xs text-muted-foreground">Paper submissions and registrations synced as Deals with stage tracking</p>
                    </div>
                  </div>
                  <Switch
                    checked={config.syncModules.deals}
                    onCheckedChange={(val) => handleToggleSync("deals", val)}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-50 rounded-lg">
                      <ListTodo className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-medium">Tasks</p>
                      <p className="text-xs text-muted-foreground">Follow-up tasks created for sales team on payment failures and stalled registrations</p>
                    </div>
                  </div>
                  <Switch
                    checked={config.syncModules.tasks}
                    onCheckedChange={(val) => handleToggleSync("tasks", val)}
                  />
                </div>

                {/* Last sync info */}
                {config.lastSyncAt && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                    <Clock className="h-3 w-3" />
                    <span>
                      Last sync: {new Date(config.lastSyncAt).toLocaleString()} -{" "}
                      {config.lastSyncStatus === "success" ? (
                        <span className="text-green-600">Success</span>
                      ) : (
                        <span className="text-red-600">{config.lastSyncError || "Failed"}</span>
                      )}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Sync Mapping Reference */}
          {configured && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Data Mapping</CardTitle>
                <CardDescription>How CMS events map to Zoho CRM records</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 pr-4 font-medium text-muted-foreground">CMS Event</th>
                        <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Zoho Module</th>
                        <th className="text-left py-2 font-medium text-muted-foreground">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      <tr>
                        <td className="py-2 pr-4">User submits paper</td>
                        <td className="py-2 pr-4"><Badge variant="outline">Lead</Badge> + <Badge variant="outline">Deal</Badge></td>
                        <td className="py-2 text-muted-foreground">Lead by email, Deal stage = Submitted</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Paper status changes</td>
                        <td className="py-2 pr-4"><Badge variant="outline">Deal</Badge></td>
                        <td className="py-2 text-muted-foreground">Deal stage updated (Reviewed/Accepted/Rejected)</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">User registers for conference</td>
                        <td className="py-2 pr-4"><Badge variant="outline">Lead</Badge> + <Badge variant="outline">Deal</Badge></td>
                        <td className="py-2 text-muted-foreground">Lead by email, Deal stage = Pending Payment</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Payment completed</td>
                        <td className="py-2 pr-4"><Badge variant="outline">Deal</Badge></td>
                        <td className="py-2 text-muted-foreground">Deal stage = Paid, amount updated</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Payment failed</td>
                        <td className="py-2 pr-4"><Badge variant="outline">Deal</Badge> + <Badge variant="outline">Task</Badge></td>
                        <td className="py-2 text-muted-foreground">Deal stage = Failed, task created for sales follow-up</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Sync Activity Log</CardTitle>
                  <CardDescription>Recent CRM sync events and their status</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={loadConfig}>
                  <RefreshCw className="h-3 w-3 mr-2" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {syncLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No sync activity yet</p>
                  <p className="text-xs mt-1">Logs will appear here once data starts syncing to Zoho CRM</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {syncLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border text-sm">
                      <div className="mt-0.5">
                        {log.status === "connected" || log.status === "success" ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : log.status === "error" ? (
                          <X className="h-4 w-4 text-red-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-amber-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{log.description}</p>
                        {log.details?.error && (
                          <p className="text-xs text-red-600 mt-1">{log.details.error}</p>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
