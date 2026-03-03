"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import useSWR from "swr"
import { useRouter } from "next/navigation"
import {
  Download,
  RefreshCw,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Globe,
  Clock,
  Users,
  AlertCircle,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  UserPlus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Label } from "@/components/ui/label"
import { maskEmail, maskPhone } from "@/lib/messaging/data-masking"
import { useRole } from "@/lib/contexts/role-context"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"

interface Contact {
  id: string
  firstname: string
  lastname: string
  emailid: string
  userid: string
  department: string
  usertype: string
  usercountry: string
  usercity: string
  conferencecountry: string
  conferencecity: string
  yearsofexperience: string
  paperid: string
  papertitle: string
  conferencename: string
  source: string
  lastSynced: string
  status: string
  // Legacy fields for backwards compatibility
  name?: string
  email?: string
  phone?: string
  countryCode?: string
  company?: string
  tags?: string[]
}

interface SourceStat {
  sourceId: string
  sourceName: string
  count: number
}

interface ContactsResponse {
  contacts: Contact[]
  stats: {
    total: number
    salesforce: number
    hubspot: number
    customApi: number
    sources: number
    bySource?: SourceStat[]
  }
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

const sourceColors: Record<string, string> = {
  Salesforce: "bg-blue-100 text-blue-800",
  HubSpot: "bg-orange-100 text-orange-800",
  "Custom API": "bg-purple-100 text-purple-800",
  "IFERP Dashboard": "bg-emerald-100 text-emerald-800",
  "External API": "bg-purple-100 text-purple-800",
  "Manual Entry": "bg-cyan-100 text-cyan-800",
}

const getSourceColor = (sourceName: string) => {
  return sourceColors[sourceName] || "bg-gray-100 text-gray-800"
}

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50]

