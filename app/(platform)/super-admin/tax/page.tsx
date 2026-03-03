"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Plus, Edit, FileText } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

export default function TaxAdministrationPage() {
  const [taxEnabled, setTaxEnabled] = useState(true)

  const taxRules = [
    {
      id: "tax-india-gst",
      country: "India",
      taxType: "GST",
      rate: 18,
      split: "CGST 9% + SGST 9%",
      enabled: true,
      requiresTaxId: true,
      taxIdFormat: "GSTIN",
    },
    {
      id: "tax-eu-vat",
      country: "European Union",
      taxType: "VAT",
      rate: 20,
      split: "Standard rate",
      enabled: true,
      requiresTaxId: true,
      taxIdFormat: "VAT Number",
    },
    {
      id: "tax-us-sales",
      country: "United States",
      taxType: "Sales Tax",
      rate: 0,
      split: "Variable by state",
      enabled: false,
      requiresTaxId: false,
      taxIdFormat: "N/A",
    },
  ]

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedRule, setSelectedRule] = useState<any>(null)

  // Form state
  const [country, setCountry] = useState("")
  const [taxType, setTaxType] = useState("")
  const [taxRate, setTaxRate] = useState("")

  const { toast } = useToast()

  const handleAddRule = () => {
    console.log("[v0] Adding tax rule:", { country, taxType, taxRate })
    toast({
      title: "Tax Rule Added",
      description: `Tax rule for ${country} has been created`,
    })
    setShowAddDialog(false)
    setCountry("")
    setTaxType("")
    setTaxRate("")
  }

  const handleEditRule = () => {
    console.log("[v0] Editing tax rule:", selectedRule)
    toast({
      title: "Tax Rule Updated",
      description: `${selectedRule?.country} tax rule has been updated`,
    })
    setShowEditDialog(false)
    setSelectedRule(null)
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Tax Administration</h1>
          <p className="text-muted-foreground">Configure tax rules and generate compliant invoices</p>
        </div>
        <Button className="gap-2" onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4" />
          Add Tax Rule
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card className="p-6">
          <div className="text-2xl font-bold">{taxRules.filter((r) => r.enabled).length}</div>
          <div className="text-sm text-muted-foreground">Active Tax Rules</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{taxRules.length}</div>
          <div className="text-sm text-muted-foreground">Countries Configured</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{taxEnabled ? "ON" : "OFF"}</div>
          <div className="text-sm text-muted-foreground">Tax Collection Status</div>
        </Card>
      </div>

      <Card className="p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold mb-2">Global Tax Settings</h2>
            <p className="text-sm text-muted-foreground">
              Enable or disable tax collection platform-wide. When disabled, all invoices show prices without tax.
            </p>
          </div>
          <Switch id="global-tax" checked={taxEnabled} onCheckedChange={setTaxEnabled} />
        </div>
      </Card>

      <div className="space-y-6">
        {taxRules.map((rule) => (
          <Card key={rule.id} className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold">{rule.country}</h3>
                  <Badge variant={rule.enabled ? "default" : "secondary"}>
                    {rule.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{rule.taxType} Tax Configuration</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 bg-transparent"
                onClick={() => {
                  setSelectedRule(rule)
                  setShowEditDialog(true)
                }}
              >
                <Edit className="h-4 w-4" />
                Edit Rule
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label className="text-xs text-muted-foreground">Tax Type</Label>
                <p className="font-medium">{rule.taxType}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Tax Rate</Label>
                <p className="font-medium">{rule.rate > 0 ? `${rule.rate}%` : "Variable"}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Calculation</Label>
                <p className="font-medium text-sm">{rule.split}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Tax ID Required</Label>
                <p className="font-medium">{rule.requiresTaxId ? rule.taxIdFormat : "No"}</p>
              </div>
            </div>

            {rule.enabled && rule.id === "tax-india-gst" && (
              <div className="mt-6 pt-6 border-t">
                <h4 className="font-semibold mb-4">India GST Configuration</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="gst-rate">GST Rate (%)</Label>
                    <Input id="gst-rate" type="number" value="18" readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sac-code">SAC Code (Services)</Label>
                    <Input id="sac-code" value="998312" readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label>Tax Split for Same State</Label>
                    <Input value="CGST 9% + SGST 9%" readOnly />
                  </div>
                  <div className="space-y-2">
                    <Label>Tax Split for Different State</Label>
                    <Input value="IGST 18%" readOnly />
                  </div>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>

      <Card className="p-6 mt-8">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-bold">Tax Invoice Templates</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          When tax is enabled, invoices are generated in compliance with local tax regulations
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-4 border">
            <h3 className="font-semibold mb-2">GST Invoice (India)</h3>
            <p className="text-sm text-muted-foreground mb-3">Includes GSTIN, SAC code, CGST/SGST/IGST breakdown</p>
            <Badge variant="outline">Template Available</Badge>
          </Card>

          <Card className="p-4 border">
            <h3 className="font-semibold mb-2">VAT Invoice (EU)</h3>
            <p className="text-sm text-muted-foreground mb-3">Includes VAT number, reverse charge mechanism</p>
            <Badge variant="outline">Template Available</Badge>
          </Card>

          <Card className="p-4 border">
            <h3 className="font-semibold mb-2">Standard Invoice</h3>
            <p className="text-sm text-muted-foreground mb-3">Simple format for non-tax or zero-rated transactions</p>
            <Badge variant="outline">Template Available</Badge>
          </Card>
        </div>
      </Card>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Tax Rule</DialogTitle>
            <DialogDescription>Configure tax settings for a new country or region</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="country">Country/Region</Label>
              <Input
                id="country"
                placeholder="e.g., United Kingdom"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax-type">Tax Type</Label>
              <Select value={taxType} onValueChange={setTaxType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select tax type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GST">GST</SelectItem>
                  <SelectItem value="VAT">VAT</SelectItem>
                  <SelectItem value="SALES_TAX">Sales Tax</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tax-rate">Tax Rate (%)</Label>
              <Input
                id="tax-rate"
                type="number"
                placeholder="e.g., 20"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddRule} disabled={!country || !taxType || !taxRate}>
              Add Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Tax Rule: {selectedRule?.country}</DialogTitle>
            <DialogDescription>Update tax configuration</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-rate">Tax Rate (%)</Label>
              <Input id="edit-rate" type="number" defaultValue={selectedRule?.rate} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-split">Tax Split</Label>
              <Input id="edit-split" defaultValue={selectedRule?.split} />
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="edit-enabled" defaultChecked={selectedRule?.enabled} />
              <Label htmlFor="edit-enabled">Enable Tax Rule</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditRule}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
