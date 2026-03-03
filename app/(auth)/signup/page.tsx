"use client"

import { Suspense, useEffect, useState } from "react"
import { SignupForm } from "@/components/auth/signup-form"
import { Card, CardContent } from "@/components/ui/card"
import Image from "next/image"

interface Branding {
  brandName: string
  logoUrl: string | null
  primaryColor: string
}

function DynamicLogo() {
  const [branding, setBranding] = useState<Branding>({
    brandName: "CMS",
    logoUrl: null,
    primaryColor: "#000000",
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchBranding() {
      try {
        const response = await fetch("/api/public/branding")
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.branding) {
            setBranding({
              brandName: data.branding.brandName || "CMS",
              logoUrl: data.branding.logoUrl,
              primaryColor: data.branding.primaryColor || "#000000",
            })
          }
        }
      } catch (error) {
        console.error("[signup] Error fetching branding:", error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchBranding()
  }, [])

  if (isLoading) {
    return <LogoSkeleton />
  }

  const isDataUrl = branding.logoUrl?.startsWith("data:")

  return (
    <div className="flex items-center gap-2">
      {branding.logoUrl ? (
        isDataUrl ? (
          <img
            src={branding.logoUrl || "/placeholder.svg"}
            alt={branding.brandName}
            className="rounded-lg h-12 w-auto max-w-[200px] object-contain"
          />
        ) : (
          <Image
            src={branding.logoUrl || "/placeholder.svg"}
            alt={branding.brandName}
            width={200}
            height={48}
            className="rounded-lg h-12 w-auto object-contain"
          />
        )
      ) : (
        <span className="font-bold tracking-tight text-2xl">{branding.brandName}</span>
      )}
    </div>
  )
}

function LogoSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <div className="rounded-lg bg-gray-200 h-12 w-24 animate-pulse" />
    </div>
  )
}

function SignupFormSkeleton() {
  return (
    <Card className="bg-white border border-gray-200 shadow-sm">
      <CardContent className="space-y-4 pt-6">
        <div className="h-10 bg-gray-100 rounded animate-pulse" />
        <div className="h-10 bg-gray-100 rounded animate-pulse" />
        <div className="h-10 bg-gray-100 rounded animate-pulse" />
      </CardContent>
    </Card>
  )
}

function DynamicTitle() {
  const [brandName, setBrandName] = useState("CMS")

  useEffect(() => {
    async function fetchBranding() {
      try {
        const response = await fetch("/api/public/branding")
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.branding?.brandName) {
            setBrandName(data.branding.brandName)
          }
        }
      } catch (error) {
        // Silent fail, use default
      }
    }
    fetchBranding()
  }, [])

  return <h1 className="text-3xl font-bold tracking-tight text-gray-900">Join {brandName}</h1>
}

export default function SignupPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <DynamicLogo />
        </div>
        <div className="text-center space-y-2">
          <DynamicTitle />
          <p className="text-gray-600">Enter your details to get started</p>
        </div>
        <Suspense fallback={<SignupFormSkeleton />}>
          <SignupForm />
        </Suspense>
      </div>
    </div>
  )
}
