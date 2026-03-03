"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DollarSign, Target, Users, Save, Check, TrendingUp } from "lucide-react"
import { useState } from "react"

const salesRoles = [
  "Sales Representative",
  "Account Manager",
  "Business Development",
  "Sales Manager",
  "Regional Sales Lead",
  "Partnership Manager",
]

interface SalesProfileSectionProps {
  onSave: () => void
  isLoading: boolean
  saveSuccess: boolean
}

export function SalesProfileSection({ onSave, isLoading, saveSuccess }: SalesProfileSectionProps) {
  const [formData, setFormData] = useState({
    displayName: "",
    salesRole: "",
    targetRegions: "",
    salesSignature: "",
    linkedinProfile: "",
    enableMessaging: true,
    enableNewsletter: true,
  })

  // These would come from the database - display only
  const salesStats = {
    commissionRate: "8%",
    totalSales: "$45,200",
    activeContacts: 156,
    conversionRate: "12.5%",
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Sales Profile</h3>
      </div>

      <div className="space-y-6">
        {/* Sales Stats (Read-only) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
            <DollarSign className="h-5 w-5 text-green-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-green-700">{salesStats.commissionRate}</div>
            <div className="text-xs text-green-600">Commission Rate</div>
          </div>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <TrendingUp className="h-5 w-5 text-blue-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-blue-700">{salesStats.totalSales}</div>
            <div className="text-xs text-blue-600">Total Sales</div>
          </div>
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg text-center">
            <Users className="h-5 w-5 text-purple-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-purple-700">{salesStats.activeContacts}</div>
            <div className="text-xs text-purple-600">Active Contacts</div>
          </div>
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg text-center">
            <Target className="h-5 w-5 text-orange-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-orange-700">{salesStats.conversionRate}</div>
            <div className="text-xs text-orange-600">Conversion Rate</div>
          </div>
        </div>

        {/* Profile Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              placeholder="Name shown to contacts"
            />
            <p className="text-xs text-muted-foreground">This name appears in your outreach messages</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="salesRole">Sales Role</Label>
            <Select
              value={formData.salesRole}
              onValueChange={(value) => setFormData({ ...formData, salesRole: value })}
            >
              <SelectTrigger id="salesRole">
                <SelectValue placeholder="Select your role..." />
              </SelectTrigger>
              <SelectContent>
                {salesRoles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="targetRegions">Target Regions</Label>
          <Input
            id="targetRegions"
            value={formData.targetRegions}
            onChange={(e) => setFormData({ ...formData, targetRegions: e.target.value })}
            placeholder="e.g., North America, Europe, Asia Pacific"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="linkedinProfile">LinkedIn Profile URL</Label>
          <Input
            id="linkedinProfile"
            type="url"
            value={formData.linkedinProfile}
            onChange={(e) => setFormData({ ...formData, linkedinProfile: e.target.value })}
            placeholder="https://linkedin.com/in/yourprofile"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="salesSignature">Email Signature</Label>
          <Textarea
            id="salesSignature"
            value={formData.salesSignature}
            onChange={(e) => setFormData({ ...formData, salesSignature: e.target.value })}
            placeholder="Your signature for outreach emails..."
            rows={3}
          />
        </div>

        {/* Access Toggles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label>Messaging Access</Label>
              <p className="text-sm text-muted-foreground">Send messages to contacts and leads</p>
            </div>
            <Badge variant={formData.enableMessaging ? "default" : "secondary"}>
              {formData.enableMessaging ? "Enabled" : "Disabled"}
            </Badge>
          </div>

          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label>Newsletter Access</Label>
              <p className="text-sm text-muted-foreground">Create and send newsletter campaigns</p>
            </div>
            <Badge variant={formData.enableNewsletter ? "default" : "secondary"}>
              {formData.enableNewsletter ? "Enabled" : "Disabled"}
            </Badge>
          </div>
        </div>

        {/* Info */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Sales Team Guidelines</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Follow GDPR and data protection regulations</li>
            <li>• Maintain professional communication standards</li>
            <li>• Track all interactions in the CRM</li>
            <li>• Report issues to your sales manager</li>
          </ul>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={onSave} disabled={isLoading}>
          {isLoading ? (
            <span>Saving...</span>
          ) : saveSuccess ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </Card>
  )
}
