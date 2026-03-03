"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Upload, Palette, Save, Eye, X, AlertCircle, CheckCircle2, Sparkles } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"

interface TenantConfig {
  id: string
  brandName: string
  logoUrl: string | null
  faviconUrl?: string | null
  primaryColor: string | null
  secondaryColor: string | null
  accentColor?: string | null
  supportEmail: string
  contactEmail: string
  plan?: string
}

interface BrandingSettingsProps {
  tenant: TenantConfig
}

export function BrandingSettings({ tenant }: BrandingSettingsProps) {
  const [brandName, setBrandName] = useState(tenant.brandName)
  const [logoUrl, setLogoUrl] = useState(tenant.logoUrl || "")
  const [faviconUrl, setFaviconUrl] = useState(tenant.faviconUrl || "")
  const [primaryColor, setPrimaryColor] = useState(tenant.primaryColor || "#3B82F6")
  const [secondaryColor, setSecondaryColor] = useState(tenant.secondaryColor || "#10B981")
  const [accentColor, setAccentColor] = useState(tenant.accentColor || "#F59E0B")
  const [supportEmail, setSupportEmail] = useState(tenant.supportEmail)
  const [contactEmail, setContactEmail] = useState(tenant.contactEmail)
  const [isLoading, setIsLoading] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const { toast } = useToast()

  const markAsChanged = () => {
    if (!hasChanges) setHasChanges(true)
  }

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      })
      return
    }

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      })
      return
    }

    // TODO: Implement actual file upload to Vercel Blob
    const reader = new FileReader()
    reader.onloadend = () => {
      setLogoUrl(reader.result as string)
      markAsChanged()
      toast({
        title: "Logo uploaded",
        description: "Your logo has been uploaded successfully",
      })
    }
    reader.readAsDataURL(file)
  }

  const handleFaviconUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 1 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a favicon smaller than 1MB",
        variant: "destructive",
      })
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      setFaviconUrl(reader.result as string)
      markAsChanged()
      toast({
        title: "Favicon uploaded",
        description: "Your favicon has been uploaded successfully",
      })
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/organization/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName,
          logoUrl,
          faviconUrl,
          primaryColor,
          secondaryColor,
          accentColor,
          supportEmail,
          contactEmail,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update branding")
      }

      setHasChanges(false)
      toast({
        title: "Branding updated",
        description: "Your organization branding has been updated successfully",
      })

      setTimeout(() => window.location.reload(), 1000)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update branding. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const calculateCompleteness = () => {
    let completed = 0
    const total = 7
    if (brandName) completed++
    if (logoUrl) completed++
    if (faviconUrl) completed++
    if (primaryColor) completed++
    if (secondaryColor) completed++
    if (supportEmail) completed++
    if (contactEmail) completed++
    return Math.round((completed / total) * 100)
  }

  const completeness = calculateCompleteness()

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Branding Status
              </CardTitle>
              <CardDescription>Your white-label configuration progress</CardDescription>
            </div>
            <Badge variant={tenant.plan === "ENTERPRISE" || tenant.plan === "PRO" ? "default" : "secondary"}>
              {tenant.plan || "PRO"} Plan
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Completeness</span>
              <span className="text-sm font-bold">{completeness}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all duration-500" style={{ width: `${completeness}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              {[
                { label: "Brand Name", value: !!brandName },
                { label: "Logo", value: !!logoUrl },
                { label: "Favicon", value: !!faviconUrl },
                { label: "Colors", value: !!(primaryColor && secondaryColor) },
                { label: "Support Email", value: !!supportEmail },
                { label: "Contact Email", value: !!contactEmail },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  {item.value ? (
                    <CheckCircle2 className="h-3 w-3 text-green-500" />
                  ) : (
                    <AlertCircle className="h-3 w-3 text-muted-foreground" />
                  )}
                  <span className={item.value ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {hasChanges && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>You have unsaved changes. Remember to save your branding updates.</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="identity" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="identity">Identity</TabsTrigger>
          <TabsTrigger value="colors">Colors</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
        </TabsList>

        <TabsContent value="identity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Brand Name</CardTitle>
              <CardDescription>Your organization name as it appears throughout the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                value={brandName}
                onChange={(e) => {
                  setBrandName(e.target.value)
                  markAsChanged()
                }}
                placeholder="Organization Name"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Logo</CardTitle>
              <CardDescription>
                Upload your organization logo. Recommended size: 200x60px (PNG, JPG, or SVG)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {logoUrl && (
                <div className="relative border rounded-lg p-4 bg-muted/30">
                  <img src={logoUrl || "/placeholder.svg"} alt="Logo preview" className="h-16 w-auto object-contain" />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      setLogoUrl("")
                      markAsChanged()
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <div>
                <Label htmlFor="logo-upload" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted/50 transition-colors w-fit">
                    <Upload className="h-4 w-4" />
                    <span>{logoUrl ? "Change Logo" : "Upload Logo"}</span>
                  </div>
                </Label>
                <Input id="logo-upload" type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                <p className="text-xs text-muted-foreground mt-2">Maximum file size: 5MB</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Favicon</CardTitle>
              <CardDescription>
                Upload a favicon for browser tabs. Recommended size: 32x32px (PNG or ICO)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {faviconUrl && (
                <div className="relative border rounded-lg p-4 bg-muted/30 w-fit">
                  <img
                    src={faviconUrl || "/placeholder.svg"}
                    alt="Favicon preview"
                    className="h-8 w-8 object-contain"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6"
                    onClick={() => {
                      setFaviconUrl("")
                      markAsChanged()
                    }}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
              <div>
                <Label htmlFor="favicon-upload" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted/50 transition-colors w-fit">
                    <Upload className="h-4 w-4" />
                    <span>{faviconUrl ? "Change Favicon" : "Upload Favicon"}</span>
                  </div>
                </Label>
                <Input
                  id="favicon-upload"
                  type="file"
                  accept="image/png,image/x-icon,image/svg+xml"
                  className="hidden"
                  onChange={handleFaviconUpload}
                />
                <p className="text-xs text-muted-foreground mt-2">Maximum file size: 1MB</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="colors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Color Scheme
                </div>
              </CardTitle>
              <CardDescription>
                Customize your brand colors. These colors will be applied throughout the platform
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="primary-color"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => {
                        setPrimaryColor(e.target.value)
                        markAsChanged()
                      }}
                      className="w-16 h-10"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => {
                        setPrimaryColor(e.target.value)
                        markAsChanged()
                      }}
                      placeholder="#3B82F6"
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="secondary-color"
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => {
                        setSecondaryColor(e.target.value)
                        markAsChanged()
                      }}
                      className="w-16 h-10"
                    />
                    <Input
                      value={secondaryColor}
                      onChange={(e) => {
                        setSecondaryColor(e.target.value)
                        markAsChanged()
                      }}
                      placeholder="#10B981"
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="accent-color">Accent Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="accent-color"
                      type="color"
                      value={accentColor}
                      onChange={(e) => {
                        setAccentColor(e.target.value)
                        markAsChanged()
                      }}
                      className="w-16 h-10"
                    />
                    <Input
                      value={accentColor}
                      onChange={(e) => {
                        setAccentColor(e.target.value)
                        markAsChanged()
                      }}
                      placeholder="#F59E0B"
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-6 space-y-4 bg-background">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Live Preview</p>
                  <Badge variant="outline">Interactive</Badge>
                </div>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div
                      className="h-20 flex-1 rounded-md border-2 flex items-center justify-center text-xs font-medium text-white transition-all"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Primary
                    </div>
                    <div
                      className="h-20 flex-1 rounded-md border-2 flex items-center justify-center text-xs font-medium text-white transition-all"
                      style={{ backgroundColor: secondaryColor }}
                    >
                      Secondary
                    </div>
                    <div
                      className="h-20 flex-1 rounded-md border-2 flex items-center justify-center text-xs font-medium text-white transition-all"
                      style={{ backgroundColor: accentColor }}
                    >
                      Accent
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button style={{ backgroundColor: primaryColor, borderColor: primaryColor }} className="flex-1">
                      Primary Button
                    </Button>
                    <Button
                      variant="outline"
                      style={{ borderColor: secondaryColor, color: secondaryColor }}
                      className="flex-1 bg-transparent"
                    >
                      Secondary Button
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>Email addresses shown to users for support and general inquiries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="support-email">Support Email</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => {
                    setSupportEmail(e.target.value)
                    markAsChanged()
                  }}
                  placeholder="support@example.com"
                />
                <p className="text-xs text-muted-foreground">Used for support tickets and help requests</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value)
                    markAsChanged()
                  }}
                  placeholder="contact@example.com"
                />
                <p className="text-xs text-muted-foreground">Used for general inquiries and notifications</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex gap-3 sticky bottom-6 bg-background/95 backdrop-blur p-4 border rounded-lg">
        <Button onClick={handleSave} disabled={isLoading || !hasChanges} className="flex-1 sm:flex-none">
          <Save className="h-4 w-4 mr-2" />
          {isLoading ? "Saving..." : "Save Changes"}
        </Button>
        <Button variant="outline" onClick={() => setPreviewMode(!previewMode)} className="flex-1 sm:flex-none">
          <Eye className="h-4 w-4 mr-2" />
          {previewMode ? "Exit Preview" : "Preview"}
        </Button>
        {hasChanges && (
          <Button variant="ghost" onClick={() => window.location.reload()} className="flex-1 sm:flex-none">
            Cancel
          </Button>
        )}
      </div>
    </div>
  )
}
