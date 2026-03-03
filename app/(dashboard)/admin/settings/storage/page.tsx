"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { HardDrive, Cloud, CheckCircle2, AlertCircle, Loader2, Eye, EyeOff, Info, Server, Database } from "lucide-react"

type StorageProvider =
  | "local"
  | "vercel-blob"
  | "aws-s3"
  | "cloudflare-r2"
  | "digitalocean-spaces"
  | "minio"
  | "custom-s3"

interface StorageConfig {
  provider: StorageProvider
  // S3-compatible settings
  accessKeyId: string
  secretAccessKey: string
  region: string
  bucket: string
  endpoint: string
  // Additional settings
  maxFileSize: number
  allowedFileTypes: string[]
  publicAccess: boolean
  cdnUrl: string
}

const providerOptions = [
  {
    value: "local",
    label: "Self-hosted / Local",
    description: "Store files on your own server",
    icon: Server,
  },
  {
    value: "vercel-blob",
    label: "Vercel Blob",
    description: "Vercel's built-in blob storage",
    icon: Cloud,
    recommended: true,
  },
  {
    value: "aws-s3",
    label: "Amazon S3",
    description: "AWS S3 buckets",
    icon: Cloud,
  },
  {
    value: "cloudflare-r2",
    label: "Cloudflare R2",
    description: "S3-compatible with zero egress fees",
    icon: Cloud,
  },
  {
    value: "digitalocean-spaces",
    label: "DigitalOcean Spaces",
    description: "Simple object storage",
    icon: Database,
  },
  {
    value: "minio",
    label: "MinIO",
    description: "Self-hosted S3-compatible storage",
    icon: Server,
  },
  {
    value: "custom-s3",
    label: "Custom S3-Compatible",
    description: "Wasabi, Backblaze B2, or other",
    icon: Cloud,
  },
]

