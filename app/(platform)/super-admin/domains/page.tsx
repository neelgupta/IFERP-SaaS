"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Globe,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  Search,
  ExternalLink,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  Settings,
} from "lucide-react"
import { useRole } from "@/lib/contexts/role-context"
import { DomainVerificationModal } from "@/components/super-admin/domain-verification-modal"
import { EmergencyAccessModal } from "@/components/super-admin/emergency-access-modal"

// Mock data - in production this would come from an API
const mockDomains = [
  {
    id: "1",
    organizationId: "default-org-id",
    organizationName: "IFERP",
    subdomain: "iferp",
    customDomain: null,
    verified: true,
    plan: "PRO",
    sslStatus: "active",
    createdAt: "2024-01-15",
  },
  {
    id: "2",
    organizationId: "org-ieee",
    organizationName: "IEEE",
    subdomain: "ieee",
    customDomain: "conferences.ieee.org",
    verified: true,
    plan: "ENTERPRISE",
    sslStatus: "active",
    createdAt: "2024-03-20",
  },
  {
    id: "3",
    organizationId: "org-acm",
    organizationName: "ACM",
    subdomain: "acm",
    customDomain: "events.acm.org",
    verified: false,
    plan: "PRO",
    sslStatus: "pending",
    createdAt: "2024-02-10",
  },
  {
    id: "4",
    organizationId: "org-springer",
    organizationName: "Springer",
    subdomain: "springer",
    customDomain: "conf.springer.com",
    verified: true,
    plan: "ENTERPRISE",
    sslStatus: "active",
    createdAt: "2024-04-01",
  },
]

export default function SuperAdminDomainsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()

  const [verificationModal, setVerificationModal] = useState<{
    open: boolean
    organizationId: string
    organizationName: string
    domain: string
    subdomain: string
  } | null>(null)

  const [emergencyModal, setEmergencyModal] = useState<{
    open: boolean
    organizationId: string
    organizationName: string
    subdomain: string
    customDomain: string | null
  } | null>(null)

  useEffect(() => {
    if (!userRoles.includes("SUPER_ADMIN")) {
      router.push("/admin")
      return
    }
    if (activeRole !== "SUPER_ADMIN") {
      setActiveRole("SUPER_ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  const totalDomains = mockDomains.length
  const customDomains = mockDomains.filter((d) => d.customDomain).length
  const verifiedDomains = mockDomains.filter((d) => d.verified && d.customDomain).length
  const pendingDomains = mockDomains.filter((d) => !d.verified && d.customDomain).length

  const handleVerify = (domain: (typeof mockDomains)[0]) => {
    if (!domain.customDomain) return

    setVerificationModal({
      open: true,
      organizationId: domain.organizationId,
      organizationName: domain.organizationName,
      domain: domain.customDomain,
      subdomain: domain.subdomain,
    })
  }

  const handleEmergencyAccess = (domain: (typeof mockDomains)[0]) => {
    setEmergencyModal({
      open: true,
      organizationId: domain.organizationId,
      organizationName: domain.organizationName,
      subdomain: domain.subdomain,
      customDomain: domain.customDomain,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Domain Management</h1>
        <p className="text-muted-foreground">Monitor and manage custom domains across all organizations</p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Organizations</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDomains}</div>
            <p className="text-xs text-muted-foreground">Active organizations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Custom Domains</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customDomains}</div>
            <p className="text-xs text-muted-foreground">
              {((customDomains / totalDomains) * 100).toFixed(0)}% adoption rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{verifiedDomains}</div>
            <p className="text-xs text-muted-foreground">Successfully configured</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingDomains}</div>
            <p className="text-xs text-muted-foreground">Awaiting verification</p>
          </CardContent>
        </Card>
      </div>

      {/* Domains Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Domains</CardTitle>
              <CardDescription>Manage custom domains and verification status</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search domains..." className="pl-8 w-[250px]" />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Subdomain</TableHead>
                <TableHead>Custom Domain</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>SSL</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockDomains.map((domain) => (
                <TableRow key={domain.id}>
                  <TableCell className="font-medium">{domain.organizationName}</TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{domain.subdomain}.platform.com</code>
                  </TableCell>
                  <TableCell>
                    {domain.customDomain ? (
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted px-2 py-1 rounded">{domain.customDomain}</code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => window.open(`https://${domain.customDomain}`, "_blank")}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">None</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {domain.customDomain ? (
                      domain.verified ? (
                        <Badge variant="default" className="gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      )
                    ) : (
                      <Badge variant="secondary">Subdomain Only</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {domain.customDomain ? (
                      domain.sslStatus === "active" ? (
                        <Badge variant="default" className="gap-1 bg-green-600">
                          <Shield className="h-3 w-3" />
                          Active
                        </Badge>
                      ) : domain.sslStatus === "pending" ? (
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <XCircle className="h-3 w-3" />
                          Failed
                        </Badge>
                      )
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={domain.plan === "ENTERPRISE" ? "default" : "secondary"}>{domain.plan}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {domain.customDomain && (
                        <Button variant="ghost" size="sm" onClick={() => handleVerify(domain)} title="Verify DNS">
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Verify
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEmergencyAccess(domain)}
                        title="Emergency Access"
                      >
                        <Settings className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {verificationModal && (
        <DomainVerificationModal
          open={verificationModal.open}
          onOpenChange={(open) => !open && setVerificationModal(null)}
          organizationId={verificationModal.organizationId}
          organizationName={verificationModal.organizationName}
          domain={verificationModal.domain}
          subdomain={verificationModal.subdomain}
          onVerified={() => {
            setVerificationModal(null)
            window.location.reload()
          }}
        />
      )}

      {emergencyModal && (
        <EmergencyAccessModal
          open={emergencyModal.open}
          onOpenChange={(open) => !open && setEmergencyModal(null)}
          organizationId={emergencyModal.organizationId}
          organizationName={emergencyModal.organizationName}
          subdomain={emergencyModal.subdomain}
          customDomain={emergencyModal.customDomain}
        />
      )}
    </div>
  )
}
