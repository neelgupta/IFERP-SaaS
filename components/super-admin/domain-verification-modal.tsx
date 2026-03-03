"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, Copy, ExternalLink } from "lucide-react"
import { toast } from "sonner"

interface VerificationResult {
  success: boolean
  errors: Array<{
    record: "CNAME" | "TXT"
    message: string
    details: string
  }>
  warnings: string[]
}

interface DomainVerificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationId: string
  organizationName: string
  domain: string
  subdomain: string
  onVerified: () => void
}

export function DomainVerificationModal({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  domain,
  subdomain,
  onVerified,
}: DomainVerificationModalProps) {
  const [isVerifying, setIsVerifying] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)

  const handleVerify = async () => {
    setIsVerifying(true)
    setResult(null)

    try {
      const response = await fetch("/api/super-admin/domains/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Verification failed")
      }

      setResult(data)

      if (data.success) {
        toast.success("Domain verified successfully!")
        onVerified()
      } else {
        toast.error("Domain verification failed")
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to verify domain")
    } finally {
      setIsVerifying(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Domain Verification - {organizationName}</DialogTitle>
          <DialogDescription>
            Verify DNS configuration for <code className="text-sm bg-muted px-2 py-1 rounded">{domain}</code>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Domain Info */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Custom Domain:</span>
              <code className="text-sm">{domain}</code>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Subdomain Fallback:</span>
              <code className="text-sm">{subdomain}.platform.com</code>
            </div>
          </div>

          {/* Verification Results */}
          {result && (
            <div className="space-y-3">
              {result.success ? (
                <Alert className="border-green-600 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-900">
                    Domain successfully verified! DNS records are correctly configured.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert className="border-red-600 bg-red-50">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-900">
                      Domain verification failed. Please review the errors below.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    {result.errors.map((error, index) => (
                      <div key={index} className="border rounded-lg p-3 bg-background">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="destructive">{error.record} Record</Badge>
                          <span className="text-sm font-medium">{error.message}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{error.details}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {result.warnings.length > 0 && (
                <Alert className="border-orange-600 bg-orange-50">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-900">
                    <ul className="list-disc list-inside space-y-1">
                      {result.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* DNS Instructions */}
          <div className="space-y-3">
            <h4 className="font-medium">Required DNS Records:</h4>

            <div className="border rounded-lg p-3 space-y-2 bg-muted/50">
              <div className="flex items-center justify-between">
                <Badge>CNAME</Badge>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard("cname.vercel-dns.com")}>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Host:</span>
                  <code>{domain}</code>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Value:</span>
                  <code>cname.vercel-dns.com</code>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-3 space-y-2 bg-muted/50">
              <div className="flex items-center justify-between">
                <Badge>TXT</Badge>
                <Button variant="ghost" size="sm" onClick={() => copyToClipboard(`_verification.${domain}`)}>
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Host:</span>
                  <code>_verification.{domain}</code>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Value:</span>
                  <code className="text-xs break-all">verify-xxx...</code>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button onClick={handleVerify} disabled={isVerifying} className="flex-1">
              <RefreshCw className={`h-4 w-4 mr-2 ${isVerifying ? "animate-spin" : ""}`} />
              {isVerifying ? "Verifying..." : "Verify Now"}
            </Button>
            <Button variant="outline" onClick={() => window.open(`https://${domain}`, "_blank")}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Test Domain
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
