"use client"

import { useState, useCallback } from "react"
import useSWR from "swr"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  Package,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "CONFIRMED":
    case "ACCEPTED":
      return "default"
    case "PENDING":
    case "UNDER_REVIEW":
    case "SUBMITTED":
      return "secondary"
    case "REJECTED":
      return "destructive"
    default:
      return "outline"
  }
}

export default function RegistrationLeadsPage() {
  const [search, setSearch] = useState("")
  const [type, setType] = useState("")
  const [page, setPage] = useState(1)
  const limit = 25

  const queryParams = new URLSearchParams()
  if (search) queryParams.set("search", search)
  if (type) queryParams.set("type", type)
  queryParams.set("page", String(page))
  queryParams.set("limit", String(limit))

  const { data, isLoading } = useSWR(
    `/api/admin/registrations/leads?${queryParams.toString()}`,
    fetcher,
    { keepPreviousData: true }
  )

  const leads = data?.leads || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / limit)

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
    setPage(1)
  }, [])

  const startIndex = (page - 1) * limit + 1
  const endIndex = Math.min(page * limit, total)

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Registration Leads</h1>
        <p className="text-sm text-muted-foreground">
          Track registrations and submissions across conferences
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, affiliation, country..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={type} onValueChange={(v) => { setType(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[160px]">
            <FileText className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Lead Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="registration">Registrations</SelectItem>
            <SelectItem value="submission">Submissions</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Count Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {total > 0
            ? `Showing ${startIndex}-${endIndex} of ${total} entries`
            : "No entries found"}
        </p>
      </div>

      {/* Leads Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <TooltipProvider>
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">SL No</TableHead>
                  <TableHead className="w-[100px]">Name</TableHead>
                  <TableHead className="w-[140px]">Contact Info</TableHead>
                  <TableHead className="w-[80px]">Type</TableHead>
                  <TableHead className="w-[180px]">Paper Title</TableHead>
                  <TableHead className="w-[180px]">Conference</TableHead>
                  <TableHead className="w-[100px]">Status / Date</TableHead>
                  <TableHead className="w-[80px] text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      Loading leads...
                    </TableCell>
                  </TableRow>
                ) : leads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      No registration leads found
                    </TableCell>
                  </TableRow>
                ) : (
                  leads.map((lead: Record<string, unknown>, index: number) => {
                    const services = (lead.services as string[]) || []
                    const hasFile = Boolean(lead.fileUrl)
                    const hasServices = services.length > 0

                    return (
                      <TableRow key={lead.id as string}>
                        {/* SL No */}
                        <TableCell className="text-center font-medium text-muted-foreground">
                          {startIndex + index}
                        </TableCell>

                        {/* Name */}
                        <TableCell>
                          <span className="font-medium text-foreground">
                            {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "-"}
                          </span>
                        </TableCell>

                        {/* Contact Info */}
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-xs text-muted-foreground">
                              {lead.email as string}
                            </span>
                            {lead.country && (
                              <span className="text-xs text-muted-foreground">
                                {lead.country as string}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Type */}
                        <TableCell>
                          <Badge
                            variant={lead.leadType === "submission" ? "outline" : "secondary"}
                            className="text-xs"
                          >
                            {lead.leadType === "submission" ? "Submission" : "Registration"}
                          </Badge>
                        </TableCell>

                        {/* Paper Title & Sub No */}
                        <TableCell className="max-w-[180px]">
                          {lead.paperTitle ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-sm font-medium text-foreground line-clamp-2 cursor-default">
                                  {lead.paperTitle as string}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-sm">
                                <p>{lead.paperTitle as string}</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                          {lead.registrationNumber && (
                            <span className="block text-xs font-mono text-muted-foreground mt-0.5">
                              #{lead.registrationNumber as string}
                            </span>
                          )}
                        </TableCell>

                        {/* Conference */}
                        <TableCell className="max-w-[180px]">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-xs text-muted-foreground line-clamp-2 cursor-default block">
                                {(lead.conferenceName as string) || "-"}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-sm">
                              <p>{(lead.conferenceName as string) || "-"}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>

                        {/* Status & Date */}
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant={getStatusVariant(lead.status as string)}
                              className="text-xs w-fit"
                            >
                              {lead.isPaid ? "Paid" : ((lead.status as string) || "").replace(/_/g, " ")}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(lead.createdAt as string)}
                            </span>
                          </div>
                        </TableCell>

                        {/* Actions */}
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            {hasFile && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    asChild
                                  >
                                    <a
                                      href={lead.fileUrl as string}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      download
                                    >
                                      <Download className="h-4 w-4" />
                                    </a>
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Download Paper{lead.fileName ? `: ${lead.fileName}` : ""}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            {hasServices && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center">
                                    <Badge variant="outline" className="text-xs gap-1 cursor-default">
                                      <Package className="h-3 w-3" />
                                      {services.length}
                                    </Badge>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{services.length} add-on service{services.length > 1 ? "s" : ""} selected</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            {!hasFile && !hasServices && (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </TooltipProvider>
        </CardContent>
      </Card>

      {/* Pagination - Always visible when there are results */}
      {total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {startIndex}-{endIndex} of {total} entries
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Prev
            </Button>
            <span className="text-sm text-muted-foreground px-2">
              Page {page} of {totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
