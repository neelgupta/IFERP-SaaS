"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { TicketStatusBadge } from "@/components/support/ticket-status-badge"
import { TicketPriorityBadge } from "@/components/support/ticket-priority-badge"
import { SLAIndicator } from "@/components/support/sla-indicator"
import { Search, Ticket, AlertCircle } from "lucide-react"
import type { SupportTicket } from "@/lib/types/support"
import { getSupportTier } from "@/lib/services/support-tier"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"

export default function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [filteredTickets, setFilteredTickets] = useState<SupportTicket[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTickets()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [tickets, searchQuery, priorityFilter])

  const fetchTickets = async () => {
    try {
      const response = await fetch("/api/support/tickets")
      const data = await response.json()
      setTickets(data.tickets || [])
    } catch (error) {
      console.error("Failed to fetch tickets:", error)
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...tickets]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (ticket) =>
          ticket.subject.toLowerCase().includes(query) ||
          ticket.organizationName.toLowerCase().includes(query) ||
          ticket.userEmail.toLowerCase().includes(query),
      )
    }

    if (priorityFilter !== "all") {
      filtered = filtered.filter((ticket) => ticket.priority === priorityFilter)
    }

    setFilteredTickets(filtered)
  }

  const getTicketsByStatus = (status: string) => {
    return filteredTickets.filter((ticket) => ticket.status === status)
  }

  const openTickets = getTicketsByStatus("OPEN")
  const inProgressTickets = getTicketsByStatus("IN_PROGRESS")
  const resolvedTickets = getTicketsByStatus("RESOLVED")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Support Tickets</h1>
          <p className="text-muted-foreground">Manage customer support requests across all organizations</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Open</p>
              <p className="text-2xl font-bold">{openTickets.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">In Progress</p>
              <p className="text-2xl font-bold">{inProgressTickets.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Ticket className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Resolved (7 days)</p>
              <p className="text-2xl font-bold">{resolvedTickets.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <Ticket className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{filteredTickets.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <Ticket className="h-6 w-6" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by subject, organization, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="NORMAL">Normal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Tickets Tabs */}
      <Tabs defaultValue="open" className="space-y-4">
        <TabsList>
          <TabsTrigger value="open">
            Open <Badge className="ml-2">{openTickets.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="in-progress">
            In Progress <Badge className="ml-2">{inProgressTickets.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved <Badge className="ml-2">{resolvedTickets.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="all">
            All <Badge className="ml-2">{filteredTickets.length}</Badge>
          </TabsTrigger>
        </TabsList>

        {["open", "in-progress", "resolved", "all"].map((tab) => {
          const tabTickets =
            tab === "open"
              ? openTickets
              : tab === "in-progress"
                ? inProgressTickets
                : tab === "resolved"
                  ? resolvedTickets
                  : filteredTickets

          return (
            <TabsContent key={tab} value={tab} className="space-y-4">
              {loading ? (
                <Card className="p-8 text-center">
                  <p className="text-muted-foreground">Loading tickets...</p>
                </Card>
              ) : tabTickets.length === 0 ? (
                <Card className="p-8 text-center">
                  <Ticket className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No tickets found</p>
                </Card>
              ) : (
                tabTickets.map((ticket) => {
                  const org = ORGANIZATION_SUBSCRIPTIONS.find((o) => o.organizationId === ticket.organizationId)
                  const tier = org ? getSupportTier(org.planName) : "TIER_2_BASIC"

                  return (
                    <Link key={ticket.id} href={`/super-admin/support/${ticket.id}`}>
                      <Card className="p-6 hover:border-primary transition-colors cursor-pointer">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-start gap-3">
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg mb-1">{ticket.subject}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2">{ticket.description}</p>
                              </div>
                              <div className="flex gap-2">
                                <TicketStatusBadge status={ticket.status} />
                                <TicketPriorityBadge priority={ticket.priority} />
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-4">
                                <span>
                                  <span className="text-muted-foreground">Organization:</span>{" "}
                                  <span className="font-medium">{ticket.organizationName}</span>
                                </span>
                                <span>
                                  <span className="text-muted-foreground">From:</span>{" "}
                                  <span className="font-medium">{ticket.userEmail}</span>
                                </span>
                                <Badge variant="outline">{ticket.category}</Badge>
                              </div>

                              <div className="flex items-center gap-4">
                                <SLAIndicator
                                  tier={tier}
                                  priority={ticket.priority}
                                  createdAt={ticket.createdAt}
                                  status={ticket.status}
                                />
                                <span className="text-muted-foreground">
                                  {new Date(ticket.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  )
                })
              )}
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
