"use client"

import React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import {
  Loader2,
  ShoppingCart,
  Plus,
  Minus,
  FileText,
  Presentation,
  Users,
  Award,
  Package,
} from "lucide-react"

interface AddOn {
  id: string
  name: string
  description: string | null
  price: number
  currency: string
  category: string
  maxQuantity: number | null
}

interface CartItem {
  addOn: AddOn
  quantity: number
}

interface AddonsSelectionProps {
  conferenceId: string
  submissionId: string
  onPurchaseComplete?: () => void
}

const categoryIcons: Record<string, React.ReactNode> = {
  author_service: <FileText className="h-5 w-5" />,
  presentation: <Presentation className="h-5 w-5" />,
  pass: <Users className="h-5 w-5" />,
  certificate: <Award className="h-5 w-5" />,
  other: <Package className="h-5 w-5" />,
}

const categoryLabels: Record<string, string> = {
  author_service: "Author Services",
  presentation: "Presentation",
  pass: "Conference Pass",
  certificate: "Certificates",
  other: "Other Services",
}

export function AddonsSelection({
  conferenceId,
  submissionId,
  onPurchaseComplete,
}: AddonsSelectionProps) {
  const [addons, setAddons] = useState<AddOn[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchAddons()
  }, [conferenceId])

  const fetchAddons = async () => {
    try {
      const response = await fetch(`/api/addons?conferenceId=${conferenceId}`)
      if (response.ok) {
        const data = await response.json()
        setAddons(data.addons || [])
      }
    } catch (error) {
      console.error("Error fetching add-ons:", error)
      toast.error("Failed to load add-ons")
    } finally {
      setIsLoading(false)
    }
  }

  const addToCart = (addOn: AddOn) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.addOn.id === addOn.id)
      if (existing) {
        if (addOn.maxQuantity && existing.quantity >= addOn.maxQuantity) {
          toast.error(`Maximum quantity is ${addOn.maxQuantity}`)
          return prev
        }
        return prev.map((item) =>
          item.addOn.id === addOn.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { addOn, quantity: 1 }]
    })
  }

  const removeFromCart = (addOnId: string) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.addOn.id === addOnId)
      if (existing && existing.quantity > 1) {
        return prev.map((item) =>
          item.addOn.id === addOnId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
      }
      return prev.filter((item) => item.addOn.id !== addOnId)
    })
  }

  const updateQuantity = (addOnId: string, quantity: number) => {
    setCart((prev) => {
      const addOn = prev.find((item) => item.addOn.id === addOnId)?.addOn
      if (!addOn) return prev

      if (quantity <= 0) {
        return prev.filter((item) => item.addOn.id !== addOnId)
      }

      if (addOn.maxQuantity && quantity > addOn.maxQuantity) {
        toast.error(`Maximum quantity is ${addOn.maxQuantity}`)
        return prev
      }

      return prev.map((item) =>
        item.addOn.id === addOnId ? { ...item, quantity } : item
      )
    })
  }

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + item.addOn.price * item.quantity, 0)
  }

  const getCartItemQuantity = (addOnId: string) => {
    return cart.find((item) => item.addOn.id === addOnId)?.quantity || 0
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Your cart is empty")
      return
    }

    setIsSubmitting(true)
    try {
      // Create purchases
      const response = await fetch("/api/addons/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          conferenceId,
          items: cart.map((item) => ({
            addOnId: item.addOn.id,
            quantity: item.quantity,
          })),
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to process cart")
      }

      const result = await response.json()

      // Redirect to payment
      toast.success("Proceeding to payment...")
      onPurchaseComplete?.()
    } catch (error) {
      console.error("Checkout error:", error)
      toast.error(error instanceof Error ? error.message : "Checkout failed")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Group addons by category
  const groupedAddons = addons.reduce<Record<string, AddOn[]>>((acc, addon) => {
    const category = addon.category || "other"
    if (!acc[category]) acc[category] = []
    acc[category].push(addon)
    return acc
  }, {})

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (addons.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No Add-ons Available</h3>
          <p className="text-muted-foreground mt-2">
            There are no additional services available for this conference at the moment.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Add-ons by Category */}
      {Object.entries(groupedAddons).map(([category, categoryAddons]) => (
        <Card key={category}>
          <CardHeader>
            <div className="flex items-center gap-2">
              {categoryIcons[category] || categoryIcons.other}
              <CardTitle className="text-lg">
                {categoryLabels[category] || category}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryAddons.map((addon) => {
                const quantity = getCartItemQuantity(addon.id)
                const isInCart = quantity > 0

                return (
                  <div
                    key={addon.id}
                    className={`flex items-start justify-between p-4 rounded-lg border ${
                      isInCart ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{addon.name}</h4>
                        {isInCart && (
                          <Badge variant="secondary" className="text-xs">
                            In Cart
                          </Badge>
                        )}
                      </div>
                      {addon.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {addon.description}
                        </p>
                      )}
                      <p className="text-lg font-semibold mt-2">
                        {addon.currency} {addon.price.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      {isInCart ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 bg-transparent"
                            onClick={() => removeFromCart(addon.id)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            min={0}
                            max={addon.maxQuantity || 99}
                            value={quantity}
                            onChange={(e) =>
                              updateQuantity(addon.id, parseInt(e.target.value) || 0)
                            }
                            className="w-16 h-8 text-center"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 bg-transparent"
                            onClick={() => addToCart(addon)}
                            disabled={
                              addon.maxQuantity !== null && quantity >= addon.maxQuantity
                            }
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addToCart(addon)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Cart Summary */}
      {cart.length > 0 && (
        <Card className="sticky bottom-4 shadow-lg border-primary">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              <CardTitle className="text-lg">Your Cart</CardTitle>
              <Badge>{cart.reduce((sum, item) => sum + item.quantity, 0)} items</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {cart.map((item) => (
                <div key={item.addOn.id} className="flex justify-between text-sm">
                  <span>
                    {item.addOn.name} x {item.quantity}
                  </span>
                  <span className="font-medium">
                    {item.addOn.currency}{" "}
                    {(item.addOn.price * item.quantity).toLocaleString()}
                  </span>
                </div>
              ))}
              <Separator className="my-2" />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>INR {getCartTotal().toLocaleString()}</span>
              </div>
            </div>
            <Button
              className="w-full mt-4"
              onClick={handleCheckout}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Proceed to Payment
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