const regionOptions = [
  { value: "us-east-1", label: "US East (N. Virginia)" },
  { value: "us-west-2", label: "US West (Oregon)" },
  { value: "eu-west-1", label: "Europe (Ireland)" },
  { value: "eu-central-1", label: "Europe (Frankfurt)" },
  { value: "ap-south-1", label: "Asia Pacific (Mumbai)" },
  { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  { value: "ap-northeast-1", label: "Asia Pacific (Tokyo)" },
]

const defaultConfig: StorageConfig = {
  provider: "local",
  accessKeyId: "",
  secretAccessKey: "",
  region: "us-east-1",
  bucket: "",
  endpoint: "",
  maxFileSize: 50,
  allowedFileTypes: ["pdf", "doc", "docx", "jpg", "jpeg", "png", "zip"],
  publicAccess: false,
  cdnUrl: "",
}

export default function StorageSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "success" | "error">("idle")
  const [showSecrets, setShowSecrets] = useState(false)
  const [config, setConfig] = useState<StorageConfig>(defaultConfig)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }

    fetchStorageSettings()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchStorageSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings/storage")
      if (res.ok) {
        const data = await res.json()
        if (data.config) {
          setConfig({ ...defaultConfig, ...data.config })
        }
      }
    } catch (error) {
      console.error("[v0] Error fetching storage settings:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleTestConnection = async () => {
    if (config.provider === "local") {
      setConnectionStatus("success")
      toast({
        title: "Connection successful",
        description: "Local storage is available",
      })
      return
    }

    setTesting(true)
    setConnectionStatus("idle")

    try {
      const res = await fetch("/api/admin/settings/storage/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      const data = await res.json()

      if (res.ok && data.success) {
        setConnectionStatus("success")
        toast({
          title: "Connection successful",
          description: `Successfully connected to ${providerOptions.find((p) => p.value === config.provider)?.label}`,
        })
      } else {
        setConnectionStatus("error")
        toast({
          title: "Connection failed",
          description: data.error || "Could not connect to storage provider",
          variant: "destructive",
        })
      }
    } catch (error) {
      setConnectionStatus("error")
      toast({
        title: "Connection failed",
        description: "An error occurred while testing the connection",
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/settings/storage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to save settings")
      }

      toast({
        title: "Settings saved",
        description: "File storage configuration updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error saving storage settings:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const needsCredentials = config.provider !== "local" && config.provider !== "vercel-blob"
  const needsEndpoint = ["cloudflare-r2", "digitalocean-spaces", "minio", "custom-s3"].includes(config.provider)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading storage settings...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">File Storage</h1>
        <p className="text-muted-foreground mt-2">Configure where uploaded files, images, and documents are stored</p>
      </div>

      <div className="grid gap-6">
        {/* Storage Provider Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="h-5 w-5" />
              Storage Provider
            </CardTitle>
            <CardDescription>
              Choose where to store uploaded files such as paper submissions, images, and attachments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3">
              {providerOptions.map((provider) => {
                const Icon = provider.icon
                const isSelected = config.provider === provider.value
                return (
                  <div
                    key={provider.value}
                    onClick={() => {
                      setConfig({ ...config, provider: provider.value as StorageProvider })
                      setConnectionStatus("idle")
                    }}
                    className={`flex items-center gap-4 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{provider.label}</span>
                        {provider.recommended && (
                          <Badge variant="secondary" className="text-xs">
                            Recommended
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{provider.description}</p>
                    </div>
                    {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Provider Configuration */}
        {config.provider === "vercel-blob" && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Vercel Blob Storage</AlertTitle>
            <AlertDescription>
              Vercel Blob is automatically configured when your project is deployed on Vercel. No additional
              configuration is required. Files are stored securely and served via CDN.
            </AlertDescription>
          </Alert>
        )}

        {needsCredentials && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Provider Credentials
              </CardTitle>
              <CardDescription>
                Enter your {providerOptions.find((p) => p.value === config.provider)?.label} credentials
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {needsEndpoint && (
                <div className="grid gap-2">
                  <Label htmlFor="endpoint">Endpoint URL</Label>
                  <Input
                    id="endpoint"
                    type="url"
                    value={config.endpoint}
                    onChange={(e) => setConfig({ ...config, endpoint: e.target.value })}
                    placeholder={
                      config.provider === "cloudflare-r2"
                        ? "https://<account_id>.r2.cloudflarestorage.com"
                        : config.provider === "digitalocean-spaces"
                          ? "https://<region>.digitaloceanspaces.com"
                          : "https://your-endpoint.com"
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    {config.provider === "cloudflare-r2" && "Find this in your R2 bucket settings"}
                    {config.provider === "digitalocean-spaces" && "Format: https://<region>.digitaloceanspaces.com"}
                    {config.provider === "minio" && "Your MinIO server URL"}
                  </p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="accessKeyId">Access Key ID</Label>
                  <Input
                    id="accessKeyId"
                    type={showSecrets ? "text" : "password"}
                    value={config.accessKeyId}
                    onChange={(e) => setConfig({ ...config, accessKeyId: e.target.value })}
                    placeholder="AKIA..."
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="secretAccessKey">Secret Access Key</Label>
                  <div className="relative">
                    <Input
                      id="secretAccessKey"
                      type={showSecrets ? "text" : "password"}
                      value={config.secretAccessKey}
                      onChange={(e) => setConfig({ ...config, secretAccessKey: e.target.value })}
                      placeholder="••••••••••••"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowSecrets(!showSecrets)}
                    >
                      {showSecrets ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>

              {config.provider === "aws-s3" && (
                <div className="grid gap-2">
                  <Label htmlFor="region">Region</Label>
                  <Select value={config.region} onValueChange={(value) => setConfig({ ...config, region: value })}>
                    <SelectTrigger id="region">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {regionOptions.map((region) => (
                        <SelectItem key={region.value} value={region.value}>
                          {region.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor="bucket">Bucket Name</Label>
                <Input
                  id="bucket"
                  value={config.bucket}
                  onChange={(e) => setConfig({ ...config, bucket: e.target.value })}
                  placeholder="my-organization-files"
                />
              </div>

              <Separator />

              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={testing || !config.bucket || !config.accessKeyId || !config.secretAccessKey}
                >
                  {testing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    "Test Connection"
                  )}
                </Button>
                {connectionStatus === "success" && (
                  <span className="flex items-center gap-1 text-sm text-green-600">
                    <CheckCircle2 className="h-4 w-4" />
                    Connected successfully
                  </span>
                )}
                {connectionStatus === "error" && (
                  <span className="flex items-center gap-1 text-sm text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    Connection failed
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upload Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Upload Settings</CardTitle>
            <CardDescription>Configure file upload limits and allowed types</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="maxFileSize">Maximum File Size (MB)</Label>
                <Input
                  id="maxFileSize"
                  type="number"
                  min={1}
                  max={500}
                  value={config.maxFileSize}
                  onChange={(e) => setConfig({ ...config, maxFileSize: Number.parseInt(e.target.value) || 50 })}
                />
                <p className="text-xs text-muted-foreground">Maximum size for individual file uploads</p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="cdnUrl">CDN URL (Optional)</Label>
                <Input
                  id="cdnUrl"
                  type="url"
                  value={config.cdnUrl}
                  onChange={(e) => setConfig({ ...config, cdnUrl: e.target.value })}
                  placeholder="https://cdn.yourdomain.com"
                />
                <p className="text-xs text-muted-foreground">Custom CDN URL for serving files</p>
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Allowed File Types</Label>
              <div className="flex flex-wrap gap-2">
                {["pdf", "doc", "docx", "jpg", "jpeg", "png", "gif", "zip", "rar", "xlsx", "pptx"].map((type) => {
                  const isAllowed = config.allowedFileTypes.includes(type)
                  return (
                    <Badge
                      key={type}
                      variant={isAllowed ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => {
                        setConfig({
                          ...config,
                          allowedFileTypes: isAllowed
                            ? config.allowedFileTypes.filter((t) => t !== type)
                            : [...config.allowedFileTypes, type],
                        })
                      }}
                    >
                      .{type}
                    </Badge>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">Click to toggle allowed file extensions</p>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Public Access</Label>
                <p className="text-sm text-muted-foreground">Allow files to be accessed without authentication</p>
              </div>
              <Switch
                checked={config.publicAccess}
                onCheckedChange={(checked) => setConfig({ ...config, publicAccess: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={() => router.push("/admin/settings")}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Configuration"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
