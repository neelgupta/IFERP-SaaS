"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { isEventOpsRole } from "@/lib/role-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  Search,
  UserCheck,
  UserX,
  Users,
  RefreshCw,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"

interface Registration {
  id: string
  registrationNumber: string
  status: string
  registrationType: string
  participationMode: string
  groupSize: number
  checkedInAt: string | null
  checkedInBy: string | null
  createdAt: string
  firstName: string
  lastName: string
  email: string
  phone: string
  affiliation: string
  country: string
  conferenceName: string
  conferenceId: string
  categoryName: string
}

export default function EventOpsRegistrationsPage() {
  const { userRole } = useRole()
  const router = useRouter()
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [checkedInFilter, setCheckedInFilter] = useState("all")
  const [conferenceId, setConferenceId] = useState("all")
  const [conferences, setConferences] = useState<{ id: string; name: string }[]>([])
  const [stats, setStats] = useState({ total: 0, checkedIn: 0, notCheckedIn: 0 })
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  useEffect(() => {
    if (!isEventOpsRole(userRole) && userRole !== "ADMIN" && userRole !== "SUPER_ADMIN") {
      router.push("/dashboard")
    }
  }, [userRole, router])

  const fetchRegistrations = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      if (search) params.set("search", search)
      if (checkedInFilter !== "all") params.set("checkedIn", checkedInFilter)
      if (conferenceId !== "all") params.set("conferenceId", conferenceId)

      const res = await fetch(`/api/event-ops/registrations?${params}`)
      if (res.ok) {
        const data = await res.json()
        setRegistrations(data.registrations)
        setTotal(data.total)
        setConferences(data.conferences || [])
        setStats(data.stats || { total: 0, checkedIn: 0, notCheckedIn: 0 })
      }
    } catch (error) {
      console.error("Failed to fetch registrations:", error)
    } finally {
      setIsLoading(false)
    }
  }, [page, search, checkedInFilter, conferenceId])

  useEffect(() => {
    fetchRegistrations()
  }, [fetchRegistrations])

  const handleCheckIn = async (registrationNumber: string) => {
    try {
      const res = await fetch("/api/event-ops/registrations/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationNumber }),
      })
      if (res.ok) {
        fetchRegistrations()
      }
    } catch (error) {
      console.error("Check-in failed:", error)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Registrations</h1>
          <p className="text-muted-foreground mt-1">
            View confirmed registrations and manage check-ins
          </p>
        </div>
        <Button onClick={() => router.push("/event-ops/registrations/walk-in")}>
          <Plus className="mr-2 h-4 w-4" />
          Walk-in Registration
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-blue-100 p-2">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Confirmed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-green-100 p-2">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.checkedIn}</p>
                <p className="text-sm text-muted-foreground">Checked In</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-amber-100 p-2">
                <UserX className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.notCheckedIn}</p>
                <p className="text-sm text-muted-foreground">Not Checked In</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attendee List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or registration number..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="pl-10"
              />
            </div>
            <Select value={checkedInFilter} onValueChange={(v) => { setCheckedInFilter(v); setPage(1) }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Check-in status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="yes">Checked In</SelectItem>
                <SelectItem value="no">Not Checked In</SelectItem>
              </SelectContent>
            </Select>
            <Select value={conferenceId} onValueChange={(v) => { setConferenceId(v); setPage(1) }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Conference" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Conferences</SelectItem>
                {conferences.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={fetchRegistrations}>
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reg #</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Affiliation</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Loading registrations...
                    </TableCell>
                  </TableRow>
                ) : registrations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No registrations found
                    </TableCell>
                  </TableRow>
                ) : (
                  registrations.map((reg) => (
                    <TableRow key={reg.id}>
                      <TableCell className="font-mono text-sm">{reg.registrationNumber}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{reg.firstName} {reg.lastName}</p>
                          <p className="text-sm text-muted-foreground">{reg.email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{reg.affiliation || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{reg.categoryName || reg.registrationType}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {reg.participationMode === "IN_PERSON" ? "In-Person" : "Virtual"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {reg.checkedInAt ? (
                          <Badge className="bg-green-100 text-green-800">
                            <UserCheck className="mr-1 h-3 w-3" />
                            Checked In
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            Not Yet
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!reg.checkedInAt && (
                          <Button
                            size="sm"
                            onClick={() => handleCheckIn(reg.registrationNumber)}
                          >
                            Check In
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">Page {page} of {totalPages}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
