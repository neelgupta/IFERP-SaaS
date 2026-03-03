"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { useToast } from "@/hooks/use-toast"
import { useRole } from "@/lib/contexts/role-context"
import {
  Loader2,
  Check,
  X,
  Settings,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  AlertCircle,
  Shield,
  Zap,
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"

interface Gateway {
  id: string
  name: string
  displayName: string
  supportedCurrencies: string[]
  isEnabled: boolean
  priority: number
  isTestMode: boolean
  merchantId?: string
  apiKey?: string
  apiSecret?: string
  webhookSecret?: string
  settings?: Record<string, any>
  lastTestedAt?: string
  lastTestStatus?: string
}

const gatewayMeta: Record<
  string,
  {
    logo: string
    docsUrl: string
    description: string
    fields: { key: string; label: string; placeholder: string; type?: string }[]
  }
> = {
  razorpay: {
    logo: "🇮🇳",
    docsUrl: "https://razorpay.com/docs/",
    description: "India's leading payment gateway with UPI, cards, and netbanking support",
    fields: [
      { key: "merchantId", label: "Key ID", placeholder: "rzp_test_xxxxxxxxxxxx" },
      { key: "apiSecret", label: "Key Secret", placeholder: "Enter your Razorpay key secret", type: "password" },
      {
        key: "webhookSecret",
        label: "Webhook Secret",
        placeholder: "Enter webhook secret for verification",
        type: "password",
      },
    ],
  },
  payu: {
    logo: "💳",
    docsUrl: "https://developer.payumoney.com/",
    description: "Popular Indian payment gateway with multiple payment options",
    fields: [
      { key: "merchantId", label: "Merchant Key", placeholder: "Enter your PayU merchant key" },
      { key: "apiKey", label: "Merchant Salt", placeholder: "Enter your PayU merchant salt", type: "password" },
      { key: "apiSecret", label: "Auth Header", placeholder: "Enter auth header", type: "password" },
    ],
  },
  ccavenue: {
    logo: "🏦",
    docsUrl: "https://www.ccavenue.com/inapp_payments.jsp",
    description: "Comprehensive payment solution for Indian businesses",
    fields: [
      { key: "merchantId", label: "Merchant ID", placeholder: "Enter your CCAvenue merchant ID" },
      { key: "apiKey", label: "Access Code", placeholder: "Enter your access code" },
      { key: "apiSecret", label: "Working Key", placeholder: "Enter your working key", type: "password" },
    ],
  },
  ccavenue_inr: {
    logo: "🏦",
    docsUrl: "https://www.ccavenue.com/inapp_payments.jsp",
    description: "CCAvenue payment gateway for INR transactions (India)",
    fields: [
      { key: "merchantId", label: "Merchant ID", placeholder: "Enter your CCAvenue merchant ID" },
      { key: "apiKey", label: "Access Code", placeholder: "Enter your access code" },
      { key: "apiSecret", label: "Working Key", placeholder: "Enter your working key", type: "password" },
    ],
  },
  ccavenue_usd: {
    logo: "🌍",
    docsUrl: "https://www.ccavenue.com/inapp_payments.jsp",
    description: "CCAvenue payment gateway for USD transactions (International)",
    fields: [
      { key: "merchantId", label: "Merchant ID", placeholder: "Enter your CCAvenue merchant ID" },
      { key: "apiKey", label: "Access Code", placeholder: "Enter your access code" },
      { key: "apiSecret", label: "Working Key", placeholder: "Enter your working key", type: "password" },
    ],
  },
  paypal_usd: {
    logo: "🅿️",
    docsUrl: "https://developer.paypal.com/docs/",
    description: "PayPal payment gateway for USD transactions (International fallback)",
    fields: [
      { key: "apiKey", label: "Client ID", placeholder: "Enter your PayPal client ID" },
      { key: "apiSecret", label: "Client Secret", placeholder: "Enter your PayPal client secret", type: "password" },
      { key: "webhookSecret", label: "Webhook ID", placeholder: "Enter webhook ID" },
    ],
  },
  stripe: {
    logo: "💜",
    docsUrl: "https://stripe.com/docs",
    description: "Global payment platform with advanced features and extensive API",
    fields: [
      { key: "apiKey", label: "Publishable Key", placeholder: "pk_test_xxxxxxxxxxxx" },
      { key: "apiSecret", label: "Secret Key", placeholder: "sk_test_xxxxxxxxxxxx", type: "password" },
      { key: "webhookSecret", label: "Webhook Signing Secret", placeholder: "whsec_xxxxxxxxxxxx", type: "password" },
    ],
  },
  paypal: {
    logo: "🅿️",
    docsUrl: "https://developer.paypal.com/docs/",
    description: "Trusted worldwide payment system with buyer protection",
    fields: [
      { key: "merchantId", label: "Client ID", placeholder: "Enter your PayPal client ID" },
      { key: "apiSecret", label: "Client Secret", placeholder: "Enter your PayPal client secret", type: "password" },
      { key: "webhookSecret", label: "Webhook ID", placeholder: "Enter webhook ID" },
    ],
  },
  authorize: {
    logo: "🔐",
    docsUrl: "https://developer.authorize.net/",
    description: "Reliable payment gateway for US businesses",
    fields: [
      { key: "merchantId", label: "API Login ID", placeholder: "Enter your API login ID" },
      { key: "apiSecret", label: "Transaction Key", placeholder: "Enter your transaction key", type: "password" },
      { key: "webhookSecret", label: "Signature Key", placeholder: "Enter signature key", type: "password" },
    ],
  },
}

export default function PaymentGatewaysPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { userRoles } = useRole()
  const [gateways, setGateways] = useState<Gateway[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [testing, setTesting] = useState<string | null>(null)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    loadGateways()
  }, [userRoles, router])

  const loadGateways = async () => {
    try {
      const response = await fetch("/api/admin/payment-gateways")

      if (response.ok) {
        const data = await response.json()
        setGateways(data.gateways || [])
      } else {
        const errorData = await response.json().catch(() => ({}))
        toast({
          title: "Error",
          description: errorData.error || "Failed to load payment gateways",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error loading gateways:", error)
      toast({
        title: "Error",
        description: "Failed to load payment gateways",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const updateGateway = async (gatewayId: string, updates: Partial<Gateway>) => {
    setSaving(gatewayId)
    try {
      const response = await fetch(`/api/admin/payment-gateways`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: gatewayId, ...updates }),
      })

      if (response.ok) {
        await loadGateways()
        toast({
          title: "Success",
          description: "Gateway settings updated",
        })
      } else {
        throw new Error("Failed to update gateway")
      }
    } catch (error) {
      console.error("[v0] Error updating gateway:", error)
      toast({
        title: "Error",
        description: "Failed to update gateway settings",
        variant: "destructive",
      })
    } finally {
      setSaving(null)
    }
  }

  const testGateway = async (gatewayId: string) => {
    setTesting(gatewayId)
    try {
      const response = await fetch(`/api/admin/payment-gateways/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: gatewayId }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        await loadGateways()
        toast({
          title: "Test Successful",
          description: data.message || "Gateway connection verified",
        })
      } else {
        toast({
          title: "Test Failed",
          description: data.message || "Could not verify gateway connection",
          variant: "destructive",
        })
        await loadGateways()
      }
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Could not connect to gateway",
        variant: "destructive",
      })
    } finally {
      setTesting(null)
    }
  }

  const inrGateways = gateways.filter((g) => g.supportedCurrencies.includes("INR"))
  const usdGateways = gateways.filter((g) => g.supportedCurrencies.includes("USD"))

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Payment Gateway Settings</h1>
        <p className="text-muted-foreground mt-1">Configure payment gateways for different currencies and regions</p>
      </div>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          API credentials are encrypted and stored securely. Enable <strong>Test Mode</strong> to safely test
          integrations before going live.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="inr" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="inr" className="gap-2">
            <span>🇮🇳</span> India (INR)
          </TabsTrigger>
          <TabsTrigger value="usd" className="gap-2">
            <span>🌍</span> International (USD)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inr" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {inrGateways.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No INR payment gateways configured
                </CardContent>
              </Card>
            ) : (
              inrGateways.map((gateway) => (
                <GatewayCard
                  key={gateway.id}
                  gateway={gateway}
                  onUpdate={updateGateway}
                  onTest={testGateway}
                  isSaving={saving === gateway.id}
                  isTesting={testing === gateway.id}
                />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="usd" className="space-y-4 mt-6">
          <div className="grid gap-4">
            {usdGateways.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No USD payment gateways configured
                </CardContent>
              </Card>
            ) : (
              usdGateways.map((gateway) => (
                <GatewayCard
                  key={gateway.id}
                  gateway={gateway}
                  onUpdate={updateGateway}
                  onTest={testGateway}
                  isSaving={saving === gateway.id}
                  isTesting={testing === gateway.id}
                />
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function GatewayCard({
  gateway,
  onUpdate,
  onTest,
  isSaving,
  isTesting,
}: {
  gateway: Gateway
  onUpdate: (id: string, updates: Partial<Gateway>) => void
  onTest: (id: string) => void
  isSaving: boolean
  isTesting: boolean
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [formData, setFormData] = useState({
    merchantId: gateway.merchantId || "",
    apiKey: gateway.apiKey || "",
    apiSecret: gateway.apiSecret || "",
    webhookSecret: gateway.webhookSecret || "",
  })

  const meta = gatewayMeta[gateway.name] || {
    logo: "💳",
    docsUrl: "#",
    description: "Payment gateway",
    fields: [
      { key: "merchantId", label: "Merchant ID", placeholder: "Enter merchant ID" },
      { key: "apiKey", label: "API Key", placeholder: "Enter API key", type: "password" },
      { key: "apiSecret", label: "API Secret", placeholder: "Enter API secret", type: "password" },
      { key: "webhookSecret", label: "Webhook Secret", placeholder: "Enter webhook secret", type: "password" },
    ],
  }

  const hasCredentials = formData.apiKey || formData.apiSecret || formData.merchantId

  return (
    <Card className={`transition-all ${gateway.isEnabled ? "border-primary/30 shadow-sm" : "opacity-75"}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="text-2xl">{meta.logo}</div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{gateway.displayName}</CardTitle>
                {gateway.isTestMode && gateway.isEnabled && (
                  <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                    Test Mode
                  </Badge>
                )}
                {gateway.lastTestStatus === "success" && (
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                    <Check className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                )}
                {gateway.lastTestStatus === "failed" && (
                  <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                    <X className="h-3 w-3 mr-1" />
                    Failed
                  </Badge>
                )}
              </div>
              <CardDescription className="text-sm">{meta.description}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={meta.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <Switch
              checked={gateway.isEnabled}
              onCheckedChange={(checked) => onUpdate(gateway.id, { isEnabled: checked })}
            />
          </div>
        </div>
      </CardHeader>

      {gateway.isEnabled && (
        <CardContent className="space-y-4 pt-0">
          <Separator />

          {/* Quick Settings Row */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Label htmlFor={`test-mode-${gateway.id}`} className="text-sm font-normal">
                Test Mode
              </Label>
              <Switch
                id={`test-mode-${gateway.id}`}
                checked={gateway.isTestMode}
                onCheckedChange={(checked) => onUpdate(gateway.id, { isTestMode: checked })}
              />
            </div>

            <div className="flex items-center gap-3">
              <Label className="text-sm font-normal whitespace-nowrap">Priority</Label>
              <div className="flex items-center gap-2">
                <Slider
                  value={[gateway.priority]}
                  onValueChange={([value]) => onUpdate(gateway.id, { priority: value })}
                  min={1}
                  max={10}
                  step={1}
                  className="w-24"
                />
                <span className="text-sm text-muted-foreground w-4">{gateway.priority}</span>
              </div>
            </div>
          </div>

          {/* Expandable Credentials Section */}
          <div className="rounded-lg border bg-muted/30">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors rounded-lg"
            >
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">API Credentials</span>
                {hasCredentials && (
                  <Badge variant="secondary" className="text-xs">
                    Configured
                  </Badge>
                )}
              </div>
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {isExpanded && (
              <div className="p-4 pt-0 space-y-4">
                <Separator />

                {!gateway.isTestMode && (
                  <Alert variant="destructive" className="py-2">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      Live mode is enabled. Transactions will be processed with real money.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  {meta.fields.map((field) => (
                    <div key={field.key} className="space-y-2">
                      <Label htmlFor={`${field.key}-${gateway.id}`} className="text-sm">
                        {field.label}
                      </Label>
                      <Input
                        id={`${field.key}-${gateway.id}`}
                        type={field.type || "text"}
                        value={formData[field.key as keyof typeof formData]}
                        onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                        placeholder={field.placeholder}
                        className="font-mono text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => onUpdate(gateway.id, formData)}
                    disabled={isSaving}
                    className="flex-1"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Save Credentials
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onTest(gateway.id)}
                    disabled={isTesting || !hasCredentials}
                    className="flex-1"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Zap className="h-4 w-4 mr-2" />
                        Test Connection
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  )
}
