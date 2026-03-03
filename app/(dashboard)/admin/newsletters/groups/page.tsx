"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Users,
  Database,
  RefreshCw,
  Cloud,
  Server,
  Plus,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Mail,
  UserMinus,
  Ban,
  Link2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRole } from "@/lib/contexts/role-context"
import Link from "next/link"

interface NewsletterGroup {
  id: string
  name: string
  description: string
  source: string
  sourceId?: string
  emailCount: number
  activeCount: number
  bouncedCount: number
  unsubscribedCount: number
  lastSyncedAt: string | null
  syncStatus: string
  isActive: boolean
}

interface DataSource {
  id: string
  name: string
  source_type: string
  status: string
  isInternal: boolean
}

const sourceIcons: Record<string, typeof Database> = {
  MANUAL: Users,
  INTERNAL: Users,
  REST_API: Server,
  DATABASE: Database,
  CSV: Database,
  WEBHOOK: Cloud,
  // Legacy mappings
  SALESFORCE: Cloud,
  HUBSPOT: Cloud,
  CUSTOM_API: Server,
  CONFERENCE_ATTENDEES: Users,
}

const sourceColors: Record<string, string> = {
  MANUAL: "bg-gray-100 text-gray-800",
  INTERNAL: "bg-gray-100 text-gray-800",
  REST_API: "bg-purple-100 text-purple-800",
  DATABASE: "bg-blue-100 text-blue-800",
  CSV: "bg-yellow-100 text-yellow-800",
  WEBHOOK: "bg-green-100 text-green-800",
  // Legacy mappings
  SALESFORCE: "bg-blue-100 text-blue-800",
  HUBSPOT: "bg-orange-100 text-orange-800",
  CUSTOM_API: "bg-purple-100 text-purple-800",
  CONFERENCE_ATTENDEES: "bg-green-100 text-green-800",
}

