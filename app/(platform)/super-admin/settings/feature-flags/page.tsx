"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Icons } from "@/components/icons"
import { AlertTriangle, RefreshCw } from "lucide-react"

interface FeatureFlag {
  id: string
  key: string
  name: string
  description: string | null
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fetchFlags = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch("/api/admin/feature-flags")
      if (!response.ok) throw new Error("Failed to fetch feature flags")
      const data = await response.json()
      setFlags(data.flags || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFlags()
  }, [])

  const toggleFlag = async (key: string, enabled: boolean) => {
    try {
      setUpdating(key)
      const response = await fetch(`/api/admin/feature-flags/${key}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      })
      if (!response.ok) throw new Error("Failed to update feature flag")
      setFlags((prev) => prev.map((flag) => (flag.key === key ? { ...flag, enabled } : flag)))
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
      // Revert on error
      fetchFlags()
    } finally {
      setUpdating(null)
    }
  }

  const getFlagIcon = (key: string) => {
    switch (key) {
      case "SIDEBAR_TOOLTIPS":
        return <Icons.messageSquare className="h-5 w-5" />
      case "NEW_WORKFLOW_SYSTEM":
        return <Icons.workflow className="h-5 w-5" />
      case "BLIND_REVIEW_MODE":
        return <Icons.eyeOff className="h-5 w-5" />
      case "VIRTUAL_EVENT_CHALLENGES":
        return <Icons.trophy className="h-5 w-5" />
      case "AUTO_CERTIFICATE_GENERATION":
        return <Icons.award className="h-5 w-5" />
      case "TWO_PASS_REGISTRATION":
        return <Icons.ticket className="h-5 w-5" />
      default:
        return <Icons.toggleLeft className="h-5 w-5" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Feature Toggles</h1>
          <p className="text-muted-foreground mt-2">Enable or disable platform features without code deployment</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchFlags} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Alert variant="destructive" className="border-amber-500 bg-amber-50 text-amber-900">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-900">Production Warning</AlertTitle>
        <AlertDescription className="text-amber-800">
          Changes to feature flags take effect immediately across all users. Test thoroughly before enabling new
          features in production.
        </AlertDescription>
      </Alert>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div>
                      <Skeleton className="h-5 w-40 mb-2" />
                      <Skeleton className="h-4 w-64" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
              </CardHeader>
            </Card>
          ))
        ) : flags.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <Icons.toggleLeft className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No feature flags configured</p>
            </CardContent>
          </Card>
        ) : (
          flags.map((flag) => (
            <Card key={flag.id} className={flag.enabled ? "border-green-200 bg-green-50/50" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        flag.enabled ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {getFlagIcon(flag.key)}
                    </div>
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {flag.name}
                        <Badge variant={flag.enabled ? "default" : "secondary"}>
                          {flag.enabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {flag.description || `Feature flag: ${flag.key}`}
                      </CardDescription>
                      <p className="text-xs text-muted-foreground mt-1">
                        Key: <code className="bg-muted px-1 rounded">{flag.key}</code>
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={flag.enabled}
                    onCheckedChange={(checked) => toggleFlag(flag.key, checked)}
                    disabled={updating === flag.key}
                  />
                </div>
              </CardHeader>
            </Card>
          ))
        )}
      </div>

      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-base">How to use feature flags in code</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="bg-background p-4 rounded-lg text-sm overflow-x-auto">
            {`import { useFeatureFlag } from '@/hooks/use-feature-flag'

function MyComponent() {
  const { enabled, loading } = useFeatureFlag('SIDEBAR_TOOLTIPS')
  
  if (loading) return <Skeleton />
  
  if (enabled) {
    return <NewFeature />
  }
  
  return <OldFeature />
}`}
          </pre>
        </CardContent>
      </Card>
    </div>
  )
}
