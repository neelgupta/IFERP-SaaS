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

export default function GeneralSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    timezone: "UTC",
    locale: "en",
    defaultCurrency: "USD",
  })
  const [contactData, setContactData] = useState({
    supportEmail: "",
    contactEmail: "",
  })

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }

    fetchSettings()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchSettings = async () => {
    try {
      const [settingsRes, contactRes] = await Promise.all([
        fetch("/api/admin/organization/settings"),
        fetch("/api/admin/organization/contact"),
      ])

      if (settingsRes.ok) {
        const settings = await settingsRes.json()
        setFormData({
          timezone: settings.timezone || "UTC",
          locale: settings.locale || "en",
          defaultCurrency: settings.defaultCurrency || "USD",
        })
      }

      if (contactRes.ok) {
        const contact = await contactRes.json()
        setContactData({
          supportEmail: contact.supportEmail || "",
          contactEmail: contact.contactEmail || "",
        })
      }
    } catch (error) {
      console.error("[v0] Error fetching settings:", error)
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSettings = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/organization/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to save settings")
      }

      toast({
        title: "Success",
        description: "General settings updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error saving settings:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveContact = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/organization/contact", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactData),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to save contact information")
      }

      toast({
        title: "Success",
        description: "Contact information updated successfully",
      })
    } catch (error) {
      console.error("[v0] Error saving contact info:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save contact information",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-8">Loading settings...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">General Settings</h1>
        <p className="text-muted-foreground mt-2">Configure your organization's basic information and preferences</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Localization & Preferences</CardTitle>
            <CardDescription>Set your organization's timezone, language, and currency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                >
                  <SelectTrigger id="timezone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">Eastern Time</SelectItem>
                    <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                    <SelectItem value="Europe/London">London</SelectItem>
                    <SelectItem value="Europe/Paris">Paris</SelectItem>
                    <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                    <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="locale">Language</Label>
                <Select value={formData.locale} onValueChange={(value) => setFormData({ ...formData, locale: value })}>
                  <SelectTrigger id="locale">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                    <SelectItem value="ja">Japanese</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="currency">Default Currency</Label>
              <Select
                value={formData.defaultCurrency}
                onValueChange={(value) => setFormData({ ...formData, defaultCurrency: value })}
              >
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD - US Dollar</SelectItem>
                  <SelectItem value="EUR">EUR - Euro</SelectItem>
                  <SelectItem value="GBP">GBP - British Pound</SelectItem>
                  <SelectItem value="JPY">JPY - Japanese Yen</SelectItem>
                  <SelectItem value="INR">INR - Indian Rupee</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleSaveSettings} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact Information</CardTitle>
            <CardDescription>Set up contact details for your organization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={contactData.contactEmail}
                  onChange={(e) => setContactData({ ...contactData, contactEmail: e.target.value })}
                  placeholder="contact@example.com"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="support-email">Support Email</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={contactData.supportEmail}
                  onChange={(e) => setContactData({ ...contactData, supportEmail: e.target.value })}
                  placeholder="support@example.com"
                />
              </div>
            </div>

            <Button onClick={handleSaveContact} disabled={saving}>
              {saving ? "Saving..." : "Save Contact Info"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
