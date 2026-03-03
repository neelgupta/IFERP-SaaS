"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"

const settingCards: any[] = [
  {
    title: "General Settings",
    description: "Configure organization details, timezone, and regional preferences",
    href: "/admin/settings/general",
    icon: Icons.building,
  },
  {
    title: "Branding",
    description: "Customize your platform's logo, colors, and brand identity",
    href: "/admin/settings/branding",
    icon: Icons.palette,
    badge: "PRO",
    badgeVariant: "default",
  },
  {
    title: "Custom Domains",
    description: "Configure and verify your custom domain for white-label access",
    href: "/admin/settings/domains",
    icon: Icons.globe,
    badge: "PRO",
    badgeVariant: "default",
  },
  {
    title: "SMTP / Email Auth",
    description: "Configure SMTP for authentication OTPs, invitations, and system emails",
    href: "/admin/settings/smtp",
    icon: Icons.mail,
    badge: "NEW",
    badgeVariant: "secondary",
  },
  {
    title: "File Storage",
    description: "Configure where uploaded files and images are stored (S3, R2, local)",
    href: "/admin/settings/storage",
    icon: Icons.hardDrive,
  },
  {
    title: "Payment Gateways",
    description: "Configure Stripe, PayPal, and other payment processors",
    href: "/admin/settings/payment-gateways",
    icon: Icons.creditCard,
  },
  {
    title: "Tax Configuration",
    description: "Set up tax rates and regulations for different regions",
    href: "/admin/settings/tax",
    icon: Icons.receipt,
  },
  {
    title: "Exchange Rates",
    description: "Manage currency exchange rates for international transactions",
    href: "/admin/settings/exchange-rates",
    icon: Icons.arrowLeftRight,
  },
  {
    title: "Email Templates",
    description: "Customize transactional email templates and notification content",
    href: "/admin/email-templates",
    icon: Icons.fileText,
  },
  {
    title: "Messaging Settings",
    description: "Configure SendGrid for the Messaging App with inbound parsing",
    href: "/admin/messaging/settings",
    icon: Icons.messageSquare,
  },
  {
    title: "Newsletter Settings",
    description: "Configure SendGrid for newsletter campaigns and subscriber emails",
    href: "/admin/newsletters/settings",
    icon: Icons.newsletter,
  },
  {
    title: "Zoho CRM",
    description: "Connect Zoho CRM to sync leads, deals, and tasks with your sales team",
    href: "/admin/settings/integrations",
    icon: Icons.externalLink,
    badge: "NEW",
    badgeVariant: "secondary",
  },
  {
    title: "System Settings",
    description: "Advanced system configuration and integrations",
    href: "/admin/settings/system",
    icon: Icons.settings,
  },
]

export default function AdminSettingsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your organization's configuration and preferences</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {settingCards.map((card) => (
          <Link key={card.href} href={card.href}>
            <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 cursor-pointer group">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      {card.icon()}
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        {card.title}
                        {card.badge && (
                          <Badge variant={card.badgeVariant || "secondary"} className="text-xs">
                            {card.badge}
                          </Badge>
                        )}
                      </CardTitle>
                    </div>
                  </div>
                  <div className="text-muted-foreground group-hover:text-foreground transition-colors">
                    <Icons.chevronRight />
                  </div>
                </div>
                <CardDescription className="mt-2">{card.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <div className="pt-8 border-t">
        <h2 className="text-xl font-semibold text-destructive mb-4">Danger Zone</h2>
        <Link href="/admin/settings/delete-organization">
          <Card className="border-destructive/50 hover:border-destructive cursor-pointer group">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-destructive/10 text-destructive">
                    <Icons.trash className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-destructive">Delete Organization</CardTitle>
                    <CardDescription className="mt-1">
                      Permanently delete your organization and all associated data. This action cannot be undone.
                    </CardDescription>
                  </div>
                </div>
                <div className="text-destructive">
                  <Icons.chevronRight />
                </div>
              </div>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  )
}
