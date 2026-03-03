"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Globe,
  Copy,
  ExternalLink,
  Shield,
  Clock,
  HelpCircle,
  RefreshCw,
  AlertTriangle,
  Cloud,
  Server,
  Settings,
  ChevronRight,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

interface DNSRecord {
  type: string
  name: string
  value: string
  ttl: number
  required: boolean
  description: string
  priority?: number
}

interface SSLProvider {
  type: "vercel" | "cloudflare" | "manual"
  name: string
  description: string
  configured: boolean
  configurationStatus?: "configured" | "ready" | "setup_required"
  missingEnvVars?: string[]
  isCurrent?: boolean
}

interface DomainStatus {
  id?: string
  domain: string | null
  verified: boolean
  verificationToken?: string
  sslStatus?: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED" | "EXPIRED"
  sslProvider?: "vercel" | "cloudflare" | "manual"
  sslIssuer?: string
  dnsRecords?: DNSRecord[]
  isApexDomain?: boolean
  subdomain?: string | null
  baseDomain?: string
}

interface PlatformConfig {
  cnameTarget: string
  platformDomain: string
  currentProvider: string
  providerConfigured: boolean
  availableProviders: SSLProvider[]
}

export function DomainManagement() {
  const [status, setStatus] = useState<DomainStatus | null>(null)
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(null)
  const [newDomain, setNewDomain] = useState("")
  const [selectedSSLProvider, setSelectedSSLProvider] = useState<"vercel" | "cloudflare" | "manual">("vercel")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedDNSProvider, setSelectedDNSProvider] = useState("general")
  const { toast } = useToast()

  useEffect(() => {
    fetchStatus()
  }, [])

  async function fetchStatus() {
    setIsLoading(true)
    try {
      const response = await fetch("/api/domains")
      if (response.ok) {
        const data = await response.json()

        // Get the first domain (primary) or null
        const primaryDomain = data.domains?.find((d: any) => d.isPrimary) || data.domains?.[0]

        if (primaryDomain) {
          setStatus({
            id: primaryDomain.id,
            domain: primaryDomain.domain,
            verified: primaryDomain.verified,
            verificationToken: primaryDomain.verificationToken,
            sslStatus: primaryDomain.sslStatus,
            sslProvider: primaryDomain.sslProvider,
            isApexDomain: primaryDomain.isApexDomain,
            subdomain: primaryDomain.subdomain,
            baseDomain: primaryDomain.baseDomain,
            dnsRecords: primaryDomain.dnsRecords || data.dnsRecords,
          })
        } else {
          setStatus(null)
        }

        setPlatformConfig(data.platformConfig)

        // Set default SSL provider from config
        if (data.platformConfig?.currentProvider) {
          setSelectedSSLProvider(data.platformConfig.currentProvider)
        }
      }
    } catch (err) {
      console.error("Failed to fetch domain status:", err)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleAddDomain() {
    if (!newDomain) return

    // Validate domain format
    const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/
    if (!domainRegex.test(newDomain)) {
      setError("Please enter a valid domain name")
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: newDomain,
          sslProvider: selectedSSLProvider,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to add domain")
      }

      const data = await response.json()

      setStatus({
        id: data.id,
        domain: data.domain,
        verified: false,
        verificationToken: data.verificationToken,
        sslStatus: "PENDING",
        sslProvider: data.sslProvider,
        isApexDomain: data.isApexDomain,
        subdomain: data.subdomain,
        baseDomain: data.baseDomain,
        dnsRecords: data.dnsRecords,
      })

      setNewDomain("")

      toast({
        title: "Domain added",
        description: "Configure the DNS records below to verify your domain.",
      })
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function verifyDomain() {
    if (!status?.id) return

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/domains/${status.id}/verify`, {
        method: "POST",
      })

      const data = await response.json()

      console.log("[v0] Verification response:", JSON.stringify(data, null, 2))

      if (data.verified) {
        await fetchStatus()
        toast({
          title: "Domain verified",
          description:
            data.sslStatus === "ACTIVE"
              ? `Your domain is now active with SSL enabled.`
              : "Your domain is now active. SSL certificate is being provisioned.",
        })
      } else {
        let errorMessage = "Verification failed. Please check your DNS configuration."

        if (data.errors && data.errors.length > 0) {
          errorMessage = data.errors.join(" | ")
        } else if (data.message) {
          errorMessage = data.message
        }

        if (data.debug && data.debug.checks) {
          const checksInfo = data.debug.checks
            .map((c: any) => `${c.method}: ${c.status}${c.error ? ` (${c.error})` : ""}`)
            .join(", ")
          errorMessage += ` [Debug: ${checksInfo}]`
        }

        setError(errorMessage)
      }
    } catch (err: any) {
      console.error("[v0] Verification error:", err)
      setError(err.message || "Failed to verify domain")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function removeDomain() {
    if (!status?.id) return
    if (!confirm("Are you sure you want to remove your custom domain?")) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/domains/${status.id}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || `Failed to remove domain (${response.status})`)
      }

      setStatus(null)
      toast({
        title: "Domain removed",
        description: "Your custom domain has been removed",
      })
    } catch (err: any) {
      console.error("Failed to remove domain:", err)
      toast({
        title: "Error",
        description: err.message || "Failed to remove domain. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function changeProvider(newProvider: "vercel" | "cloudflare" | "manual") {
    if (!status?.id) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/domains/${status.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sslProvider: newProvider }),
      })

      if (response.ok) {
        await fetchStatus()
        toast({
          title: "Provider changed",
          description: `SSL provider changed to ${newProvider}. Please update your DNS records.`,
        })
      }
    } catch (err) {
      console.error("Failed to change provider:", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied",
      description: `${label} copied to clipboard`,
    })
  }

  const getProviderIcon = (type: string) => {
    switch (type) {
      case "vercel":
        return <Globe className="h-5 w-5" />
      case "cloudflare":
        return <Cloud className="h-5 w-5" />
      case "manual":
        return <Server className="h-5 w-5" />
      default:
        return <Settings className="h-5 w-5" />
    }
  }

  const getSSLStatusColor = (status?: string) => {
    switch (status) {
      case "ACTIVE":
        return "text-green-600"
      case "PROVISIONING":
        return "text-orange-600"
      case "FAILED":
      case "EXPIRED":
        return "text-red-600"
      default:
        return "text-muted-foreground"
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Active Domain Card */}
      {status?.domain && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Custom Domain
            </CardTitle>
            <CardDescription>Your organization's domain configuration and status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/20">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium">Domain</p>
                  {status.verified ? (
                    <Badge className="text-xs">Active</Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs">
                      Pending Verification
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-muted-foreground font-mono">{status.domain}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => copyToClipboard(status.domain!, "Domain")}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>

                {/* SSL Provider and Status */}
                <div className="flex items-center gap-4 mt-2">
                  <div className="flex items-center gap-2">
                    {getProviderIcon(status.sslProvider || "vercel")}
                    <span className="text-xs text-muted-foreground capitalize">
                      {status.sslProvider || "vercel"} SSL
                    </span>
                  </div>
                  {status.sslStatus && (
                    <div className="flex items-center gap-1">
                      <Shield className={`h-3 w-3 ${getSSLStatusColor(status.sslStatus)}`} />
                      <span className={`text-xs ${getSSLStatusColor(status.sslStatus)}`}>
                        {status.sslStatus === "ACTIVE"
                          ? "SSL Active"
                          : status.sslStatus === "PROVISIONING"
                            ? "SSL Provisioning..."
                            : status.sslStatus === "FAILED"
                              ? "SSL Failed"
                              : status.sslStatus === "EXPIRED"
                                ? "SSL Expired"
                                : "SSL Pending"}
                      </span>
                    </div>
                  )}
                </div>

                {status.verified && (
                  <div className="flex items-center gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`https://${status.domain}`, "_blank")}
                      className="h-7 text-xs"
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Visit Site
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={removeDomain}
                      className="h-7 text-xs text-destructive"
                      disabled={isSubmitting}
                    >
                      Remove Domain
                    </Button>
                  </div>
                )}
              </div>
              {status.verified ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <Clock className="h-5 w-5 text-orange-600 animate-pulse" />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Domain Form */}
      {!status?.domain && (
        <Card>
          <CardHeader>
            <CardTitle>Custom Domain Required</CardTitle>
            <CardDescription>
              Configure your custom domain to enable white-label access for your conference management system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Domain Setup Required</AlertTitle>
              <AlertDescription>
                Your conference platform requires a custom domain to be accessible. Please add your organization's
                domain below to continue.
              </AlertDescription>
            </Alert>

            {/* SSL Provider Selection */}
            <div className="space-y-3">
              <Label>SSL Provider</Label>
              <p className="text-xs text-muted-foreground mb-2">
                Choose how SSL certificates will be managed for your domain
              </p>
              <RadioGroup
                value={selectedSSLProvider}
                onValueChange={(v) => setSelectedSSLProvider(v as any)}
                className="grid gap-3"
              >
                {platformConfig?.availableProviders?.map((provider) => (
                  <div key={provider.type} className="relative">
                    <RadioGroupItem value={provider.type} id={provider.type} className="peer sr-only" />
                    <Label
                      htmlFor={provider.type}
                      className="flex items-start gap-3 rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background">
                        {getProviderIcon(provider.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{provider.name}</span>
                          {provider.configurationStatus === "configured" ? (
                            <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                              Configured
                            </Badge>
                          ) : provider.configurationStatus === "ready" ? (
                            <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                              Available
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-orange-600 border-orange-300">
                              Setup Required
                            </Badge>
                          )}
                          {provider.isCurrent && <Badge className="text-xs">Default</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{provider.description}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Domain Input */}
            <div className="space-y-2">
              <Label htmlFor="domain">Domain Name</Label>
              <Input
                id="domain"
                placeholder="conferences.yourdomain.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value.toLowerCase().trim())}
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">
                Examples: events.acme.com, cms.university.edu, conferences.yourorg.com
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button onClick={handleAddDomain} disabled={!newDomain || isSubmitting} className="w-full sm:w-auto">
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding Domain...
                </>
              ) : (
                "Continue to DNS Configuration"
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* DNS Configuration */}
      {status?.domain && !status.verified && status.dnsRecords && (
        <Card className="border-orange-200 bg-orange-50/50 dark:bg-orange-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              DNS Configuration Required
            </CardTitle>
            <CardDescription>Follow these instructions to configure DNS records for your domain</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Provider-specific instructions */}
            {status.sslProvider === "cloudflare" && (
              <Alert className="bg-orange-100 border-orange-300 dark:bg-orange-950/40">
                <Cloud className="h-4 w-4 text-orange-600" />
                <AlertTitle className="text-orange-800 dark:text-orange-200">Cloudflare Proxy Mode</AlertTitle>
                <AlertDescription className="text-orange-700 dark:text-orange-300 text-sm">
                  For Cloudflare SSL, make sure to enable proxy mode (orange cloud icon) on your DNS records. This
                  routes traffic through Cloudflare and enables their free Universal SSL.
                </AlertDescription>
              </Alert>
            )}

            {status.sslProvider === "manual" && (
              <Alert className="bg-blue-100 border-blue-300 dark:bg-blue-950/40">
                <Server className="h-4 w-4 text-blue-600" />
                <AlertTitle className="text-blue-800 dark:text-blue-200">Manual SSL Configuration</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-300 text-sm">
                  After DNS verification, you'll need to generate SSL certificates using Certbot or another ACME client.
                  Make sure your server is accessible and properly configured.
                </AlertDescription>
              </Alert>
            )}

            {/* DNS Provider Selection */}
            <div className="space-y-2">
              <Label htmlFor="dns-provider">Select Your DNS Provider (Optional)</Label>
              <Select value={selectedDNSProvider} onValueChange={setSelectedDNSProvider}>
                <SelectTrigger id="dns-provider">
                  <SelectValue placeholder="Select provider for specific instructions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General Instructions</SelectItem>
                  <SelectItem value="godaddy">GoDaddy</SelectItem>
                  <SelectItem value="namecheap">Namecheap</SelectItem>
                  <SelectItem value="cloudflare">Cloudflare</SelectItem>
                  <SelectItem value="google-domains">Google Domains</SelectItem>
                  <SelectItem value="route53">AWS Route 53</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* CNAME Target */}
            {platformConfig?.cnameTarget && (
              <div className="flex items-center gap-2 p-3 bg-primary/5 rounded-lg border">
                <Globe className="h-4 w-4 text-primary" />
                <span className="text-sm">
                  CNAME Target: <code className="font-mono font-semibold">{platformConfig.cnameTarget}</code>
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 ml-auto"
                  onClick={() => copyToClipboard(platformConfig.cnameTarget, "CNAME Target")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            )}

            {/* DNS Records */}
            <div className="space-y-4">
              <Label>Required DNS Records</Label>
              {status.dnsRecords.map((record, index) => (
                <div
                  key={index}
                  className={`p-4 bg-background rounded-lg border space-y-3 ${
                    record.required ? "ring-1 ring-primary/20" : "opacity-75"
                  }`}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{record.type} Record</Badge>
                    {record.required ? (
                      <Badge variant="default" className="text-xs">
                        Required
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Optional
                      </Badge>
                    )}
                  </div>

                  {record.description && <p className="text-sm text-muted-foreground">{record.description}</p>}

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-muted-foreground">Name/Host</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => copyToClipboard(record.name, "Host")}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                      </div>
                      <p className="text-sm font-mono bg-muted px-2 py-1.5 rounded break-all">{record.name}</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-muted-foreground">Value/Target</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => copyToClipboard(record.value, "Value")}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                      </div>
                      <p className="text-sm font-mono bg-muted px-2 py-1.5 rounded break-all">{record.value}</p>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">TTL: {record.ttl} seconds (or use default)</div>
                </div>
              ))}
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button onClick={verifyDomain} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Verify Now
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={fetchStatus} disabled={isSubmitting}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh Status
              </Button>
              <Button variant="ghost" onClick={removeDomain} disabled={isSubmitting}>
                Remove Domain
              </Button>
            </div>

            {/* Change Provider Option */}
            <Accordion type="single" collapsible className="border rounded-lg">
              <AccordionItem value="change-provider" className="border-0">
                <AccordionTrigger className="px-4 hover:no-underline">
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    <span className="text-sm font-medium">Change SSL Provider</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    Changing the SSL provider will reset verification status and generate new DNS records.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {platformConfig?.availableProviders?.map((provider) => (
                      <Button
                        key={provider.type}
                        variant={status.sslProvider === provider.type ? "default" : "outline"}
                        size="sm"
                        onClick={() => changeProvider(provider.type)}
                        disabled={isSubmitting || status.sslProvider === provider.type}
                      >
                        {getProviderIcon(provider.type)}
                        <span className="ml-2">{provider.name}</span>
                      </Button>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="help" className="border-0 border-t">
                <AccordionTrigger className="px-4 hover:no-underline">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">Troubleshooting Guide</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="font-medium mb-1">DNS propagation is slow</p>
                      <p className="text-muted-foreground text-xs">
                        DNS changes can take 5-60 minutes to propagate globally. Be patient and try verifying again
                        later.
                      </p>
                    </div>
                    <div>
                      <p className="font-medium mb-1">Verification keeps failing</p>
                      <p className="text-muted-foreground text-xs">
                        Double-check that you've added the exact DNS records shown above. Even small typos will cause
                        verification to fail.
                      </p>
                    </div>
                    <div>
                      <p className="font-medium mb-1">Cloudflare proxy not working</p>
                      <p className="text-muted-foreground text-xs">
                        Make sure the orange cloud icon is enabled for your DNS records to route traffic through
                        Cloudflare's proxy.
                      </p>
                    </div>
                    <div>
                      <p className="font-medium mb-1">Manual SSL certificate issues</p>
                      <p className="text-muted-foreground text-xs">
                        Ensure Certbot has proper permissions and your server is reachable. Check that ports 80/443 are
                        open.
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