export function ContactsClient() {
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sourceFilter, setSourceFilter] = useState<string>("all")
  const [revealedContacts, setRevealedContacts] = useState<Set<string>>(new Set())
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [isAddingContact, setIsAddingContact] = useState(false)
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false)
  const [addContactForm, setAddContactForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    countryCode: "+91",
    phone: "",
    company: "",
    userType: "",
    department: "",
    country: "",
    city: "",
  })
  const router = useRouter()
  const { toast } = useToast()

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      if (searchQuery !== debouncedSearch) {
        setDebouncedSearch(searchQuery)
        setCurrentPage(1)
      }
    }, 500)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [searchQuery, debouncedSearch])

  const { activeRole } = useRole()
  const canRevealData = activeRole === "ADMIN"
  const canExport = activeRole === "ADMIN"
  const canAddContact = activeRole === "ADMIN"

  const apiUrl = `/api/admin/messaging/contacts?page=${currentPage}&limit=${rowsPerPage}&source=${sourceFilter}&search=${encodeURIComponent(debouncedSearch)}`
  const { data, error, isLoading, isValidating, mutate } = useSWR<ContactsResponse>(apiUrl, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  })

  useEffect(() => {
    if (data && !hasInitiallyLoaded) {
      setHasInitiallyLoaded(true)
    }
  }, [data, hasInitiallyLoaded])

  const contacts = data?.contacts || []
  const stats = data?.stats || { total: 0, salesforce: 0, hubspot: 0, customApi: 0, sources: 0, bySource: [] }
  const pagination = data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }

  const availableSources: SourceStat[] = Array.isArray(stats.bySource) ? stats.bySource : []

  const toggleReveal = async (contactId: string) => {
    if (!canRevealData) {
      console.log(`[AUDIT] BLOCKED: Non-admin user attempted to reveal contact ${contactId}`)
      return
    }

    setRevealedContacts((prev) => {
      const newSet = new Set(prev)
      const isRevealing = !newSet.has(contactId)

      if (isRevealing) {
        newSet.add(contactId)
        const contact = contacts.find((c) => c.id === contactId)
        if (contact) {
          logDataAccess(contactId, `${contact.firstname} ${contact.lastname}`)
        }
      } else {
        newSet.delete(contactId)
      }

      return newSet
    })
  }

  const handleRefresh = useCallback(async () => {
    try {
      await fetch("/api/admin/messaging/contacts", { method: "POST" })
      await mutate()
      toast({
        title: "Contacts Synced",
        description: "All contacts have been successfully synced.",
        variant: "default",
      })
    } catch (error) {
      console.error("Failed to sync contacts:", error)
      toast({
        title: "Sync Failed",
        description: "Failed to sync contacts. Please try again later.",
        variant: "destructive",
      })
    }
  }, [mutate, toast])

  const handleRowsPerPageChange = (newRowsPerPage: string) => {
    setRowsPerPage(Number.parseInt(newRowsPerPage))
    setCurrentPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
  }

  const handleSourceChange = (value: string) => {
    setSourceFilter(value)
    setCurrentPage(1)
  }

  const logDataAccess = async (contactId: string, contactName: string | undefined) => {
    try {
      await fetch("/api/messaging/audit-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UNMASKED_VIEW",
          actionCategory: "ACCESS",
          targetType: "CONTACT",
          targetId: contactId,
          targetName: contactName,
          description: `Admin viewed contact: ${contactName}`,
          severity: "INFO",
        }),
      })
    } catch (error) {
      console.error("[v0] Error logging data access:", error)
    }
  }

  const getDisplayName = (contact: Contact) => {
    if (contact.firstname || contact.lastname) {
      return `${contact.firstname || ""} ${contact.lastname || ""}`.trim()
    }
    return contact.name || contact.emailid || contact.email || "Unknown"
  }

  const getInitials = (contact: Contact) => {
    const name = getDisplayName(contact)
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const truncateText = (text: string | undefined, maxLength: number) => {
    if (!text) return "-"
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + "..."
  }

  const handleAddContact = async () => {
    if (!addContactForm.email || !addContactForm.firstName) {
      toast({
        title: "Validation Error",
        description: "First name and email are required",
        variant: "destructive",
      })
      return
    }

    setIsAddingContact(true)
    try {
      const submitData = {
        ...addContactForm,
        phone: addContactForm.phone ? addContactForm.phone.replace(/^0+/, "") : "",
        countryCode: addContactForm.countryCode,
      }
      const response = await fetch("/api/admin/messaging/contacts/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to add contact")
      }

      // Show success toast
      toast({
        title: "Contact Added",
        description: `${addContactForm.firstName} ${addContactForm.lastName || ""} has been added successfully.`,
      })

      // Reset form and close dialog
      setAddContactForm({
        firstName: "",
        lastName: "",
        email: "",
        countryCode: "+91",
        phone: "",
        company: "",
        userType: "",
        department: "",
        country: "",
        city: "",
      })
      setShowAddDialog(false)
      // Refresh contacts list
      await mutate()
    } catch (error) {
      console.error("Failed to add contact:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add contact. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsAddingContact(false)
    }
  }

  if (isLoading && !hasInitiallyLoaded) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-5 w-80 mt-2" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-4 w-20 mt-1" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40" />
          </CardHeader>
          <CardContent>
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full mb-2" />
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">External Contacts</h1>
          <p className="text-muted-foreground">View and manage contacts imported from external data sources</p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load contacts. Please try again later.
            <Button variant="link" className="ml-2 p-0 h-auto" onClick={() => mutate()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">External Contacts</h1>
          <p className="text-muted-foreground">View and manage contacts imported from external data sources</p>
        </div>
        <div className="flex items-center gap-2">
          {canAddContact && (
            <Button onClick={() => setShowAddDialog(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Contact
            </Button>
          )}
          <Button variant="outline" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync All
          </Button>
          {canExport && (
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">From {stats.sources} sources</p>
          </CardContent>
        </Card>
        {availableSources.slice(0, 3).map((source) => (
          <Card key={source.sourceId}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{source.sourceName}</CardTitle>
              <Globe className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{source.count}</div>
              <p className="text-xs text-muted-foreground">Synced contacts</p>
            </CardContent>
          </Card>
        ))}
        {/* Show placeholder cards if less than 3 sources */}
        {availableSources.length < 3 &&
          Array.from({ length: 3 - availableSources.length }).map((_, i) => (
            <Card key={`placeholder-${i}`} className="opacity-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">No Source</CardTitle>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">Not connected</p>
              </CardContent>
            </Card>
          ))}
      </div>

      {/* Data Masking Notice */}
      {canRevealData ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Data Protection Active:</strong> Contact information (email, mobile) is masked by default. Click the eye
            icon to reveal full details. All reveal actions are logged for compliance.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            <strong>Restricted Access:</strong> As a non-admin user, you cannot view customer contact details (email).
            This restriction is in place for data privacy compliance.
          </AlertDescription>
        </Alert>
      )}

      {/* Contacts Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Imported Contacts</CardTitle>
              <CardDescription>{pagination.total} contacts from external sources</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {isValidating && hasInitiallyLoaded && (
                <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
              )}
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
            <div className="flex-1">
              <Input
                placeholder="Search by name, email, mobile, paper title..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={sourceFilter} onValueChange={handleSourceChange}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {availableSources.map((source) => (
                  <SelectItem key={source.sourceId} value={source.sourceId}>
                    {source.sourceName} ({source.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="block md:hidden space-y-4">
            {contacts.map((contact) => {
              const isRevealed = revealedContacts.has(contact.id)
              const displayEmail = contact.emailid || contact.email || ""
              return (
                <Card
                  key={contact.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedContact(contact)}
                >
                  <CardContent className="p-4 space-y-3">
                    {/* Header row with name and source */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>{getInitials(contact)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{getDisplayName(contact)}</p>
                          {contact.userid && <p className="text-xs text-muted-foreground">ID: {contact.userid}</p>}
                        </div>
                      </div>
{/* Use getSourceColor helper function */}
  <Badge variant="outline" className={getSourceColor(contact.source || "Manual Entry")}>
  {contact.source || "Manual Entry"}
  </Badge>
  </div>

                    {/* Email row */}
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <code className="text-xs bg-muted px-2 py-1 rounded flex-1 truncate">
                        {isRevealed && canRevealData ? displayEmail : maskEmail(displayEmail)}
                      </code>
                      {canRevealData && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleReveal(contact.id)
                          }}
                        >
                          {isRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      )}
                    </div>

                    {/* Phone row */}
                    {contact.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <code className="text-xs bg-muted px-2 py-1 rounded flex-1 truncate">
                          {isRevealed && canRevealData 
                            ? `${contact.countryCode ? `+${contact.countryCode} ` : ""}${contact.phone}`
                            : maskPhone(`${contact.countryCode ? `+${contact.countryCode}` : ""}${contact.phone}`)}
                        </code>
                        {canRevealData && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleReveal(contact.id)
                            }}
                          >
                            {isRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        )}
                      </div>
                    )}

                    {/* User Type */}
                    {contact.usertype && (
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="secondary">{contact.usertype}</Badge>
                      </div>
                    )}

                    {/* Paper Info */}
                    {contact.papertitle && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-sm font-medium">Paper</span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 pl-6">{contact.papertitle}</p>
                        {contact.paperid && (
                          <code className="text-xs bg-muted px-2 py-0.5 rounded ml-6">{contact.paperid}</code>
                        )}
                      </div>
                    )}

                    {/* Conference Info */}
                    {contact.conferencename && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm line-clamp-1">{contact.conferencename}</span>
                        </div>
                        {(contact.conferencecity || contact.conferencecountry) && (
                          <div className="flex items-center gap-1 pl-6 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {[contact.conferencecity, contact.conferencecountry].filter(Boolean).join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Footer with last synced */}
                    <div className="flex items-center justify-end pt-2 border-t text-xs text-muted-foreground">
                      <Clock className="h-3 w-3 mr-1" />
                      {contact.lastSynced ? new Date(contact.lastSynced).toLocaleDateString() : "Never"}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <TooltipProvider>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Name</TableHead>
                    <TableHead className="min-w-[180px]">Email ID</TableHead>
                    <TableHead className="min-w-[150px]">Phone</TableHead>
                    <TableHead className="min-w-[100px]">User Type</TableHead>
                    <TableHead className="min-w-[120px]">Paper ID</TableHead>
                    <TableHead className="min-w-[200px]">Paper Title</TableHead>
                    <TableHead className="min-w-[180px]">Conference</TableHead>
                    <TableHead className="min-w-[130px]">Source</TableHead>
                    <TableHead className="min-w-[110px]">Last Synced</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((contact) => {
                    const isRevealed = revealedContacts.has(contact.id)
                    const displayEmail = contact.emailid || contact.email || ""
                    return (
                      <TableRow key={contact.id} onClick={() => setSelectedContact(contact)} className="cursor-pointer">
                        {/* Name Column (firstname + lastname) */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">{getInitials(contact)}</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="font-medium">{getDisplayName(contact)}</span>
                              {contact.userid && (
                                <span className="text-xs text-muted-foreground">ID: {contact.userid}</span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Email ID Column */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <code className="text-xs bg-muted px-1.5 py-0.5 rounded truncate max-w-[150px]">
                              {isRevealed && canRevealData ? displayEmail : maskEmail(displayEmail)}
                            </code>
                            {canRevealData && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleReveal(contact.id)
                                }}
                                title={isRevealed ? "Hide email" : "Show email"}
                              >
                                {isRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                              </Button>
                            )}
                          </div>
                        </TableCell>

                        {/* Phone Column */}
                        <TableCell>
                          {contact.phone ? (
                            <div className="flex items-center gap-2">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              <code className="text-xs bg-muted px-1.5 py-0.5 rounded truncate max-w-[130px]">
                                {isRevealed && canRevealData 
                                  ? `${contact.countryCode ? `+${contact.countryCode} ` : ""}${contact.phone}`
                                  : maskPhone(`${contact.countryCode ? `+${contact.countryCode}` : ""}${contact.phone}`)}
                              </code>
                              {canRevealData && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleReveal(contact.id)
                                  }}
                                  title={isRevealed ? "Hide phone" : "Show phone"}
                                >
                                  {isRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* User Type Column */}
                        <TableCell>
                          {contact.usertype ? (
                            <Badge variant="outline" className="font-normal">
                              <GraduationCap className="h-3 w-3 mr-1" />
                              {contact.usertype}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Paper ID Column */}
                        <TableCell>
                          {contact.paperid ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <code className="text-xs bg-muted px-1.5 py-0.5 rounded cursor-help">
                                  {truncateText(contact.paperid, 15)}
                                </code>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-mono text-xs">{contact.paperid}</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Paper Title Column */}
                        <TableCell>
                          {contact.papertitle ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-1 cursor-help">
                                  <FileText className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                  <span className="text-sm truncate max-w-[180px]">
                                    {truncateText(contact.papertitle, 30)}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[400px]">
                                <p className="text-sm">{contact.papertitle}</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Conference Column */}
                        <TableCell>
                          {contact.conferencename ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex flex-col cursor-help">
                                  <span className="text-sm truncate max-w-[160px]">
                                    {truncateText(contact.conferencename, 25)}
                                  </span>
                                  {(contact.conferencecity || contact.conferencecountry) && (
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                      <MapPin className="h-2.5 w-2.5" />
                                      {[contact.conferencecity, contact.conferencecountry].filter(Boolean).join(", ")}
                                    </span>
                                  )}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[400px]">
                                <p className="text-sm font-medium">{contact.conferencename}</p>
                                {(contact.conferencecity || contact.conferencecountry) && (
                                  <p className="text-xs text-muted-foreground">
                                    {[contact.conferencecity, contact.conferencecountry].filter(Boolean).join(", ")}
                                  </p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        {/* Source Column */}
<TableCell>
  {/* Use getSourceColor helper function */}
  <Badge variant="outline" className={getSourceColor(contact.source || "Manual Entry")}>
  {contact.source || "Manual Entry"}
  </Badge>
  </TableCell>

                        {/* Last Synced Column */}
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {contact.lastSynced ? new Date(contact.lastSynced).toLocaleDateString() : "Never"}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </TooltipProvider>
          </div>

          {contacts.length === 0 && (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-medium">No contacts found</h3>
              <p className="text-sm text-muted-foreground">Try adjusting your search or filter criteria</p>
            </div>
          )}

          {pagination.total > 0 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Rows per page:</span>
                <Select value={rowsPerPage.toString()} onValueChange={handleRowsPerPageChange}>
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROWS_PER_PAGE_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option.toString()}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, pagination.total)}{" "}
                of {pagination.total}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      className="w-8 h-8"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={currentPage === pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Contact</DialogTitle>
            <DialogDescription>Manually add a contact to your organization's contact list.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={addContactForm.firstName}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, firstName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={addContactForm.lastName}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="john.doe@example.com"
                value={addContactForm.email}
                onChange={(e) => setAddContactForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <div className="flex gap-2">
                <Select
                  value={addContactForm.countryCode}
                  onValueChange={(value) => setAddContactForm((prev) => ({ ...prev, countryCode: value }))}
                >
                  <SelectTrigger className="w-[140px] shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="+91">+91 IN</SelectItem>
                    <SelectItem value="+1">+1 US</SelectItem>
                    <SelectItem value="+44">+44 UK</SelectItem>
                    <SelectItem value="+61">+61 AU</SelectItem>
                    <SelectItem value="+971">+971 UAE</SelectItem>
                    <SelectItem value="+65">+65 SG</SelectItem>
                    <SelectItem value="+60">+60 MY</SelectItem>
                    <SelectItem value="+81">+81 JP</SelectItem>
                    <SelectItem value="+49">+49 DE</SelectItem>
                    <SelectItem value="+33">+33 FR</SelectItem>
                    <SelectItem value="+86">+86 CN</SelectItem>
                    <SelectItem value="+82">+82 KR</SelectItem>
                    <SelectItem value="+966">+966 SA</SelectItem>
                    <SelectItem value="+234">+234 NG</SelectItem>
                    <SelectItem value="+27">+27 ZA</SelectItem>
                    <SelectItem value="+55">+55 BR</SelectItem>
                    <SelectItem value="+7">+7 RU</SelectItem>
                    <SelectItem value="+39">+39 IT</SelectItem>
                    <SelectItem value="+34">+34 ES</SelectItem>
                    <SelectItem value="+31">+31 NL</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="9876543210"
                  value={addContactForm.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "")
                    setAddContactForm((prev) => ({ ...prev, phone: val }))
                  }}
                  className="flex-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company">Company / Organization</Label>
                <Input
                  id="company"
                  placeholder="ACME Inc."
                  value={addContactForm.company}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, company: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  placeholder="Research"
                  value={addContactForm.department}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, department: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="userType">User Type</Label>
              <Select
                value={addContactForm.userType}
                onValueChange={(value) => setAddContactForm((prev) => ({ ...prev, userType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select user type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Student">Student</SelectItem>
                  <SelectItem value="Faculty">Faculty</SelectItem>
                  <SelectItem value="Researcher">Researcher</SelectItem>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Speaker">Speaker</SelectItem>
                  <SelectItem value="Sponsor">Sponsor</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  placeholder="India"
                  value={addContactForm.country}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  placeholder="Bangalore"
                  value={addContactForm.city}
                  onChange={(e) => setAddContactForm((prev) => ({ ...prev, city: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddContact}
              disabled={isAddingContact || !addContactForm.email || !addContactForm.firstName}
            >
              {isAddingContact ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Contact
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contact Detail Dialog */}
      <Dialog open={!!selectedContact} onOpenChange={() => setSelectedContact(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Contact Details</DialogTitle>
            <DialogDescription>
              Full information for {selectedContact && getDisplayName(selectedContact)}
            </DialogDescription>
          </DialogHeader>
          {selectedContact && (
            <Tabs defaultValue="info" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="info">Personal Info</TabsTrigger>
                <TabsTrigger value="paper">Paper Details</TabsTrigger>
                <TabsTrigger value="conference">Conference</TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">First Name</label>
                    <p className="text-sm">{selectedContact.firstname || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Last Name</label>
                    <p className="text-sm">{selectedContact.lastname || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">User ID</label>
                    <p className="text-sm font-mono">{selectedContact.userid || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email ID</label>
                    <p className="text-sm font-mono">
                      {(() => {
                        const email = selectedContact.emailid || selectedContact.email || ""
                        if (!email) return "-"
                        const isRevealed = canRevealData && revealedContacts.has(selectedContact.id)
                        return isRevealed ? email : maskEmail(email)
                      })()}
                    </p>
                  </div>
                  {selectedContact.phone && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Phone</label>
                      <p className="text-sm font-mono">
                        {(() => {
                          const phone = selectedContact.phone || ""
                          if (!phone) return "-"
                          const isRevealed = canRevealData && revealedContacts.has(selectedContact.id)
                          return isRevealed ? phone : maskPhone(phone)
                        })()}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">User Type</label>
                    <p className="text-sm">{selectedContact.usertype || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Department</label>
                    <p className="text-sm">{selectedContact.department || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Years of Experience</label>
                    <p className="text-sm">{selectedContact.yearsofexperience || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Location</label>
                    <p className="text-sm">
                      {[selectedContact.usercity, selectedContact.usercountry].filter(Boolean).join(", ") || "-"}
                    </p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="paper" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Paper ID</label>
                    <p className="text-sm font-mono bg-muted px-2 py-1 rounded">{selectedContact.paperid || "-"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Paper Title</label>
                    <p className="text-sm">{selectedContact.papertitle || "-"}</p>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="conference" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Conference Name</label>
                    <p className="text-sm">{selectedContact.conferencename || "-"}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Conference City</label>
                      <p className="text-sm">{selectedContact.conferencecity || "-"}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Conference Country</label>
                      <p className="text-sm">{selectedContact.conferencecountry || "-"}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Source</label>
                      <p className="text-sm">{selectedContact.source}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Last Synced</label>
                      <p className="text-sm">
                        {selectedContact.lastSynced ? new Date(selectedContact.lastSynced).toLocaleString() : "-"}
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
