"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Loader2, TrendingUp, Clock, CheckCircle2, AlertCircle } from "lucide-react"
import { formatAmount } from "@/lib/services/currency-service"

interface ExchangeRateConfig {
  id?: string
  managementMode: "manual" | "api"
  apiProvider?: string
  apiKey?: string
  updateFrequency?: string
  updateTime?: string
  markupPercentage?: number
  changeThreshold?: number
  requireApproval?: boolean
  pendingRate?: number
  pendingRateSource?: string
  pendingRateFetchedAt?: string
}

interface ExchangeRateHistory {
  id: string
  rate: number
  source: string
  updatedBy?: string
  notes?: string
  createdAt: string
}

export default function ExchangeRatesPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testingApi, setTestingApi] = useState(false)
  const [currentRate, setCurrentRate] = useState(83.0)
  const [config, setConfig] = useState<ExchangeRateConfig>({
    managementMode: "manual",
    requireApproval: true,
    updateFrequency: "daily",
    updateTime: "10:00",
    markupPercentage: 0,
    changeThreshold: 0.5,
  })
  const [history, setHistory] = useState<ExchangeRateHistory[]>([])
  const [manualRate, setManualRate] = useState("")
  const [notes, setNotes] = useState("")
  const [configChanges, setConfigChanges] = useState<Partial<ExchangeRateConfig>>({})

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      console.log("[v0] Loading exchange rate data...")
      const [rateRes, configRes, historyRes] = await Promise.all([
        fetch("/api/admin/exchange-rates/current"),
        fetch("/api/admin/exchange-rates/config"),
        fetch("/api/admin/exchange-rates/history"),
      ])

      if (rateRes.status === 401 || configRes.status === 401 || historyRes.status === 401) {
        router.push("/admin")
        toast({
          title: "Access Denied",
          description: "You don't have permission to access exchange rate settings",
          variant: "destructive",
        })
        return
      }

      if (rateRes.ok) {
        const { rate } = await rateRes.json()
        setCurrentRate(rate)
        setManualRate(rate.toString())
        console.log("[v0] Current rate loaded:", rate)
      }

      if (configRes.ok) {
        const data = await configRes.json()
        setConfig(data.config)
        console.log("[v0] Config loaded:", data.config)
      }

      if (historyRes.ok) {
        const data = await historyRes.json()
        setHistory(data.history || [])
        console.log("[v0] History loaded:", data.history?.length || 0, "records")
      }
    } catch (error) {
      console.error("[v0] Error loading exchange rate data:", error)
      toast({
        title: "Error",
        description: "Failed to load exchange rate data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const saveManualRate = async () => {
    if (!manualRate || isNaN(Number(manualRate))) {
      toast({
        title: "Invalid Rate",
        description: "Please enter a valid number",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      console.log("[v0] Saving manual rate:", manualRate)
      const response = await fetch("/api/admin/exchange-rates/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rate: Number(manualRate),
          notes,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Manual rate saved successfully:", data)
        await loadData()
        setNotes("")
        toast({
          title: "Success",
          description: "Exchange rate updated successfully",
        })
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to save rate")
      }
    } catch (error) {
      console.error("[v0] Error saving rate:", error)
      toast({
        title: "Error",
        description: String(error),
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const saveConfig = async () => {
    setSaving(true)
    try {
      console.log("[v0] Saving config:", { ...config, ...configChanges })
      const updateData = { ...config, ...configChanges }
      // Never send full config with masked API key - only send changed values with new API key if provided
      const payload = {
        managementMode: updateData.managementMode,
        ...(configChanges.apiProvider && { apiProvider: configChanges.apiProvider }),
        ...(configChanges.apiKey && { apiKey: configChanges.apiKey }),
        ...(configChanges.updateFrequency && { updateFrequency: configChanges.updateFrequency }),
        ...(configChanges.updateTime && { updateTime: configChanges.updateTime }),
        ...(configChanges.markupPercentage !== undefined && { markupPercentage: configChanges.markupPercentage }),
        ...(configChanges.changeThreshold !== undefined && { changeThreshold: configChanges.changeThreshold }),
        ...(configChanges.requireApproval !== undefined && { requireApproval: configChanges.requireApproval }),
      }

      const response = await fetch("/api/admin/exchange-rates/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Config saved successfully")
        setConfig(data.config)
        setConfigChanges({})
        toast({
          title: "Success",
          description: "Configuration updated successfully",
        })
      } else {
        const error = await response.json()
        throw new Error(error.error || "Failed to save configuration")
      }
    } catch (error) {
      console.error("[v0] Error saving config:", error)
      toast({
        title: "Error",
        description: String(error),
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const testApiConnection = async () => {
    if (!configChanges.apiKey || !configChanges.apiProvider) {
      toast({
        title: "Missing Information",
        description: "Please enter API provider and key first",
        variant: "destructive",
      })
      return
    }

    setTestingApi(true)
    try {
      console.log("[v0] Testing API connection...")
      const response = await fetch("/api/admin/exchange-rates/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: configChanges.apiKey,
          apiProvider: configChanges.apiProvider,
        }),
      })

      const data = await response.json()
      console.log("[v0] API test response:", data)

      if (data.success) {
        toast({
          title: "Success",
          description: `API connection successful! Rate: 1 USD = ${data.rate?.toFixed(2)} INR`,
        })
      } else {
        throw new Error(data.message || "API test failed")
      }
    } catch (error) {
      console.error("[v0] Error testing API:", error)
      toast({
        title: "API Test Failed",
        description: String(error),
        variant: "destructive",
      })
    } finally {
      setTestingApi(false)
    }
  }

  const quickSetRate = (rate: number) => {
    setManualRate(rate.toString())
  }

  const updateConfigField = (key: keyof ExchangeRateConfig, value: any) => {
    setConfig({ ...config, [key]: value })
    setConfigChanges({ ...configChanges, [key]: value })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Exchange Rate Management</h1>
        <p className="text-muted-foreground">Manage USD to INR exchange rate</p>
      </div>

      {/* Current Rate Display */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Current Exchange Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold">1 USD = {currentRate.toFixed(2)} INR</div>
          <p className="text-sm text-muted-foreground mt-2">
            Last updated: {history[0]?.createdAt ? new Date(history[0].createdAt).toLocaleString() : "Never"}
          </p>
          {history[0]?.updatedBy && <p className="text-sm text-muted-foreground">Updated by: {history[0].updatedBy}</p>}
          {config.managementMode === "api" && (
            <div className="flex items-center gap-2 mt-3 text-sm text-green-600">
              <CheckCircle2 className="h-4 w-4" />
              Automatic updates enabled - Next update: {config.updateFrequency}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Management Mode Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Rate Management Method</CardTitle>
          <CardDescription>Choose how exchange rates are managed</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={config.managementMode}
            onValueChange={(value) => updateConfigField("managementMode", value as "manual" | "api")}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="manual" id="manual" />
              <Label htmlFor="manual" className="font-normal cursor-pointer">
                Manual Entry - Full control over rates
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="api" id="api" />
              <Label htmlFor="api" className="font-normal cursor-pointer">
                Automatic API Updates - Fetches live market rates
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Manual Mode UI */}
      {config.managementMode === "manual" && (
        <Card>
          <CardHeader>
            <CardTitle>Manual Exchange Rate Entry</CardTitle>
            <CardDescription>Set exchange rate manually</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Rate Input */}
            <div className="space-y-2">
              <Label htmlFor="manual-rate">1 USD = ___ INR</Label>
              <div className="flex gap-2">
                <Input
                  id="manual-rate"
                  type="number"
                  step="0.01"
                  value={manualRate}
                  onChange={(e) => setManualRate(e.target.value)}
                  placeholder="83.00"
                  className="max-w-xs"
                />
                <Button onClick={saveManualRate} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Update Rate
                </Button>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <Label>Quick Presets</Label>
              <div className="flex flex-wrap gap-2">
                {[80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90].map((rate) => (
                  <Button key={rate} variant="outline" size="sm" onClick={() => quickSetRate(rate)}>
                    {rate}
                  </Button>
                ))}
              </div>
            </div>

            {/* Conversion Preview */}
            <div className="space-y-2">
              <Label>Conversion Preview</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[100, 250, 500, 1000].map((usd) => (
                  <div key={usd} className="p-3 border rounded-lg bg-muted/30">
                    <div className="text-sm text-muted-foreground">${usd} USD</div>
                    <div className="text-lg font-semibold">{formatAmount((Number(manualRate) || 0) * usd, "INR")}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Update Notes (optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Adjusted for currency volatility"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* API Mode UI */}
      {config.managementMode === "api" && (
        <Card>
          <CardHeader>
            <CardTitle>Automatic API Updates</CardTitle>
            <CardDescription>Configure automatic exchange rate fetching</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 border border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800 rounded-lg">
              <p className="text-sm text-blue-900 dark:text-blue-100">
                Manual entry is disabled when API mode is active. Switch to Manual mode to set rates manually.
              </p>
            </div>

            {/* API Provider */}
            <div className="space-y-2">
              <Label htmlFor="api-provider">API Provider</Label>
              <Select
                value={configChanges.apiProvider || config.apiProvider || ""}
                onValueChange={(value) => updateConfigField("apiProvider", value)}
              >
                <SelectTrigger id="api-provider">
                  <SelectValue placeholder="Select API provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="exchangerate-api">Exchangerate-API</SelectItem>
                  <SelectItem value="fixer">Fixer.io</SelectItem>
                  <SelectItem value="openexchange">Open Exchange Rates</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Exchangerate-API recommended (1500 free requests/month)</p>
            </div>

            {/* API Key */}
            <div className="space-y-2">
              <Label htmlFor="api-key">API Key</Label>
              <Input
                id="api-key"
                type="password"
                value={configChanges.apiKey || ""}
                onChange={(e) => updateConfigField("apiKey", e.target.value)}
                placeholder="Enter your API key"
              />
              <p className="text-xs text-muted-foreground">Get free API key from exchangerate-api.com</p>
            </div>

            {/* Test API Button */}
            {(configChanges.apiKey || config.apiKey) && (
              <Button
                onClick={testApiConnection}
                disabled={testingApi}
                variant="outline"
                className="w-full bg-transparent"
              >
                {testingApi ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Test API Connection
              </Button>
            )}

            {/* Update Frequency */}
            <div className="space-y-2">
              <Label htmlFor="frequency">Update Frequency</Label>
              <Select
                value={configChanges.updateFrequency || config.updateFrequency || ""}
                onValueChange={(value) => updateConfigField("updateFrequency", value)}
              >
                <SelectTrigger id="frequency">
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Update Time */}
            <div className="space-y-2">
              <Label htmlFor="update-time">Update Time (UTC)</Label>
              <Input
                id="update-time"
                type="time"
                value={configChanges.updateTime || config.updateTime || "10:00"}
                onChange={(e) => updateConfigField("updateTime", e.target.value)}
              />
            </div>

            {/* Markup Percentage */}
            <div className="space-y-2">
              <Label htmlFor="markup">Markup Percentage (%)</Label>
              <Input
                id="markup"
                type="number"
                step="0.1"
                min="0"
                value={
                  configChanges.markupPercentage !== undefined
                    ? configChanges.markupPercentage
                    : config.markupPercentage || 0
                }
                onChange={(e) => updateConfigField("markupPercentage", Number(e.target.value))}
                placeholder="2.0"
              />
              <p className="text-sm text-muted-foreground">Add a percentage cushion to protect against volatility</p>
              {(configChanges.markupPercentage !== undefined || config.markupPercentage) && (
                <p className="text-sm font-medium">
                  Rate will be:{" "}
                  {(
                    currentRate *
                    (1 +
                      ((configChanges.markupPercentage !== undefined
                        ? configChanges.markupPercentage
                        : config.markupPercentage) || 0) /
                        100)
                  ).toFixed(2)}{" "}
                  INR
                </p>
              )}
            </div>

            {/* Change Threshold */}
            <div className="space-y-2">
              <Label htmlFor="threshold">Minimum Change Threshold (%)</Label>
              <Input
                id="threshold"
                type="number"
                step="0.1"
                min="0"
                value={
                  configChanges.changeThreshold !== undefined
                    ? configChanges.changeThreshold
                    : config.changeThreshold || 0.5
                }
                onChange={(e) => updateConfigField("changeThreshold", Number(e.target.value))}
              />
              <p className="text-sm text-muted-foreground">Only update if rate changes by at least this percentage</p>
            </div>

            {/* Require Approval */}
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="approval">Require Admin Approval</Label>
                <p className="text-sm text-muted-foreground">Admin must approve rate updates before applying</p>
              </div>
              <Switch
                id="approval"
                checked={
                  configChanges.requireApproval !== undefined
                    ? configChanges.requireApproval
                    : config.requireApproval || false
                }
                onCheckedChange={(checked) => updateConfigField("requireApproval", checked)}
              />
            </div>

            <Button onClick={saveConfig} disabled={saving} className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save API Configuration
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Rate History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Rate History
          </CardTitle>
          <CardDescription>Recent exchange rate changes (last 30 updates)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {history && history.length > 0 ? (
              history.slice(0, 10).map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition"
                >
                  <div className="flex-1">
                    <div className="font-medium">1 USD = {record.rate.toFixed(2)} INR</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(record.createdAt).toLocaleString()}
                      {record.updatedBy && ` • ${record.updatedBy}`}
                    </div>
                    {record.notes && <div className="text-sm text-muted-foreground italic">{record.notes}</div>}
                  </div>
                  <div className="text-sm font-medium capitalize bg-muted px-2 py-1 rounded">{record.source}</div>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center p-8 text-muted-foreground">
                <AlertCircle className="h-4 w-4 mr-2" />
                No rate history available
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
