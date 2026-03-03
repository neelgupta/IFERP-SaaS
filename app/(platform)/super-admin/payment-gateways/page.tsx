"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Check, Settings } from "lucide-react"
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

export default function PaymentGatewaysPage() {
  const [inrGateways] = useState([
    { id: "ccavenue-inr", name: "CCAvenue (India)", enabled: true, currency: "INR", hasCredentials: true },
    { id: "razorpay", name: "Razorpay", enabled: true, currency: "INR", hasCredentials: true },
    { id: "cashfree", name: "Cashfree", enabled: false, currency: "INR", hasCredentials: false },
    { id: "instamojo", name: "Instamojo", enabled: false, currency: "INR", hasCredentials: false },
  ])

  const [usdGateways] = useState([
    { id: "stripe", name: "Stripe", enabled: true, currency: "USD", hasCredentials: true },
    { id: "paypal", name: "PayPal", enabled: false, currency: "USD", hasCredentials: false },
    { id: "ccavenue-usd", name: "CCAvenue (International)", enabled: false, currency: "USD", hasCredentials: false },
  ])

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showConfigureDialog, setShowConfigureDialog] = useState(false)
  const [selectedGateway, setSelectedGateway] = useState<any>(null)

  const [gatewayName, setGatewayName] = useState("")
  const [currency, setCurrency] = useState("INR")

  const { toast } = useToast()

  const handleAddGateway = () => {
    console.log("[v0] Adding gateway:", { gatewayName, currency })
    toast({
      title: "Gateway Added",
      description: `${gatewayName} has been added successfully`,
    })
    setShowAddDialog(false)
    setGatewayName("")
    setCurrency("INR")
  }

  const handleConfigure = () => {
    console.log("[v0] Configuring gateway:", selectedGateway)
    toast({
      title: "Gateway Configured",
      description: `${selectedGateway?.name} credentials have been updated`,
    })
    setShowConfigureDialog(false)
    setSelectedGateway(null)
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Payment Gateways</h1>
          <p className="text-muted-foreground">Configure payment processors based on organization country</p>
        </div>
        <Button className="gap-2" onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4" />
          Add Gateway
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card className="p-6">
          <div className="text-2xl font-bold">
            {inrGateways.filter((g) => g.enabled).length + usdGateways.filter((g) => g.enabled).length}
          </div>
          <div className="text-sm text-muted-foreground">Active Gateways</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">2</div>
          <div className="text-sm text-muted-foreground">Currencies Supported</div>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">{inrGateways.length + usdGateways.length}</div>
          <div className="text-sm text-muted-foreground">Total Gateways</div>
        </Card>
      </div>

      <Card className="p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">Currency Rules</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Define which currency and payment gateways are available based on organization country
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-lg">India</h3>
                <p className="text-sm text-muted-foreground">Organizations registered in India</p>
              </div>
              <Badge variant="default" className="bg-green-500">
                Active
              </Badge>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Currency</span>
                <span className="font-medium">INR (₹)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available Gateways</span>
                <span className="font-medium">{inrGateways.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Enabled</span>
                <span className="font-medium">{inrGateways.filter((g) => g.enabled).length}</span>
              </div>
            </div>
          </div>

          <div className="border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-lg">Rest of World</h3>
                <p className="text-sm text-muted-foreground">All other countries</p>
              </div>
              <Badge variant="default" className="bg-green-500">
                Active
              </Badge>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Currency</span>
                <span className="font-medium">USD ($)</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available Gateways</span>
                <span className="font-medium">{usdGateways.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Enabled</span>
                <span className="font-medium">{usdGateways.filter((g) => g.enabled).length}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="inr" className="space-y-6">
        <TabsList>
          <TabsTrigger value="inr">INR Gateways (India)</TabsTrigger>
          <TabsTrigger value="usd">USD Gateways (Global)</TabsTrigger>
        </TabsList>

        <TabsContent value="inr" className="space-y-4">
          {inrGateways.map((gateway) => (
            <Card key={gateway.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold">{gateway.name}</h3>
                    <Badge variant={gateway.enabled ? "default" : "secondary"}>
                      {gateway.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                    {gateway.hasCredentials && (
                      <Badge variant="outline" className="gap-1">
                        <Check className="h-3 w-3" />
                        Configured
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">Currency: {gateway.currency}</p>

                  {gateway.hasCredentials && gateway.id === "ccavenue-inr" && (
                    <div className="space-y-3">
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-merchant`}>Merchant ID</Label>
                        <Input
                          id={`${gateway.id}-merchant`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-access`}>Access Code</Label>
                        <Input
                          id={`${gateway.id}-access`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-working`}>Working Key</Label>
                        <Input
                          id={`${gateway.id}-working`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch id={`${gateway.id}-test`} defaultChecked />
                        <Label htmlFor={`${gateway.id}-test`}>Test Mode</Label>
                      </div>
                    </div>
                  )}

                  {gateway.hasCredentials && gateway.id === "razorpay" && (
                    <div className="space-y-3">
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-key`}>Key ID</Label>
                        <Input
                          id={`${gateway.id}-key`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-secret`}>Key Secret</Label>
                        <Input
                          id={`${gateway.id}-secret`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-webhook`}>Webhook Secret</Label>
                        <Input
                          id={`${gateway.id}-webhook`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 bg-transparent"
                  onClick={() => {
                    setSelectedGateway(gateway)
                    setShowConfigureDialog(true)
                  }}
                >
                  <Settings className="h-4 w-4" />
                  Configure
                </Button>
              </div>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="usd" className="space-y-4">
          {usdGateways.map((gateway) => (
            <Card key={gateway.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold">{gateway.name}</h3>
                    <Badge variant={gateway.enabled ? "default" : "secondary"}>
                      {gateway.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                    {gateway.hasCredentials && (
                      <Badge variant="outline" className="gap-1">
                        <Check className="h-3 w-3" />
                        Configured
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">Currency: {gateway.currency}</p>

                  {gateway.hasCredentials && gateway.id === "stripe" && (
                    <div className="space-y-3">
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-publishable`}>Publishable Key</Label>
                        <Input
                          id={`${gateway.id}-publishable`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-secret`}>Secret Key</Label>
                        <Input
                          id={`${gateway.id}-secret`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor={`${gateway.id}-webhook`}>Webhook Secret</Label>
                        <Input
                          id={`${gateway.id}-webhook`}
                          type="password"
                          value="••••••••••••"
                          readOnly
                          className="font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 bg-transparent"
                  onClick={() => {
                    setSelectedGateway(gateway)
                    setShowConfigureDialog(true)
                  }}
                >
                  <Settings className="h-4 w-4" />
                  Configure
                </Button>
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Payment Gateway</DialogTitle>
            <DialogDescription>Add a new payment gateway to the platform</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="gateway-name">Gateway Name</Label>
              <Input
                id="gateway-name"
                placeholder="e.g., PayU"
                value={gatewayName}
                onChange={(e) => setGatewayName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">INR (Indian Rupee)</SelectItem>
                  <SelectItem value="USD">USD (US Dollar)</SelectItem>
                  <SelectItem value="EUR">EUR (Euro)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddGateway} disabled={!gatewayName}>
              Add Gateway
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showConfigureDialog} onOpenChange={setShowConfigureDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Configure {selectedGateway?.name}</DialogTitle>
            <DialogDescription>Update gateway credentials and settings</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedGateway?.id === "razorpay" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="key-id">Key ID</Label>
                  <Input id="key-id" type="password" placeholder="rzp_test_..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="key-secret">Key Secret</Label>
                  <Input id="key-secret" type="password" placeholder="Enter secret key" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="webhook-secret">Webhook Secret</Label>
                  <Input id="webhook-secret" type="password" placeholder="Enter webhook secret" />
                </div>
              </>
            )}
            {selectedGateway?.id === "stripe" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="publishable-key">Publishable Key</Label>
                  <Input id="publishable-key" type="password" placeholder="pk_test_..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secret-key">Secret Key</Label>
                  <Input id="secret-key" type="password" placeholder="sk_test_..." />
                </div>
              </>
            )}
            <div className="flex items-center space-x-2">
              <Switch id="test-mode" defaultChecked />
              <Label htmlFor="test-mode">Test Mode</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfigureDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfigure}>Save Configuration</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
