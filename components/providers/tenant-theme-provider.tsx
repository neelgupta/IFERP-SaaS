"use client"

import type React from "react"

import { useEffect } from "react"

export interface TenantConfig {
  id: string
  slug: string
  brandName: string
  logoUrl?: string | null
  primaryColor?: string | null
  secondaryColor?: string | null
  supportEmail: string
}

interface TenantThemeProviderProps {
  tenant: TenantConfig
  children: React.ReactNode
}

export function TenantThemeProvider({ tenant, children }: TenantThemeProviderProps) {
  useEffect(() => {
    if (tenant.primaryColor) {
      document.documentElement.style.setProperty("--primary", tenant.primaryColor)
    }

    if (tenant.secondaryColor) {
      document.documentElement.style.setProperty("--secondary", tenant.secondaryColor)
    }

    const favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement
    if (favicon && tenant.logoUrl) {
      favicon.href = tenant.logoUrl
    }

    const currentTitle = document.title
    if (currentTitle.includes("|")) {
      const parts = currentTitle.split("|")
      document.title = `${parts[0]} | ${tenant.brandName}`
    } else {
      document.title = `${tenant.brandName} Conference Management`
    }
  }, [tenant])

  return <>{children}</>
}
