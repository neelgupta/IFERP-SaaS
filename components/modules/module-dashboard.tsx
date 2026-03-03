"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { SessionUser } from "@/lib/auth"
import { ArrowRight, Building2, BookOpen, BarChart3 } from "lucide-react"
import { SupportTierSelector } from "./support-tier-selector"

interface ModuleInfo {
  id: string
  name: string
  description: string
  icon: string
  basePath: string
  isAvailable: boolean
}

interface ModuleDashboardProps {
  user: SessionUser
  modules: ModuleInfo[]
}

const moduleIcons = {
  presentation: BarChart3,
  school: Building2,
  book: BookOpen,
  default: BarChart3,
}

export function ModuleDashboard({ user, modules }: ModuleDashboardProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-bold tracking-tight">Welcome back, {user.firstName || user.email}</h1>
          <p className="text-lg text-muted-foreground">Select a module to continue</p>
        </div>

        <div className="space-y-16">
          {/* Module Grid */}
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2 lg:grid-cols-3">
            {modules.map((module) => {
              const IconComponent = moduleIcons[module.icon as keyof typeof moduleIcons] || moduleIcons.default

              return (
                <Link key={module.id} href={module.basePath}>
                  <Card className="group flex h-full flex-col transition-all hover:scale-105 hover:shadow-xl">
                    <CardHeader>
                      <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <IconComponent className="size-6" />
                      </div>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        {module.name}
                        {module.id === "module-campus-partner" && (
                          <Badge variant="secondary" className="text-[10px] font-semibold">
                            ADDON
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription>{module.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto">
                      <Button
                        variant="ghost"
                        className="group-hover:translate-x-1 w-full justify-between transition-transform"
                      >
                        Open Module
                        <ArrowRight className="size-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>

          {/* Quick Stats */}
          <div className="mx-auto max-w-5xl">
            <Card>
              <CardHeader>
                <CardTitle>Your Account</CardTitle>
                <CardDescription>Quick overview of your access</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4">
                    <div className="mb-2 text-2xl font-bold">{modules.length}</div>
                    <div className="text-sm text-muted-foreground">Active Modules</div>
                  </div>
                  <div className="rounded-lg border p-4">
                    <div className="mb-2 text-2xl font-bold">{user.role}</div>
                    <div className="text-sm text-muted-foreground">Primary Role</div>
                  </div>
                  <div className="rounded-lg border p-4">
                    <div className="mb-2 text-2xl font-bold">{user.organization?.brandName}</div>
                    <div className="text-sm text-muted-foreground">Organization</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Support Tier Selection */}
          <div className="mx-auto max-w-7xl">
            <SupportTierSelector currentTier={user.organization?.supportTier} />
          </div>
        </div>
      </div>
    </div>
  )
}
