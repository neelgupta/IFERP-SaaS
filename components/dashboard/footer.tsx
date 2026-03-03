"use client"

import Link from "next/link"
import { useState } from "react"

interface FooterProps {
  tenant?: {
    brandName: string
    contactEmail: string
    supportEmail: string
    plan: string
  }
}

export function DashboardFooter({ tenant }: FooterProps) {
  const [tenantInfo] = useState(
    tenant || {
      brandName: "CMS",
      contactEmail: "contact@example.com",
      supportEmail: "support@example.com",
      plan: "PRO",
    },
  )

  const currentYear = new Date().getFullYear()
  const showAttribution = tenantInfo.plan === "BASIC"

  return (
    <footer className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 mt-auto">
      <div className="px-4 md:px-6 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
            <p className="text-sm font-medium">{tenantInfo.brandName}</p>
            <p className="text-xs text-muted-foreground">&copy; {currentYear} All rights reserved.</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <Link href="/about" className="hover:text-foreground transition-colors">
              About
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Terms
            </Link>
            <a href={`mailto:${tenantInfo.supportEmail}`} className="hover:text-foreground transition-colors">
              Support
            </a>
            <a href={`mailto:${tenantInfo.contactEmail}`} className="hover:text-foreground transition-colors">
              Contact
            </a>
          </div>

          {showAttribution && (
            <div className="text-xs text-muted-foreground">
              Powered by <span className="font-medium">Conference Platform</span>
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
