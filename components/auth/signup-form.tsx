"use client"

import type React from "react"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { Checkbox } from "@/components/ui/checkbox"
import { PhoneInputWithCountry } from "@/components/profile/phone-input-with-country"
import { Mail, User } from "lucide-react"

export function SignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectAfterLogin = searchParams.get("redirect") || ""
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    phoneCountryCode: "+91",
    whatsappNumber: "",
    whatsappCountryCode: "+91",
  })
  const [sameWhatsApp, setSameWhatsApp] = useState(true)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          phoneCountryCode: formData.phoneCountryCode,
          whatsappNumber: sameWhatsApp ? formData.phone : formData.whatsappNumber,
          whatsappCountryCode: sameWhatsApp ? formData.phoneCountryCode : formData.whatsappCountryCode,
          sameWhatsappAsPhone: sameWhatsApp,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Signup failed")
      }

      const verifyUrl = `/verify-email?email=${encodeURIComponent(formData.email)}&type=signup${redirectAfterLogin ? `&redirect=${encodeURIComponent(redirectAfterLogin)}` : ""}`
      router.push(verifyUrl)
    } catch (error) {
      alert(error instanceof Error ? error.message : "Signup failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="firstName"
                  placeholder="John"
                  className="pl-10"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="pl-10"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                disabled={isLoading}
              />
            </div>
            <p className="text-xs text-muted-foreground">We will send you a verification code</p>
          </div>

          <PhoneInputWithCountry
            value={formData.phone}
            countryCode={formData.phoneCountryCode}
            onValueChange={(val) => setFormData({ ...formData, phone: val })}
            onCountryCodeChange={(code) => setFormData({ ...formData, phoneCountryCode: code })}
            label="Phone Number"
            required
            disabled={isLoading}
            placeholder="9876543210"
          />

          <div className="flex items-center gap-2">
            <Checkbox
              id="sameWhatsApp"
              checked={sameWhatsApp}
              onCheckedChange={(checked) => {
                setSameWhatsApp(checked === true)
                if (checked === true) {
                  setFormData((prev) => ({
                    ...prev,
                    whatsappNumber: prev.phone,
                    whatsappCountryCode: prev.phoneCountryCode,
                  }))
                }
              }}
              disabled={isLoading}
            />
            <Label htmlFor="sameWhatsApp" className="text-sm font-normal cursor-pointer">
              Same for WhatsApp
            </Label>
          </div>

          {!sameWhatsApp && (
            <PhoneInputWithCountry
              value={formData.whatsappNumber}
              countryCode={formData.whatsappCountryCode}
              onValueChange={(val) => setFormData({ ...formData, whatsappNumber: val })}
              onCountryCodeChange={(code) => setFormData({ ...formData, whatsappCountryCode: code })}
              label="WhatsApp Number"
              required
              disabled={isLoading}
              placeholder="9876543210"
            />
          )}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Sending verification code...
              </>
            ) : (
              "Continue with Email"
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            By creating an account, you agree to our{" "}
            <Link href="/terms" className="text-primary hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
          </p>
        </CardContent>
      </form>
      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href={redirectAfterLogin ? `/login?redirect=${encodeURIComponent(redirectAfterLogin)}` : "/login"} className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  )
}
