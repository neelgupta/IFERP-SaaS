"use client"

import { useState, useEffect } from "react"
import { Loader2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Icons } from "@/components/icons"
import { useToast } from "@/hooks/use-toast"

interface Recipient {
  id: string
  name: string | null
  phone: string | null
  status: string
  errorMessage: string | null
  sentAt: string | null
  deliveredAt: string | null
  readAt: string | null
}

interface DataSource {
  id: string
  name: string
  contactCount: number
}

interface Broadcast {
  id: string
  name: string
  templateName: string
  status: "draft" | "scheduled" | "sending" | "paused" | "completed" | "failed" | "cancelled"
  totalRecipients: number
  sentCount: number
  deliveredCount: number
  readCount: number
  failedCount: number
  deliveryRate: number
  scheduledAt: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  }

export default function WhatsAppBroadcastsPage() {
  const { toast } = useToast()
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([])
  const [dataSources, setDataSources] = useState<DataSource[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [providerTemplates, setProviderTemplates] = useState<Array<{ name: string; category: string; language: string; status: string; content: string }>>([])
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false)
  const [customNumbersText, setCustomNumbersText] = useState("")
  const [showLogsDialog, setShowLogsDialog] = useState(false)
  const [logsBroadcast, setLogsBroadcast] = useState<Broadcast | null>(null)
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(false)
  const [recipientStats, setRecipientStats] = useState<{ total: number; sent: number; delivered: number; read: number; failed: number } | null>(null)
  const [recipientDeliveryRate, setRecipientDeliveryRate] = useState(0)
  const [logsSearch, setLogsSearch] = useState("")
  const [logsPage, setLogsPage] = useState(1)
  const logsPerPage = 10
  const [formData, setFormData] = useState({
    name: "",
    templateName: "",
    dataSourceId: "",
  })

  // Parse custom numbers from textarea (format: "Name:Number" per line)
  const parsedCustomNumbers = customNumbersText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const colonIndex = line.indexOf(":")
      if (colonIndex > 0) {
        const name = line.substring(0, colonIndex).trim()
        const phone = line.substring(colonIndex + 1).trim().replace(/[^0-9]/g, "")
        return { name, phone, valid: phone.length >= 10 && phone.length <= 15 }
      }
      // No colon — treat entire line as phone number
      const phone = line.replace(/[^0-9]/g, "")
      return { name: "", phone, valid: phone.length >= 10 && phone.length <= 15 }
    })

  const validCustomNumbers = parsedCustomNumbers.filter((c) => c.valid)
  const invalidCustomNumbers = parsedCustomNumbers.filter((c) => !c.valid)

  useEffect(() => {
    fetchBroadcasts()
    fetchDataSources()
    fetchProviderTemplates()
  }, [])

  const fetchProviderTemplates = async () => {
    try {
      setIsLoadingTemplates(true)
      const response = await fetch("/api/admin/whatsapp/provider-templates")
      if (response.ok) {
        const data = await response.json()
        setProviderTemplates(data.templates || [])
      }
    } catch (error) {
      console.error("Error fetching templates:", error)
    } finally {
      setIsLoadingTemplates(false)
    }
  }

  const fetchBroadcasts = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/admin/whatsapp/broadcasts")
      if (response.ok) {
        const data = await response.json()
        setBroadcasts(data.broadcasts || [])
      }
    } catch (error) {
      console.error("Error fetching broadcasts:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDataSources = async () => {
    try {
      const response = await fetch("/api/admin/whatsapp/contacts?limit=1")
      if (response.ok) {
        const data = await response.json()
        setDataSources(data.dataSources || [])
      }
    } catch (error) {
      console.error("Error fetching data sources:", error)
    }
  }

  const handleViewLogs = async (broadcast: Broadcast) => {
    setLogsBroadcast(broadcast)
    setShowLogsDialog(true)
    setIsLoadingRecipients(true)
    setLogsSearch("")
    setLogsPage(1)
    setRecipientStats(null)
    setRecipientDeliveryRate(0)
    try {
      const response = await fetch(`/api/admin/whatsapp/broadcasts/${broadcast.id}/recipients`)
      if (response.ok) {
        const data = await response.json()
        setRecipients(data.recipients || [])
        if (data.stats) setRecipientStats(data.stats)
        if (data.deliveryRate !== undefined) setRecipientDeliveryRate(data.deliveryRate)
      }
    } catch (error) {
      console.error("Error fetching recipients:", error)
    } finally {
      setIsLoadingRecipients(false)
    }
  }

  const maskPhone = (phone: string | null): string => {
    if (!phone) return "-"
    const clean = phone.replace(/[^0-9]/g, "")
    if (clean.length <= 4) return clean
    const first2 = clean.slice(0, 2)
    const last2 = clean.slice(-2)
    const middle = "X".repeat(clean.length - 4)
    return `${first2}${middle}${last2}`
  }

  // Filter recipients by search
  const filteredRecipients = recipients.filter((r) => {
    if (!logsSearch.trim()) return true
    const q = logsSearch.toLowerCase()
    return (
      (r.phone && r.phone.toLowerCase().includes(q)) ||
      (r.status && r.status.toLowerCase().includes(q)) ||
      (r.errorMessage && r.errorMessage.toLowerCase().includes(q)) ||
      (r.name && r.name.toLowerCase().includes(q))
    )
  })

  // Pagination
  const totalLogsPages = Math.max(1, Math.ceil(filteredRecipients.length / logsPerPage))
  const paginatedRecipients = filteredRecipients.slice(
    (logsPage - 1) * logsPerPage,
    logsPage * logsPerPage
  )

  const getRecipientStatusBadge = (status: string) => {
    const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      sent: { variant: "outline", label: "Sent" },
      delivered: { variant: "default", label: "Delivered" },
      read: { variant: "default", label: "Read" },
      failed: { variant: "destructive", label: "Failed" },
      pending: { variant: "secondary", label: "Pending" },
    }
    const config = map[status] || { variant: "secondary" as const, label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const handleCreateBroadcast = async () => {
    if (!formData.name || !formData.templateName || !formData.dataSourceId) {
      toast({ title: "Please fill all fields", variant: "destructive" })
      return
    }

    if (formData.dataSourceId === "custom" && validCustomNumbers.length === 0) {
      toast({ title: "Please enter at least one valid phone number", variant: "destructive" })
      return
    }

    try {
      setIsCreating(true)
      const payload: Record<string, unknown> = {
        name: formData.name,
        templateName: formData.templateName,
        dataSourceId: formData.dataSourceId,
      }

      if (formData.dataSourceId === "custom") {
        payload.customNumbers = validCustomNumbers.map((c) => ({
          name: c.name || "User",
          phone: c.phone,
        }))
      }

      const response = await fetch("/api/admin/whatsapp/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const data = await response.json()
        setBroadcasts([data.broadcast, ...broadcasts])
        setShowCreateDialog(false)
        setFormData({ name: "", templateName: "", dataSourceId: "" })
        setCustomNumbersText("")
        toast({ title: "Broadcast created successfully" })
      } else {
        const error = await response.json()
        toast({ title: "Failed to create broadcast", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error creating broadcast", variant: "destructive" })
    } finally {
      setIsCreating(false)
    }
  }

  const handleStartBroadcast = async (broadcastId: string) => {
    try {
      const response = await fetch(`/api/admin/whatsapp/broadcasts/${broadcastId}/start`, {
        method: "POST",
      })

      if (response.ok) {
        const data = await response.json()
        toast({ 
          title: "Broadcast completed", 
          description: `Sent: ${data.broadcast?.sentCount || 0}, Failed: ${data.broadcast?.failedCount || 0}` 
        })
        fetchBroadcasts()
      } else {
        const error = await response.json()
        toast({ title: "Failed to start broadcast", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error starting broadcast", variant: "destructive" })
    }
  }

  const handlePauseBroadcast = async (broadcastId: string) => {
    try {
      const response = await fetch(`/api/admin/whatsapp/broadcasts/${broadcastId}/pause`, {
        method: "POST",
      })

      if (response.ok) {
        fetchBroadcasts()
        toast({ title: "Broadcast paused" })
      } else {
        const error = await response.json()
        toast({ title: "Failed to pause broadcast", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error pausing broadcast", variant: "destructive" })
    }
  }

  const getStatusBadge = (status: Broadcast["status"]) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      draft: { variant: "secondary", label: "Draft" },
      scheduled: { variant: "outline", label: "Scheduled" },
      sending: { variant: "default", label: "Sending" },
      paused: { variant: "outline", label: "Paused" },
      completed: { variant: "secondary", label: "Completed" },
      cancelled: { variant: "destructive", label: "Cancelled" },
    }
    const config = variants[status] || { variant: "secondary" as const, label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-"
    return new Date(dateString).toLocaleDateString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getDeliveryRate = (broadcast: Broadcast) => {
    if (broadcast.totalRecipients === 0) return 0
    return Math.round((broadcast.deliveredCount / broadcast.totalRecipients) * 100)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp Broadcasts</h1>
          <p className="text-muted-foreground">Send bulk WhatsApp messages to contact groups</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Icons.plus className="size-4 mr-2" />
              New Broadcast
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Broadcast</DialogTitle>
              <DialogDescription>
                Send a WhatsApp template message to a group of contacts
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Broadcast Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., January Newsletter"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
  <div className="space-y-2">
  <Label htmlFor="templateName">Template (from Msg91)</Label>
  {isLoadingTemplates ? (
    <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" />
      Loading templates...
    </div>
  ) : providerTemplates.length > 0 ? (
    <Select value={formData.templateName} onValueChange={(value) => setFormData({ ...formData, templateName: value })}>
      <SelectTrigger>
        <SelectValue placeholder="Choose an approved template" />
      </SelectTrigger>
      <SelectContent>
        {providerTemplates.map((t) => (
          <SelectItem key={t.name} value={t.name}>
            {t.name} ({t.category})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    <div className="flex items-center gap-2">
      <p className="text-sm text-muted-foreground">No approved templates found.</p>
      <Button variant="outline" size="sm" onClick={fetchProviderTemplates}>Retry</Button>
    </div>
  )}
  <p className="text-xs text-muted-foreground">
  Select the template from your{" "}
                  <a href="https://control.msg91.com/app/m/l/whatsapp/templates" target="_blank" rel="noopener noreferrer" className="underline">
                    Msg91 Dashboard
                  </a>
                  . Only approved/enabled templates will work.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Contact Source</Label>
                <Select
                  value={formData.dataSourceId}
                  onValueChange={(value) => {
                    setFormData({ ...formData, dataSourceId: value })
                    if (value !== "custom") setCustomNumbersText("")
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a contact source" />
                  </SelectTrigger>
                  <SelectContent>
                    {dataSources.length === 0 ? (
                      <SelectItem value="none" disabled>
                        No contact sources available
                      </SelectItem>
                    ) : (
                      dataSources.map((ds) => (
                        <SelectItem key={ds.id} value={ds.id}>
                          {ds.name} ({ds.contactCount} contacts)
                        </SelectItem>
                      ))
                    )}
                    <SelectItem value="custom">
                      Custom Numbers (enter manually)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.dataSourceId === "custom" && (
                <div className="space-y-2">
                  <Label>Phone Numbers</Label>
                  <Textarea
                    value={customNumbersText}
                    onChange={(e) => setCustomNumbersText(e.target.value)}
                    placeholder={"Enter one contact per line as Name:Number\n\nJohn Doe:911234567890\nAlex Doe:919876543210\nJane Doe:917012345678"}
                    rows={8}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Format: <span className="font-mono">Name:Number</span> (one per line). Use country code without +. If no name is provided, &quot;User&quot; will be used for the template.
                  </p>
                  {parsedCustomNumbers.length > 0 && (
                    <div className="rounded-md border p-3 space-y-1.5 text-sm">
                      <p className="font-medium">
                        {validCustomNumbers.length > 0 && (
                          <span className="text-green-600">{validCustomNumbers.length} valid</span>
                        )}
                        {validCustomNumbers.length > 0 && invalidCustomNumbers.length > 0 && ", "}
                        {invalidCustomNumbers.length > 0 && (
                          <span className="text-red-600">{invalidCustomNumbers.length} invalid</span>
                        )}
                      </p>
                      {validCustomNumbers.length > 0 && (
                        <div className="space-y-0.5 text-muted-foreground">
                          {validCustomNumbers.slice(0, 5).map((c, i) => (
                            <p key={i} className="font-mono text-xs">
                              {c.name || "User"} &rarr; {c.phone}
                            </p>
                          ))}
                          {validCustomNumbers.length > 5 && (
                            <p className="text-xs">...and {validCustomNumbers.length - 5} more</p>
                          )}
                        </div>
                      )}
                      {invalidCustomNumbers.length > 0 && (
                        <div className="space-y-0.5 text-red-600">
                          {invalidCustomNumbers.map((c, i) => (
                            <p key={i} className="text-xs">
                              Invalid: &quot;{c.phone || "(empty)"}&quot; - must be 10-15 digits
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateBroadcast} disabled={isCreating}>
                {isCreating && <Icons.spinner className="size-4 animate-spin mr-2" />}
                Create Broadcast
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Broadcasts</CardTitle>
          <CardDescription>View and manage your WhatsApp broadcast campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Icons.spinner className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : broadcasts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Icons.send className="size-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No broadcasts yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first broadcast to send WhatsApp messages in bulk
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Icons.plus className="size-4 mr-2" />
                Create Broadcast
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {broadcasts.map((broadcast) => (
                  <TableRow key={broadcast.id}>
                    <TableCell className="font-medium">{broadcast.name}</TableCell>
                    <TableCell>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
                        {broadcast.templateName || "-"}
                      </code>
                    </TableCell>
                    <TableCell>{getStatusBadge(broadcast.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress
                          value={(broadcast.sentCount / Math.max(broadcast.totalRecipients, 1)) * 100}
                          className="w-20"
                        />
                        <span className="text-sm text-muted-foreground">
                          {broadcast.sentCount}/{broadcast.totalRecipients}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(broadcast.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {broadcast.status === "draft" && (
                          <Button
                            size="sm"
                            onClick={() => handleStartBroadcast(broadcast.id)}
                          >
                            <Icons.play className="size-4 mr-1" />
                            Start
                          </Button>
                        )}
                        {broadcast.status === "sending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePauseBroadcast(broadcast.id)}
                          >
                            <Icons.pause className="size-4 mr-1" />
                            Pause
                          </Button>
                        )}
                        {broadcast.status === "paused" && (
                          <Button
                            size="sm"
                            onClick={() => handleStartBroadcast(broadcast.id)}
                          >
                            <Icons.play className="size-4 mr-1" />
                            Resume
                          </Button>
                        )}
                        {(broadcast.status === "completed" || broadcast.status === "failed" || broadcast.sentCount > 0) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewLogs(broadcast)}
                          >
                            <Icons.fileText className="size-4 mr-1" />
                            Logs
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delivery Report / Logs Dialog */}
      <Dialog open={showLogsDialog} onOpenChange={(open) => { setShowLogsDialog(open); if (!open) { setRecipients([]); setLogsBroadcast(null); } }}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              Delivery Report: {logsBroadcast?.name}
            </DialogTitle>
            <DialogDescription>
              Template: {logsBroadcast?.templateName} | Sent: {logsBroadcast?.createdAt ? new Date(logsBroadcast.createdAt).toLocaleString() : "-"}
            </DialogDescription>
          </DialogHeader>

          {recipientStats && (
            <div className="flex flex-wrap gap-3 text-sm">
              <div className="rounded-md border px-3 py-2">
                <span className="text-muted-foreground">Total: </span>
                <span className="font-medium">{recipientStats.total}</span>
              </div>
              <div className="rounded-md border px-3 py-2">
                <span className="text-muted-foreground">Sent: </span>
                <span className="font-medium text-green-600">{recipientStats.sent + recipientStats.delivered + recipientStats.read}</span>
              </div>
              <div className="rounded-md border px-3 py-2">
                <span className="text-muted-foreground">Failed: </span>
                <span className="font-medium text-red-600">{recipientStats.failed}</span>
              </div>
              <div className="rounded-md border px-3 py-2">
                <span className="text-muted-foreground">Delivery: </span>
                <span className="font-medium">{recipientDeliveryRate}%</span>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-auto space-y-3">
            {!isLoadingRecipients && recipients.length > 0 && (
              <Input
                placeholder="Search by number, status, or reason..."
                value={logsSearch}
                onChange={(e) => { setLogsSearch(e.target.value); setLogsPage(1) }}
                className="max-w-sm"
              />
            )}

            {isLoadingRecipients ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : recipients.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-muted-foreground">
                No recipient logs found for this broadcast.
              </div>
            ) : filteredRecipients.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-muted-foreground">
                No results matching &quot;{logsSearch}&quot;
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">S.No</TableHead>
                      <TableHead>Number</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Sent At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRecipients.map((r, idx) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-muted-foreground">
                          {(logsPage - 1) * logsPerPage + idx + 1}
                        </TableCell>
                        <TableCell className="font-mono text-sm">{maskPhone(r.phone)}</TableCell>
                        <TableCell>{getRecipientStatusBadge(r.status)}</TableCell>
                        <TableCell className="max-w-48 text-sm text-muted-foreground" title={r.errorMessage || ""}>
                          {r.status === "failed" && r.errorMessage ? (
                            <span className="text-red-600">{r.errorMessage}</span>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {r.sentAt ? new Date(r.sentAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex items-center justify-between text-sm text-muted-foreground pt-2">
                  <span>
                    Showing {(logsPage - 1) * logsPerPage + 1}-{Math.min(logsPage * logsPerPage, filteredRecipients.length)} of {filteredRecipients.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={logsPage <= 1}
                      onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </Button>
                    <span>Page {logsPage} of {totalLogsPages}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={logsPage >= totalLogsPages}
                      onClick={() => setLogsPage((p) => Math.min(totalLogsPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLogsDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
