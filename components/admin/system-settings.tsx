"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Save, Globe, Bell, Shield, Clock, CreditCard, DollarSign, Check, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface GatewayConfig {
  id: string
  name: string
  displayName: string
  logo: string
  supportedCurrencies: string[]
  isEnabled: boolean
  priority: number
  isTestMode: boolean
  merchantId?: string
  apiKey?: string
  apiSecret?: string
  webhookSecret?: string
}

export function SystemSettings() {
  const { toast } = useToast()

  // General Settings
  const [siteName, setSiteName] = useState("Conference Management System")
  const [siteDescription, setSiteDescription] = useState("Academic paper submission and review platform")
  const [supportEmail, setSupportEmail] = useState("support@conference.org")
  const [timezone, setTimezone] = useState("UTC")

  // Review Settings
  const [maxReviewers, setMaxReviewers] = useState(3)
  const [reviewDeadlineDays, setReviewDeadlineDays] = useState(14)
  const [inviteExpiryHours, setInviteExpiryHours] = useState(24)
  const [blindReview, setBlindReview] = useState(true)
  const [doubleBlind, setDoubleBlind] = useState(true)

  // Notification Settings
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [reviewerReminders, setReviewerReminders] = useState(true)
  const [authorUpdates, setAuthorUpdates] = useState(true)
  const [adminAlerts, setAdminAlerts] = useState(true)

  // Security Settings
  const [requireEmailVerification, setRequireEmailVerification] = useState(true)
  const [sessionTimeout, setSessionTimeout] = useState(30)
  const [maxLoginAttempts, setMaxLoginAttempts] = useState(5)

  const [gateways, setGateways] = useState<GatewayConfig[]>([
    {
      id: "ccavenue",
      name: "ccavenue",
      displayName: "CCAvenue",
      logo: "🟠",
      supportedCurrencies: ["INR", "USD"],
      isEnabled: true,
      priority: 1,
      isTestMode: true,
      merchantId: "",
      apiKey: "",
      webhookSecret: "",
    },
    {
      id: "razorpay",
      name: "razorpay",
      displayName: "Razorpay",
      logo: "🔵",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      priority: 2,
      isTestMode: true,
      apiKey: "",
      apiSecret: "",
    },
    {
      id: "cashfree",
      name: "cashfree",
      displayName: "Cashfree",
      logo: "🟢",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      priority: 3,
      isTestMode: true,
      apiKey: "",
      apiSecret: "",
    },
    {
      id: "instamojo",
      name: "instamojo",
      displayName: "Instamojo",
      logo: "🟣",
      supportedCurrencies: ["INR"],
      isEnabled: false,
      priority: 4,
      isTestMode: true,
      apiKey: "",
      apiSecret: "",
    },
    {
      id: "stripe",
      name: "stripe",
      displayName: "Stripe",
      logo: "🟣",
      supportedCurrencies: ["USD"],
      isEnabled: true,
      priority: 1,
      isTestMode: true,
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
    },
    {
      id: "paypal",
      name: "paypal",
      displayName: "PayPal",
      logo: "🔵",
      supportedCurrencies: ["USD"],
      isEnabled: false,
      priority: 2,
      isTestMode: true,
      merchantId: "",
      apiKey: "",
      apiSecret: "",
    },
  ])

  const [exchangeRateMode, setExchangeRateMode] = useState<"manual" | "api">("manual")
  const [manualRate, setManualRate] = useState(83.0)
  const [apiProvider, setApiProvider] = useState("exchangerate-api")
  const [apiKey, setApiKey] = useState("")
  const [updateFrequency, setUpdateFrequency] = useState("daily")
  const [updateTime, setUpdateTime] = useState("10:00")
  const [markupPercentage, setMarkupPercentage] = useState(2.0)
  const [changeThreshold, setChangeThreshold] = useState(0.5)
  const [requireApproval, setRequireApproval] = useState(true)

  const handleSave = (section: string) => {
    toast({
      title: "Settings Saved",
      description: `${section} settings have been updated successfully.`,
    })
  }

  const updateGateway = (id: string, updates: Partial<GatewayConfig>) => {
    setGateways(gateways.map((g) => (g.id === id ? { ...g, ...updates } : g)))
  }

  const getGatewaysByCurrency = (currency: string) => {
    return gateways.filter((g) => g.supportedCurrencies.includes(currency)).sort((a, b) => a.priority - b.priority)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">System Settings</h1>
        <p className="text-muted-foreground">Configure system-wide settings and preferences</p>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
          <TabsTrigger value="general">
            <Globe className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">General</span>
          </TabsTrigger>
          <TabsTrigger value="review">
            <Clock className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Review</span>
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="gateways">
            <CreditCard className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Gateways</span>
          </TabsTrigger>
          <TabsTrigger value="exchange">
            <DollarSign className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Exchange</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Basic configuration for the platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Site Name</Label>
                  <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Support Email</Label>
                  <Input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Site Description</Label>
                <Textarea value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>Default Timezone</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-64">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                    <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                    <SelectItem value="Europe/London">London (GMT)</SelectItem>
                    <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                    <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                    <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => handleSave("General")}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="review" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Review Process Settings</CardTitle>
              <CardDescription>Configure the paper review workflow</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Max Reviewers per Paper</Label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={maxReviewers}
                    onChange={(e) => setMaxReviewers(Number.parseInt(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">Maximum number of reviewers assigned to each paper</p>
                </div>
                <div className="space-y-2">
                  <Label>Review Deadline (days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    value={reviewDeadlineDays}
                    onChange={(e) => setReviewDeadlineDays(Number.parseInt(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">Days given to complete a review</p>
                </div>
                <div className="space-y-2">
                  <Label>Invite Expiry (hours)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={168}
                    value={inviteExpiryHours}
                    onChange={(e) => setInviteExpiryHours(Number.parseInt(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">Hours before reviewer invite expires</p>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Review Type</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Blind Review</p>
                      <p className="text-sm text-muted-foreground">Reviewers cannot see author information</p>
                    </div>
                    <Switch checked={blindReview} onCheckedChange={setBlindReview} />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Double-Blind Review</p>
                      <p className="text-sm text-muted-foreground">Authors also cannot see reviewer information</p>
                    </div>
                    <Switch checked={doubleBlind} onCheckedChange={setDoubleBlind} disabled={!blindReview} />
                  </div>
                </div>
              </div>

              <Button onClick={() => handleSave("Review Process")}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Configure email and system notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Send email notifications for important events</p>
                  </div>
                  <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium">Reviewer Reminders</p>
                    <p className="text-sm text-muted-foreground">Send reminders for pending and overdue reviews</p>
                  </div>
                  <Switch
                    checked={reviewerReminders}
                    onCheckedChange={setReviewerReminders}
                    disabled={!emailNotifications}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium">Author Updates</p>
                    <p className="text-sm text-muted-foreground">Notify authors of submission status changes</p>
                  </div>
                  <Switch checked={authorUpdates} onCheckedChange={setAuthorUpdates} disabled={!emailNotifications} />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium">Admin Alerts</p>
                    <p className="text-sm text-muted-foreground">System alerts for administrators</p>
                  </div>
                  <Switch checked={adminAlerts} onCheckedChange={setAdminAlerts} disabled={!emailNotifications} />
                </div>
              </div>

              <Button onClick={() => handleSave("Notifications")}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Configure authentication and security options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border">
                <div>
                  <p className="font-medium">Require Email Verification</p>
                  <p className="text-sm text-muted-foreground">Users must verify email before accessing the system</p>
                </div>
                <Switch checked={requireEmailVerification} onCheckedChange={setRequireEmailVerification} />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Session Timeout (days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={90}
                    value={sessionTimeout}
                    onChange={(e) => setSessionTimeout(Number.parseInt(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">Days before requiring re-login</p>
                </div>
                <div className="space-y-2">
                  <Label>Max Login Attempts</Label>
                  <Input
                    type="number"
                    min={3}
                    max={10}
                    value={maxLoginAttempts}
                    onChange={(e) => setMaxLoginAttempts(Number.parseInt(e.target.value))}
                  />
                  <p className="text-xs text-muted-foreground">Attempts before account lockout</p>
                </div>
              </div>

              <Button onClick={() => handleSave("Security")}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gateways" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Gateway Configuration</CardTitle>
              <CardDescription>
                Manage payment gateways for different currencies and configure priorities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* INR Gateways */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Badge variant="secondary">INR</Badge>
                    Indian Rupee Gateways
                  </h3>
                  <div className="space-y-4">
                    {getGatewaysByCurrency("INR").map((gateway) => (
                      <Card key={gateway.id} className={gateway.isEnabled ? "" : "opacity-60"}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <span className="text-3xl">{gateway.logo}</span>
                              <div>
                                <h4 className="font-semibold">{gateway.displayName}</h4>
                                <p className="text-sm text-muted-foreground">
                                  Priority: {gateway.priority} | {gateway.isTestMode ? "Test Mode" : "Live Mode"}
                                </p>
                              </div>
                            </div>
                            <Switch
                              checked={gateway.isEnabled}
                              onCheckedChange={(checked) => updateGateway(gateway.id, { isEnabled: checked })}
                            />
                          </div>

                          {gateway.isEnabled && (
                            <div className="space-y-4 pl-12">
                              <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                  <Label>Priority (1 = highest)</Label>
                                  <Input
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={gateway.priority}
                                    onChange={(e) =>
                                      updateGateway(gateway.id, { priority: Number.parseInt(e.target.value) })
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Mode</Label>
                                  <Select
                                    value={gateway.isTestMode ? "test" : "live"}
                                    onValueChange={(value) =>
                                      updateGateway(gateway.id, { isTestMode: value === "test" })
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="test">Test Mode</SelectItem>
                                      <SelectItem value="live">Live Mode</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <Label>Merchant ID / Client ID</Label>
                                <Input
                                  type="password"
                                  placeholder="Enter merchant ID"
                                  value={gateway.merchantId || ""}
                                  onChange={(e) => updateGateway(gateway.id, { merchantId: e.target.value })}
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>API Key</Label>
                                <Input
                                  type="password"
                                  placeholder="Enter API key"
                                  value={gateway.apiKey || ""}
                                  onChange={(e) => updateGateway(gateway.id, { apiKey: e.target.value })}
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>API Secret</Label>
                                <Input
                                  type="password"
                                  placeholder="Enter API secret"
                                  value={gateway.apiSecret || ""}
                                  onChange={(e) => updateGateway(gateway.id, { apiSecret: e.target.value })}
                                />
                              </div>

                              {gateway.webhookSecret !== undefined && (
                                <div className="space-y-2">
                                  <Label>Webhook Secret</Label>
                                  <Input
                                    type="password"
                                    placeholder="Enter webhook secret"
                                    value={gateway.webhookSecret || ""}
                                    onChange={(e) => updateGateway(gateway.id, { webhookSecret: e.target.value })}
                                  />
                                </div>
                              )}

                              <Button size="sm" variant="outline">
                                <Check className="h-4 w-4 mr-2" />
                                Test Connection
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* USD Gateways */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Badge variant="secondary">USD</Badge>
                    US Dollar Gateways
                  </h3>
                  <div className="space-y-4">
                    {getGatewaysByCurrency("USD").map((gateway) => (
                      <Card key={gateway.id} className={gateway.isEnabled ? "" : "opacity-60"}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <span className="text-3xl">{gateway.logo}</span>
                              <div>
                                <h4 className="font-semibold">{gateway.displayName}</h4>
                                <p className="text-sm text-muted-foreground">
                                  Priority: {gateway.priority} | {gateway.isTestMode ? "Test Mode" : "Live Mode"}
                                </p>
                              </div>
                            </div>
                            <Switch
                              checked={gateway.isEnabled}
                              onCheckedChange={(checked) => updateGateway(gateway.id, { isEnabled: checked })}
                            />
                          </div>

                          {gateway.isEnabled && (
                            <div className="space-y-4 pl-12">
                              <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2">
                                  <Label>Priority (1 = highest)</Label>
                                  <Input
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={gateway.priority}
                                    onChange={(e) =>
                                      updateGateway(gateway.id, { priority: Number.parseInt(e.target.value) })
                                    }
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Mode</Label>
                                  <Select
                                    value={gateway.isTestMode ? "test" : "live"}
                                    onValueChange={(value) =>
                                      updateGateway(gateway.id, { isTestMode: value === "test" })
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="test">Test Mode</SelectItem>
                                      <SelectItem value="live">Live Mode</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <Label>API Key</Label>
                                <Input
                                  type="password"
                                  placeholder="Enter API key"
                                  value={gateway.apiKey || ""}
                                  onChange={(e) => updateGateway(gateway.id, { apiKey: e.target.value })}
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>API Secret</Label>
                                <Input
                                  type="password"
                                  placeholder="Enter API secret"
                                  value={gateway.apiSecret || ""}
                                  onChange={(e) => updateGateway(gateway.id, { apiSecret: e.target.value })}
                                />
                              </div>

                              {gateway.webhookSecret !== undefined && (
                                <div className="space-y-2">
                                  <Label>Webhook Secret</Label>
                                  <Input
                                    type="password"
                                    placeholder="Enter webhook secret"
                                    value={gateway.webhookSecret || ""}
                                    onChange={(e) => updateGateway(gateway.id, { webhookSecret: e.target.value })}
                                  />
                                </div>
                              )}

                              <Button size="sm" variant="outline">
                                <Check className="h-4 w-4 mr-2" />
                                Test Connection
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium mb-1">Payment Gateway Priority</p>
                    <p>
                      When multiple gateways are enabled, the system will attempt payment in priority order. If a
                      payment fails with priority 1 gateway, it will automatically failover to priority 2, and so on.
                    </p>
                  </div>
                </div>

                <Button onClick={() => handleSave("Payment Gateways")}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Gateway Configuration
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exchange" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Exchange Rate Management</CardTitle>
              <CardDescription>Configure how exchange rates are managed between USD and INR</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <RadioGroup
                value={exchangeRateMode}
                onValueChange={(value: "manual" | "api") => setExchangeRateMode(value)}
              >
                <div className="flex items-center space-x-2 p-4 rounded-lg border">
                  <RadioGroupItem value="manual" id="manual" />
                  <Label htmlFor="manual" className="flex-1 cursor-pointer">
                    <div className="font-medium">Manual Entry</div>
                    <div className="text-sm text-muted-foreground">
                      Manually set and update exchange rates as needed
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 rounded-lg border">
                  <RadioGroupItem value="api" id="api" />
                  <Label htmlFor="api" className="flex-1 cursor-pointer">
                    <div className="font-medium">Automatic API Updates</div>
                    <div className="text-sm text-muted-foreground">Fetch rates from external API automatically</div>
                  </Label>
                </div>
              </RadioGroup>

              {/* Manual Mode */}
              {exchangeRateMode === "manual" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>USD to INR Exchange Rate</Label>
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <Input
                          type="number"
                          min={1}
                          max={200}
                          step={0.01}
                          value={manualRate}
                          onChange={(e) => setManualRate(Number.parseFloat(e.target.value))}
                          className="text-lg font-semibold"
                        />
                      </div>
                      <div className="text-muted-foreground">1 USD = {manualRate} INR</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Rate Adjustment</Label>
                    <Slider
                      value={[manualRate]}
                      onValueChange={([value]) => setManualRate(value)}
                      min={70}
                      max={95}
                      step={0.1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>70.00</span>
                      <span>82.50</span>
                      <span>95.00</span>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                    <h4 className="font-medium text-sm">Conversion Preview</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>$100 USD</div>
                      <div className="text-right font-medium">₹{(100 * manualRate).toFixed(2)}</div>
                      <div>$250 USD</div>
                      <div className="text-right font-medium">₹{(250 * manualRate).toFixed(2)}</div>
                      <div>$500 USD</div>
                      <div className="text-right font-medium">₹{(500 * manualRate).toFixed(2)}</div>
                      <div>$1000 USD</div>
                      <div className="text-right font-medium">₹{(1000 * manualRate).toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Update Notes (optional)</Label>
                    <Textarea placeholder="e.g., Adjusted for currency volatility" rows={2} />
                  </div>
                </div>
              )}

              {/* API Mode */}
              {exchangeRateMode === "api" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>API Provider</Label>
                    <Select value={apiProvider} onValueChange={setApiProvider}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="exchangerate-api">ExchangeRate-API (Free)</SelectItem>
                        <SelectItem value="fixer">Fixer.io</SelectItem>
                        <SelectItem value="openexchangerates">Open Exchange Rates</SelectItem>
                        <SelectItem value="custom">Custom API</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <Input
                      type="password"
                      placeholder="Enter API key"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Update Frequency</Label>
                      <Select value={updateFrequency} onValueChange={setUpdateFrequency}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hourly">Hourly</SelectItem>
                          <SelectItem value="daily">Daily (Recommended)</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Update Time</Label>
                      <Input type="time" value={updateTime} onChange={(e) => setUpdateTime(e.target.value)} />
                      <p className="text-xs text-muted-foreground">IST timezone</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Markup Percentage</Label>
                    <div className="flex items-center gap-4">
                      <Slider
                        value={[markupPercentage]}
                        onValueChange={([value]) => setMarkupPercentage(value)}
                        min={0}
                        max={10}
                        step={0.1}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        value={markupPercentage}
                        onChange={(e) => setMarkupPercentage(Number.parseFloat(e.target.value))}
                        className="w-20"
                      />
                      <span className="text-muted-foreground">%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Add a buffer to protect against rate fluctuations</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Change Threshold</Label>
                    <div className="flex items-center gap-4">
                      <Slider
                        value={[changeThreshold]}
                        onValueChange={([value]) => setChangeThreshold(value)}
                        min={0}
                        max={5}
                        step={0.1}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        step={0.1}
                        value={changeThreshold}
                        onChange={(e) => setChangeThreshold(Number.parseFloat(e.target.value))}
                        className="w-20"
                      />
                      <span className="text-muted-foreground">%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Only update if rate change exceeds this threshold</p>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Require Admin Approval</p>
                      <p className="text-sm text-muted-foreground">
                        Admin must approve rate changes before they are applied
                      </p>
                    </div>
                    <Switch checked={requireApproval} onCheckedChange={setRequireApproval} />
                  </div>

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                    <h4 className="font-medium text-sm text-blue-900">API Status</h4>
                    <div className="text-sm text-blue-700">
                      <p>Last Sync: Not configured</p>
                      <p>Next Scheduled: N/A</p>
                      <p className="mt-2">Configure your API key to enable automatic updates</p>
                    </div>
                  </div>
                </div>
              )}

              <Button onClick={() => handleSave("Exchange Rate")}>
                <Save className="h-4 w-4 mr-2" />
                Save Exchange Rate Settings
              </Button>
            </CardContent>
          </Card>

          {/* Rate History */}
          <Card>
            <CardHeader>
              <CardTitle>Rate History</CardTitle>
              <CardDescription>Recent exchange rate changes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { date: "Jan 16, 2025", rate: 83.0, by: "Admin", method: "Manual" },
                  { date: "Jan 10, 2025", rate: 82.75, by: "Admin", method: "Manual" },
                  { date: "Jan 5, 2025", rate: 82.5, by: "Admin", method: "Manual" },
                  { date: "Jan 1, 2025", rate: 83.0, by: "Admin", method: "Manual" },
                ].map((entry, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-muted-foreground">{entry.date}</div>
                      <div className="font-medium">1 USD = ₹{entry.rate}</div>
                      <Badge variant="outline" className="text-xs">
                        {entry.method}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">{entry.by}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
