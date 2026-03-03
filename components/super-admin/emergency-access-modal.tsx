"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { AlertTriangle, Copy, ExternalLink } from "lucide-react"
import { toast } from "sonner"

interface EmergencyAccessModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationId: string
  organizationName: string
  subdomain: string
  customDomain: string | null
}

export function EmergencyAccessModal({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  subdomain,
  customDomain,
}: EmergencyAccessModalProps) {
  const [redirectEnabled, setRedirectEnabled] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleToggleRedirect = async () => {
    setIsUpdating(true)

    try {
      const response = await fetch("/api/super-admin/domains/toggle-redirect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          enabled: !redirectEnabled,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update redirect")
      }

      setRedirectEnabled(!redirectEnabled)
      toast.success(`Redirect ${!redirectEnabled ? "enabled" : "disabled"}`)
    } catch (error: any) {
      toast.error(error.message || "Failed to update redirect")
    } finally {
      setIsUpdating(false)
    }
  }

  const subdomainUrl = `https://${subdomain}.platform.com`

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Emergency Access - {organizationName}</DialogTitle>
          <DialogDescription>Manage subdomain access when custom domain is unavailable</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert className="border-orange-600 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-900">
              Use emergency access only when troubleshooting domain issues. This temporarily disables the automatic
              redirect to allow subdomain access.
            </AlertDescription>
          </Alert>

          {/* Current Status */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>301 Redirect</Label>
                <p className="text-sm text-muted-foreground">
                  {redirectEnabled ? "Enabled" : "Disabled"} - Subdomain{" "}
                  {redirectEnabled ? "redirects to" : "accessible at"} custom domain
                </p>
              </div>
              <Switch checked={redirectEnabled} onCheckedChange={handleToggleRedirect} disabled={isUpdating} />
            </div>
          </div>

          {/* Access URLs */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Access URLs:</h4>

            <div className="border rounded-lg p-3 space-y-2 bg-muted/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Subdomain (Internal):</span>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(subdomainUrl)}>
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => window.open(subdomainUrl, "_blank")}>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <code className="text-xs block">{subdomainUrl}</code>
              {redirectEnabled && <p className="text-xs text-muted-foreground">Will redirect to custom domain</p>}
            </div>

            {customDomain && (
              <div className="border rounded-lg p-3 space-y-2 bg-muted/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Custom Domain:</span>
                  <Button variant="ghost" size="sm" onClick={() => window.open(`https://${customDomain}`, "_blank")}>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
                <code className="text-xs block">https://{customDomain}</code>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
