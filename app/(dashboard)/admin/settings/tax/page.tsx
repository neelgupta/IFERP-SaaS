"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/contexts/auth-context"
import { Loader2, Receipt, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface TaxConfig {
  id?: string
  country: string
  taxName: string
  taxRate: number
  isInclusive: boolean
  isEnabled: boolean
  gstin?: string
  hsnCode?: string
  stateOfSupply?: string
  organizationName?: string
  organizationAddress?: string
  panNumber?: string
  studentExemption: boolean
  eduInstitutionExemption: boolean
}

export default function TaxConfigPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { userRoles, isLoading: authLoading } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [permissionChecked, setPermissionChecked] = useState(false)
  const [indiaConfig, setIndiaConfig] = useState<TaxConfig>({
    country: "IN",
    taxName: "GST",
    taxRate: 18,
    isInclusive: false,
    isEnabled: false,
    hsnCode: "999293",
    studentExemption: true,
    eduInstitutionExemption: false,
  })

  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) return

    // Check permissions only after auth is ready
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }

    // Permission granted, mark as checked and load data
    setPermissionChecked(true)
    loadTaxConfig()
  }, [authLoading, userRoles, router])

  const loadTaxConfig = async () => {
    try {
      const response = await fetch("/api/admin/tax-config/IN")
      if (response.ok) {
        const data = await response.json()
        if (data.config) {
          setIndiaConfig(data.config)
        }
      }
    } catch (error) {
      console.error("[v0] Error loading tax config:", error)
    } finally {
      setLoading(false)
    }
  }

  const saveTaxConfig = async () => {
    setSaving(true)
    try {
      const response = await fetch("/api/admin/tax-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(indiaConfig),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Tax configuration saved successfully",
        })
        await loadTaxConfig()
      } else {
        throw new Error("Failed to save")
      }
    } catch (error) {
      console.error("[v0] Error saving tax config:", error)
      toast({
        title: "Error",
        description: "Failed to save tax configuration",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const calculatePreview = (amount: number) => {
    if (!indiaConfig.isEnabled) return { base: amount, tax: 0, total: amount }

    if (indiaConfig.isInclusive) {
      const base = amount / (1 + indiaConfig.taxRate / 100)
      const tax = amount - base
      return { base, tax, total: amount }
    } else {
      const tax = amount * (indiaConfig.taxRate / 100)
      return { base: amount, tax, total: amount + tax }
    }
  }

  const preview = calculatePreview(18000)

  if (authLoading || !permissionChecked || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tax Configuration</h1>
        <p className="text-muted-foreground">Configure tax settings for different regions</p>
      </div>

      <Tabs defaultValue="india" className="w-full">
        <TabsList>
          <TabsTrigger value="india">India (GST)</TabsTrigger>
          <TabsTrigger value="international">International</TabsTrigger>
        </TabsList>

        <TabsContent value="india" className="space-y-4 mt-6">
          {/* Enable/Disable GST */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Receipt className="h-5 w-5" />
                    India GST Configuration
                  </CardTitle>
                  <CardDescription>Configure Goods and Services Tax for India</CardDescription>
                </div>
                <Switch
                  checked={indiaConfig.isEnabled}
                  onCheckedChange={(checked) => setIndiaConfig({ ...indiaConfig, isEnabled: checked })}
                />
              </div>
            </CardHeader>

            {indiaConfig.isEnabled && (
              <CardContent className="space-y-6">
                {/* GST Rate */}
                <div className="space-y-2">
                  <Label htmlFor="gst-rate">GST Rate (%)</Label>
                  <Input
                    id="gst-rate"
                    type="number"
                    step="0.01"
                    value={indiaConfig.taxRate}
                    onChange={(e) => setIndiaConfig({ ...indiaConfig, taxRate: Number(e.target.value) })}
                    className="max-w-xs"
                  />
                  <p className="text-sm text-muted-foreground">Standard rate for educational services is 18%</p>
                </div>

                {/* Tax Treatment */}
                <div className="space-y-2">
                  <Label>Tax Treatment</Label>
                  <RadioGroup
                    value={indiaConfig.isInclusive ? "inclusive" : "additive"}
                    onValueChange={(value) => setIndiaConfig({ ...indiaConfig, isInclusive: value === "inclusive" })}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="inclusive" id="inclusive" />
                      <Label htmlFor="inclusive" className="font-normal cursor-pointer">
                        Tax Inclusive - Price includes GST (e.g., ₹18,000 total includes ₹2,745 GST)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="additive" id="additive" />
                      <Label htmlFor="additive" className="font-normal cursor-pointer">
                        Tax Additive - GST added to price (e.g., ₹18,000 + ₹3,240 GST = ₹21,240 total)
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Organization Details */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Organization Details</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="gstin">GSTIN</Label>
                      <Input
                        id="gstin"
                        value={indiaConfig.gstin || ""}
                        onChange={(e) => setIndiaConfig({ ...indiaConfig, gstin: e.target.value })}
                        placeholder="29ABCDE1234F1Z5"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="hsn">HSN/SAC Code</Label>
                      <Input
                        id="hsn"
                        value={indiaConfig.hsnCode || ""}
                        onChange={(e) => setIndiaConfig({ ...indiaConfig, hsnCode: e.target.value })}
                        placeholder="999293"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="org-name">Organization Name</Label>
                      <Input
                        id="org-name"
                        value={indiaConfig.organizationName || ""}
                        onChange={(e) => setIndiaConfig({ ...indiaConfig, organizationName: e.target.value })}
                        placeholder="Your Organization Name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="pan">PAN Number</Label>
                      <Input
                        id="pan"
                        value={indiaConfig.panNumber || ""}
                        onChange={(e) => setIndiaConfig({ ...indiaConfig, panNumber: e.target.value })}
                        placeholder="ABCDE1234F"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="state">State of Supply</Label>
                      <Input
                        id="state"
                        value={indiaConfig.stateOfSupply || ""}
                        onChange={(e) => setIndiaConfig({ ...indiaConfig, stateOfSupply: e.target.value })}
                        placeholder="Karnataka"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Organization Address</Label>
                    <Textarea
                      id="address"
                      value={indiaConfig.organizationAddress || ""}
                      onChange={(e) => setIndiaConfig({ ...indiaConfig, organizationAddress: e.target.value })}
                      rows={3}
                      placeholder="Complete address for invoice"
                    />
                  </div>
                </div>

                {/* Exemptions */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Tax Exemptions</h3>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="student-exemption">Student Exemption</Label>
                        <p className="text-sm text-muted-foreground">Exempt student registrations from GST</p>
                      </div>
                      <Switch
                        id="student-exemption"
                        checked={indiaConfig.studentExemption}
                        onCheckedChange={(checked) => setIndiaConfig({ ...indiaConfig, studentExemption: checked })}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="edu-exemption">Educational Institution Exemption</Label>
                        <p className="text-sm text-muted-foreground">
                          Exempt registrations from educational institutions
                        </p>
                      </div>
                      <Switch
                        id="edu-exemption"
                        checked={indiaConfig.eduInstitutionExemption}
                        onCheckedChange={(checked) =>
                          setIndiaConfig({ ...indiaConfig, eduInstitutionExemption: checked })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Preview */}
                <div className="space-y-2">
                  <Label>Calculation Preview</Label>
                  <div className="p-4 border rounded-lg bg-muted/30 space-y-2">
                    <div className="flex justify-between">
                      <span>Early Bird Registration</span>
                      <span>₹{preview.base.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>GST @ {indiaConfig.taxRate}%</span>
                      <span>₹{preview.tax.toFixed(2)}</span>
                    </div>
                    {!indiaConfig.isInclusive && (
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span className="ml-4">CGST @ {indiaConfig.taxRate / 2}%</span>
                        <span>₹{(preview.tax / 2).toFixed(2)}</span>
                      </div>
                    )}
                    {!indiaConfig.isInclusive && (
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span className="ml-4">SGST @ {indiaConfig.taxRate / 2}%</span>
                        <span>₹{(preview.tax / 2).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-semibold pt-2 border-t">
                      <span>Total Amount</span>
                      <span>₹{preview.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <Button onClick={saveTaxConfig} disabled={saving} className="w-full">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Save GST Configuration
                </Button>
              </CardContent>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="international" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>International Tax</CardTitle>
              <CardDescription>Tax configuration for international transactions</CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  International tax is disabled by default. Most academic conferences do not charge VAT/tax to
                  international attendees to simplify compliance. This can be enabled later if required for specific
                  jurisdictions.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
