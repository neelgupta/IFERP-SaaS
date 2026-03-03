"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useParams } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Loader2, User, CreditCard, Ticket, FileText } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const statusOptions = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "WAITLISTED", label: "Waitlisted" },
  { value: "CHECKED_IN", label: "Checked In" },
  { value: "NO_SHOW", label: "No Show" },
]

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
  WAITLISTED: "bg-blue-100 text-blue-800",
  CHECKED_IN: "bg-emerald-100 text-emerald-800",
  NO_SHOW: "bg-gray-100 text-gray-800",
}

export default function AdminRegistrationDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const { toast } = useToast()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/registrations/${params.id}`)
      if (!res.ok) throw new Error("Not found")
      const json = await res.json()
      setData(json)
    } catch {
      toast({ title: "Error", description: "Registration not found", variant: "destructive" })
      router.push("/admin/registrations")
    } finally {
      setLoading(false)
    }
  }, [params.id, toast, router])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleStatusChange = async (newStatus: string) => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/admin/registrations/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error("Failed")
      toast({ title: "Status updated", description: `Registration status set to ${newStatus}` })
      fetchData()
    } catch {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" })
    } finally {
      setUpdating(false)
    }
  }

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === "INR") return `₹${amount?.toLocaleString("en-IN") || 0}`
    return `${currency} ${amount?.toLocaleString() || 0}`
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!data) return null

  const { registration: reg, participants, payments, passes } = data

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/admin/registrations")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">
            Registration {reg.registrationNumber || reg.id.slice(0, 8)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {reg.conferenceName} &middot; Created {new Date(reg.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <Badge className={`text-sm ${statusColors[reg.status] || "bg-gray-100 text-gray-800"}`}>
          {reg.status}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Registrant info */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <User className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Registrant Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Name</p>
                  <p className="font-medium text-foreground">{reg.userFirstName} {reg.userLastName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium text-foreground">{reg.userEmail}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Registration Type</p>
                  <p className="font-medium text-foreground">{reg.registrationType || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Participation Mode</p>
                  <Badge variant="outline">
                    {reg.participationMode === "IN_PERSON" ? "In-Person" : reg.participationMode === "VIRTUAL" ? "Virtual" : "-"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Presentation Type</p>
                  <p className="font-medium text-foreground">{reg.presentationType || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Category</p>
                  <p className="font-medium text-foreground">{reg.categoryName || "-"} ({reg.categoryType || "-"})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Pricing Tier</p>
                  <p className="font-medium text-foreground">{reg.pricingTier || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Group Size</p>
                  <p className="font-medium text-foreground">{reg.groupSize || 1} participant(s)</p>
                </div>
                {reg.referralSource && (
                  <div>
                    <p className="text-xs text-muted-foreground">Referral Source</p>
                    <p className="font-medium text-foreground">{reg.referralSource}</p>
                  </div>
                )}
                {reg.utmSource && (
                  <div>
                    <p className="text-xs text-muted-foreground">UTM Source</p>
                    <p className="font-medium text-foreground">{reg.utmSource}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          {participants && participants.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-2">
                <User className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Participants ({participants.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants.map((p: any, i: number) => (
                      <TableRow key={p.id}>
                        <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                        <TableCell className="font-medium text-foreground">{p.fullName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{p.email}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {p.phoneCountryCode ? `+${p.phoneCountryCode} ` : ""}{p.phone || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Payments */}
          {payments && payments.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-2">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Payments</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium text-foreground">{formatCurrency(p.amount, p.currency)}</TableCell>
                        <TableCell className="text-sm">{p.paymentMethod || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={p.status === "SUCCESS" || p.status === "COMPLETED" ? "default" : "secondary"}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{p.transactionId || "-"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(p.createdAt).toLocaleDateString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Passes */}
          {passes && passes.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-2">
                <Ticket className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Conference Passes</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pass #</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Mode</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Checked In</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {passes.map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.passNumber || "-"}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-foreground">{p.recipientName || "-"}</p>
                            <p className="text-xs text-muted-foreground">{p.recipientEmail || "-"}</p>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{p.passType || "-"}</Badge></TableCell>
                        <TableCell className="text-sm">{p.participantMode === "physical" ? "In-Person" : "Virtual"}</TableCell>
                        <TableCell><Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge></TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.checkedInAt ? new Date(p.checkedInAt).toLocaleString("en-IN") : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column - Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">Update Status</p>
                <Select
                  value={reg.status}
                  onValueChange={handleStatusChange}
                  disabled={updating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Amount</span>
                <span className="text-lg font-bold text-foreground">{formatCurrency(reg.totalAmount || 0, reg.currency || "INR")}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Payment Status</span>
                <Badge className={reg.isPaid ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                  {reg.isPaid ? "Paid" : "Unpaid"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Pricing Tier</span>
                <span className="text-sm font-medium text-foreground">{reg.pricingTier || "-"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