export default function NewsletterGroupsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()

  const [groups, setGroups] = useState<NewsletterGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [newGroup, setNewGroup] = useState({ name: "", description: "", source: "", sourceId: "" })
  const [isSaving, setIsSaving] = useState(false)
  const [syncingGroupId, setSyncingGroupId] = useState<string | null>(null)
  const [dataSources, setDataSources] = useState<DataSource[]>([])
  const [isLoadingSources, setIsLoadingSources] = useState(true)

  const isSalesTeamMember =
    activeRole === "SALES_TEAM" || (userRoles.includes("SALES_TEAM") && !userRoles.includes("ADMIN"))

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
    fetchGroups()
    fetchDataSources()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchGroups = async () => {
    try {
      console.log("[v0] Fetching newsletter groups...")
      const response = await fetch("/api/admin/newsletter/groups")
      console.log("[v0] Response status:", response.status)
      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Groups data received:", data)
        setGroups(data.groups || [])
      } else {
        const errorText = await response.text()
        console.error("[v0] Failed to fetch groups:", response.status, errorText)
      }
    } catch (error) {
      console.error("[v0] Failed to fetch groups:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDataSources = async () => {
    try {
      const response = await fetch("/api/data-sources")
      if (response.ok) {
        const data = await response.json()
        setDataSources(data.sources || [])
        // Set default source to first available
        if (data.sources?.length > 0 && !newGroup.sourceId) {
          const defaultSource = data.sources.find((s: DataSource) => s.name === "Manual Entry") || data.sources[0]
          setNewGroup((prev) => ({
            ...prev,
            sourceId: defaultSource.id,
            source: defaultSource.name,
          }))
        }
      }
    } catch (error) {
      console.error("Failed to fetch data sources:", error)
      // Fallback to built-in sources
      setDataSources([
        { id: "internal-manual", name: "Manual Entry", source_type: "INTERNAL", status: "ACTIVE", isInternal: true },
        {
          id: "internal-conference",
          name: "Conference Attendees",
          source_type: "INTERNAL",
          status: "ACTIVE",
          isInternal: true,
        },
      ])
    } finally {
      setIsLoadingSources(false)
    }
  }

  const handleCreateGroup = async () => {
    if (!newGroup.name.trim()) return

    setIsSaving(true)
    try {
      const response = await fetch("/api/admin/newsletter/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroup.name,
          description: newGroup.description,
          source: newGroup.source,
          sourceId: newGroup.sourceId,
        }),
      })
      if (response.ok) {
        const data = await response.json()
        setGroups([...groups, { ...data.group, emailCount: 0, activeCount: 0, bouncedCount: 0, unsubscribedCount: 0 }])
        setIsCreateDialogOpen(false)
        // Reset with default source
        const defaultSource = dataSources.find((s) => s.name === "Manual Entry") || dataSources[0]
        setNewGroup({
          name: "",
          description: "",
          source: defaultSource?.name || "",
          sourceId: defaultSource?.id || "",
        })
      }
    } catch (error) {
      console.error("Failed to create group:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSourceChange = (sourceId: string) => {
    const selectedSource = dataSources.find((s) => s.id === sourceId)
    if (selectedSource) {
      setNewGroup({
        ...newGroup,
        sourceId: sourceId,
        source: selectedSource.name,
      })
    }
  }

  const handleSyncGroup = async (groupId: string) => {
    setSyncingGroupId(groupId)
    // Simulate sync delay
    setTimeout(() => {
      setGroups(
        groups.map((g) =>
          g.id === groupId ? { ...g, lastSyncedAt: new Date().toISOString(), syncStatus: "SUCCESS" } : g,
        ),
      )
      setSyncingGroupId(null)
    }, 2000)
  }

  const filteredGroups = groups.filter(
    (group) =>
      group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      group.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const totalEmails = groups.reduce((sum, g) => sum + g.emailCount, 0)
  const totalActive = groups.reduce((sum, g) => sum + g.activeCount, 0)
  const totalBounced = groups.reduce((sum, g) => sum + g.bouncedCount, 0)
  const totalUnsubscribed = groups.reduce((sum, g) => sum + g.unsubscribedCount, 0)

  const getSourceLabel = (group: NewsletterGroup) => {
    // Check if source matches a data source name
    const matchingSource = dataSources.find((s) => s.name === group.source || s.id === group.sourceId)
    return matchingSource?.name || group.source || "Unknown"
  }

  const getSourceType = (group: NewsletterGroup) => {
    const matchingSource = dataSources.find((s) => s.name === group.source || s.id === group.sourceId)
    return matchingSource?.source_type || "MANUAL"
  }

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contact Groups</h1>
          <p className="text-muted-foreground">
            Manage contact lists for newsletter campaigns. Only group names and counts are displayed.
          </p>
        </div>
        {!isSalesTeamMember && (
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/messaging/data-sources">
                <Link2 className="mr-2 h-4 w-4" />
                Manage Data Sources
              </Link>
            </Button>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Group
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Contact Group</DialogTitle>
                  <DialogDescription>Create a new contact group for newsletter campaigns</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Group Name</Label>
                    <Input
                      id="name"
                      value={newGroup.name}
                      onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                      placeholder="e.g., Conference 2024 Attendees"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newGroup.description}
                      onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                      placeholder="Brief description of this contact group"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="source">Source</Label>
                    <Select value={newGroup.sourceId} onValueChange={handleSourceChange} disabled={isLoadingSources}>
                      <SelectTrigger>
                        <SelectValue placeholder={isLoadingSources ? "Loading sources..." : "Select a source"} />
                      </SelectTrigger>
                      <SelectContent>
                        {/* Internal/Built-in sources */}
                        {dataSources.filter((s) => s.isInternal || s.source_type === "INTERNAL").length > 0 && (
                          <>
                            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                              Built-in Sources
                            </div>
                            {dataSources
                              .filter((s) => s.isInternal || s.source_type === "INTERNAL")
                              .map((source) => (
                                <SelectItem key={source.id} value={source.id}>
                                  {source.name}
                                </SelectItem>
                              ))}
                          </>
                        )}
                        {/* External/Connected sources */}
                        {dataSources.filter((s) => !s.isInternal && s.source_type !== "INTERNAL").length > 0 && (
                          <>
                            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-1">
                              Connected Sources
                            </div>
                            {dataSources
                              .filter((s) => !s.isInternal && s.source_type !== "INTERNAL")
                              .map((source) => (
                                <SelectItem key={source.id} value={source.id}>
                                  <div className="flex items-center gap-2">
                                    {source.name}
                                    {source.status === "ACTIVE" && (
                                      <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                    )}
                                  </div>
                                </SelectItem>
                              ))}
                          </>
                        )}
                        {/* Link to add more sources */}
                        {dataSources.filter((s) => !s.isInternal && s.source_type !== "INTERNAL").length === 0 && (
                          <div className="px-2 py-2 text-xs text-muted-foreground border-t">
                            <Link
                              href="/admin/messaging/data-sources"
                              className="text-primary hover:underline"
                              onClick={() => setIsCreateDialogOpen(false)}
                            >
                              + Connect external data sources
                            </Link>
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">Select where contacts for this group will come from</p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateGroup}
                    disabled={isSaving || !newGroup.name.trim() || !newGroup.sourceId}
                  >
                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Create Group
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEmails.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across {groups.length} groups</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalActive.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {totalEmails > 0 ? ((totalActive / totalEmails) * 100).toFixed(1) : 0}% of total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bounced</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBounced.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {totalEmails > 0 ? ((totalBounced / totalEmails) * 100).toFixed(1) : 0}% of total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unsubscribed</CardTitle>
            <UserMinus className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUnsubscribed.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {totalEmails > 0 ? ((totalUnsubscribed / totalEmails) * 100).toFixed(1) : 0}% of total
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Input
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
          <Database className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      {/* Groups Table */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Groups</CardTitle>
          <CardDescription>
            Contact groups display names and email counts only. No individual contact data is shown.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Source</TableHead>
                  <TableHead className="text-right">Emails</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Active</TableHead>
                  <TableHead className="hidden lg:table-cell">Sync Status</TableHead>
                  {!isSalesTeamMember && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGroups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isSalesTeamMember ? 5 : 6} className="text-center py-8 text-muted-foreground">
                      No contact groups found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGroups.map((group) => {
                    const sourceType = getSourceType(group)
                    const SourceIcon = sourceIcons[sourceType] || Database
                    return (
                      <TableRow key={group.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{group.name}</p>
                            {group.description && (
                              <p className="text-sm text-muted-foreground truncate max-w-[200px] sm:max-w-[300px]">
                                {group.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="secondary" className={`gap-1 ${sourceColors[sourceType] || ""}`}>
                            <SourceIcon className="h-3 w-3" />
                            {getSourceLabel(group)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">{group.emailCount.toLocaleString()}</TableCell>
                        <TableCell className="text-right hidden md:table-cell">
                          <span className="text-green-600">{group.activeCount.toLocaleString()}</span>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {group.syncStatus === "SUCCESS" ? (
                            <Badge variant="outline" className="gap-1 text-green-600 border-green-200">
                              <CheckCircle className="h-3 w-3" />
                              Synced
                            </Badge>
                          ) : group.syncStatus === "ERROR" ? (
                            <Badge variant="outline" className="gap-1 text-red-600 border-red-200">
                              <AlertCircle className="h-3 w-3" />
                              Error
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1 text-gray-500">
                              <RefreshCw className="h-3 w-3" />
                              Pending
                            </Badge>
                          )}
                        </TableCell>
                        {!isSalesTeamMember && (
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {sourceType !== "INTERNAL" && sourceType !== "MANUAL" && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => handleSyncGroup(group.id)}
                                      disabled={syncingGroupId === group.id}
                                    >
                                      {syncingGroupId === group.id ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      ) : (
                                        <RefreshCw className="mr-2 h-4 w-4" />
                                      )}
                                      Sync Now
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                <DropdownMenuItem>
                                  <Mail className="mr-2 h-4 w-4" />
                                  Send Campaign
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-red-600">
                                  <Ban className="mr-2 h-4 w-4" />
                                  Delete Group
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
