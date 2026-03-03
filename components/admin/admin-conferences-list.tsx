"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Plus, MoreHorizontal, Edit, Calendar, MapPin, Globe, FileText, Users } from "lucide-react"
import { formatDate } from "@/lib/date-utils"

interface Conference {
  id: string
  name: string
  shortName: string
  description: string | null
  venue: string | null
  city: string | null
  country: string | null
  startDate: string | null
  endDate: string | null
  submissionDeadline: string | null
  reviewDeadline: string | null
  isActive: boolean
  isPublished: boolean
  _count: {
    submissions: number
    tracks: number
  }
}

export function AdminConferencesList() {
  const router = useRouter()
  const [conferences, setConferences] = useState<Conference[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    shortName: "",
    description: "",
    venue: "",
    city: "",
    country: "",
    startDate: "",
    endDate: "",
    submissionDeadline: "",
    reviewDeadline: "",
    cameraReadyDeadline: "",
    websiteUrl: "",
  })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchConferences()
  }, [])

  const fetchConferences = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/admin/conferences")
      if (response.ok) {
        const data = await response.json()
        setConferences(data.conferences)
      }
    } catch (error) {
      console.error("Failed to fetch conferences:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    setCreating(true)
    try {
      const response = await fetch("/api/admin/conferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setCreateDialogOpen(false)
        setFormData({
          name: "",
          shortName: "",
          description: "",
          venue: "",
          city: "",
          country: "",
          startDate: "",
          endDate: "",
          submissionDeadline: "",
          reviewDeadline: "",
          cameraReadyDeadline: "",
          websiteUrl: "",
        })
        fetchConferences()
      }
    } catch (error) {
      console.error("Failed to create conference:", error)
    } finally {
      setCreating(false)
    }
  }

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      await fetch(`/api/admin/conferences/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      })
      fetchConferences()
    } catch (error) {
      console.error("Failed to update conference:", error)
    }
  }

  const handleTogglePublished = async (id: string, isPublished: boolean) => {
    try {
      await fetch(`/api/admin/conferences/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished }),
      })
      fetchConferences()
    } catch (error) {
      console.error("Failed to update conference:", error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Conference Management</h1>
          <p className="text-muted-foreground">Create and manage conferences</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Conference
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Conference</DialogTitle>
              <DialogDescription>Fill in the details to create a new conference.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Conference Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="International Conference on..."
                  />
                </div>
                <div>
                  <Label>Short Name</Label>
                  <Input
                    value={formData.shortName}
                    onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                    placeholder="ICXYZ 2025"
                  />
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Conference description..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Venue</Label>
                  <Input
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    placeholder="Convention Center"
                  />
                </div>
                <div>
                  <Label>City</Label>
                  <Input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="New York"
                  />
                </div>
                <div>
                  <Label>Country</Label>
                  <Input
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="USA"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Submission Deadline</Label>
                  <Input
                    type="date"
                    value={formData.submissionDeadline}
                    onChange={(e) => setFormData({ ...formData, submissionDeadline: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Review Deadline</Label>
                  <Input
                    type="date"
                    value={formData.reviewDeadline}
                    onChange={(e) => setFormData({ ...formData, reviewDeadline: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Camera Ready Deadline</Label>
                  <Input
                    type="date"
                    value={formData.cameraReadyDeadline}
                    onChange={(e) => setFormData({ ...formData, cameraReadyDeadline: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Website URL</Label>
                <Input
                  value={formData.websiteUrl}
                  onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                  placeholder="https://conference-website.com"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={creating || !formData.name || !formData.shortName}>
                {creating ? "Creating..." : "Create Conference"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conference</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Submissions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : conferences.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No conferences found. Create your first conference.
                  </TableCell>
                </TableRow>
              ) : (
                conferences.map((conference) => (
                  <TableRow key={conference.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{conference.name}</p>
                        <p className="text-sm text-muted-foreground">{conference.shortName}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {conference.city && conference.country ? (
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="h-3 w-3" />
                          {conference.city}, {conference.country}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">TBD</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {conference.startDate ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="h-3 w-3" />
                          {formatDate(new Date(conference.startDate))}
                          {conference.endDate && <> - {formatDate(new Date(conference.endDate))}</>}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">TBD</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {conference._count.submissions}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={conference.isActive}
                        onCheckedChange={(checked) => handleToggleActive(conference.id, checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={conference.isPublished}
                        onCheckedChange={(checked) => handleTogglePublished(conference.id, checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => router.push(`/admin/conferences/${conference.id}`)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => router.push(`/admin/conferences/${conference.id}/tracks`)}>
                            <Users className="h-4 w-4 mr-2" />
                            Manage Tracks
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => router.push(`/admin/conferences/${conference.id}/sessions`)}>
                            <Calendar className="h-4 w-4 mr-2" />
                            Sessions
                          </DropdownMenuItem>
                          {conference.websiteUrl && (
                            <DropdownMenuItem asChild>
                              <a href={conference.websiteUrl} target="_blank" rel="noopener noreferrer">
                                <Globe className="h-4 w-4 mr-2" />
                                Visit Website
                              </a>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
