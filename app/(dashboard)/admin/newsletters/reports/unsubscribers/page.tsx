"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, Search, Loader2, UserX, ChevronLeft, ChevronRight } from "lucide-react"

interface Unsubscriber {
  maskedEmail: string
  maskedName: string
  plan: string
  unsubscribedAt: string
}

const PAGE_SIZE = 20

export default function AllUnsubscribersPage() {
  const router = useRouter()
  const { userRoles, activeRole, setActiveRole } = useAuth()
  const [unsubscribers, setUnsubscribers] = useState<Unsubscriber[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [isLoading, setIsLoading] = useState(true)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchUnsubscribers = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        page: String(page),
      })
      if (search) {
        params.set("search", search)
      }
      const response = await fetch(`/api/admin/newsletter/unsubscribers?${params}`)
      if (response.ok) {
        const data = await response.json()
        setUnsubscribers(data.unsubscribers || [])
        setTotal(data.total || 0)
      }
    } catch (err) {
      console.error("Failed to fetch unsubscribers:", err)
    } finally {
      setIsLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
    fetchUnsubscribers()
  }, [userRoles, activeRole, setActiveRole, router, fetchUnsubscribers])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setSearch(searchInput)
  }

  const handleClearSearch = () => {
    setSearchInput("")
    setSearch("")
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/admin/newsletters/reports")}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Reports
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserX className="h-5 w-5 text-muted-foreground" />
                Unsubscribed Contacts
              </CardTitle>
              <CardDescription>
                {total > 0 ? `${total} total unsubscribed contacts` : "No unsubscribed contacts found"}
              </CardDescription>
            </div>
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email or name..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-8 w-[250px]"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary">
                Search
              </Button>
              {search && (
                <Button type="button" size="sm" variant="ghost" onClick={handleClearSearch}>
                  Clear
                </Button>
              )}
            </form>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : unsubscribers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <UserX className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No unsubscribers found</p>
              {search && (
                <p className="text-sm mt-1">Try a different search term</p>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="hidden sm:table-cell">Plan</TableHead>
                      <TableHead className="text-right">Unsubscribed On</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unsubscribers.map((unsub, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{unsub.maskedName}</TableCell>
                        <TableCell className="text-muted-foreground">{unsub.maskedEmail}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {unsub.plan ? (
                            <Badge variant="secondary" className="text-xs">{unsub.plan}</Badge>
                          ) : (
                            <span className="text-muted-foreground">--</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {new Date(unsub.unsubscribedAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-4 border-t mt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {((page - 1) * PAGE_SIZE) + 1}--{Math.min(page * PAGE_SIZE, total)} of {total}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Prev
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
