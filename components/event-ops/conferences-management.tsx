"use client"

import type React from "react"

import { useState } from "react"
import useSWR from "swr"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Calendar,
  MapPin,
  Users,
  FileText,
  Clock,
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Archive,
  BarChart3,
  Layers,
  CheckCircle2,
  CalendarDays,
  Tag,
  Trash2,
  Loader2,
  AlertCircle,
  Copy,
  FileText as FileTextIcon,
  ClipboardList,
  DollarSign,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { countries } from "@/lib/countries"

// ------- Types -------

interface PricingCategory {
  id?: string
  name: string
  earlyBirdPriceVirtual: string
  standardPriceVirtual: string
  onSpotPriceVirtual: string
  earlyBirdPriceInPerson: string
  standardPriceInPerson: string
  onSpotPriceInPerson: string
  isActive: boolean
}

interface Conference {
  id: string
  name: string
  slug: string
  conferenceCode: string | null
  shortDescription: string | null
  description: string | null
  venue: string | null
  address: string | null
  city: string | null
  country: string | null
  startDate: string | null
  endDate: string | null
  submissionDeadline: string | null
  reviewDeadline: string | null
  registrationDeadline: string | null
  earlyBirdDeadline: string | null
  earlyBirdFee: number | null
  registrationFee: number | null
  websiteUrl: string | null
  logoUrl: string | null
  bannerUrl: string | null
  status: string
  isPublished: boolean
  isVirtual: boolean
  tracks: (string | { id: string; name: string })[] | null
  currency: string | null
  maxAttendees: number | null
  currentAttendees: number | null
  metadata: Record<string, unknown> | null
  settings: Record<string, unknown> | null
  contactEmail: string | null
  createdAt: string
  updatedAt: string | null
  createdBy: string | null
  submissionCount: number
  sessionCount: number
  registrationCount: number
  acceptedCount: number
}

type ConferenceStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "SUBMISSIONS_OPEN"
  | "UNDER_REVIEW"
  | "REGISTRATION_OPEN"
  | "IN_PROGRESS"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED"
  | "ARCHIVED"

const statusConfig: Record<ConferenceStatus, { label: string; color: string; icon: React.ReactNode }> = {
  DRAFT: { label: "Draft", color: "bg-gray-100 text-gray-700", icon: <Edit className="h-3 w-3" /> },
  PUBLISHED: { label: "Published", color: "bg-emerald-100 text-emerald-700", icon: <CheckCircle2 className="h-3 w-3" /> },
  SUBMISSIONS_OPEN: {
    label: "Submissions Open",
    color: "bg-blue-100 text-blue-700",
    icon: <FileText className="h-3 w-3" />,
  },
  UNDER_REVIEW: { label: "Under Review", color: "bg-yellow-100 text-yellow-700", icon: <Clock className="h-3 w-3" /> },
  REGISTRATION_OPEN: {
    label: "Registration Open",
    color: "bg-green-100 text-green-700",
    icon: <Users className="h-3 w-3" />,
  },
  IN_PROGRESS: { label: "In Progress", color: "bg-orange-100 text-orange-700", icon: <Calendar className="h-3 w-3" /> },
  ONGOING: { label: "Ongoing", color: "bg-orange-100 text-orange-700", icon: <Calendar className="h-3 w-3" /> },
  COMPLETED: { label: "Completed", color: "bg-slate-100 text-slate-700", icon: <CheckCircle2 className="h-3 w-3" /> },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-700", icon: <Archive className="h-3 w-3" /> },
  ARCHIVED: { label: "Archived", color: "bg-red-100 text-red-700", icon: <Archive className="h-3 w-3" /> },
}

function getStatusInfo(status: string) {
  return statusConfig[status as ConferenceStatus] || { label: status, color: "bg-gray-100 text-gray-700", icon: <Edit className="h-3 w-3" /> }
}

// ------- Helpers -------

const fetcher = (url: string) => fetch(url).then((r) => r.json())

const emptyFormState = {
  name: "",
  conferenceCode: "",
  shortDescription: "",
  description: "",
  startDate: "",
  endDate: "",
  venue: "",
  address: "",
  city: "",
  country: "",
  tracks: "",
  registrationFee: "",
  studentFee: "",
  earlyBirdFee: "",
  currency: "INR",
  submissionDeadline: "",
  reviewDeadline: "",
  registrationDeadline: "",
  earlyBirdDeadline: "",
  websiteUrl: "",
  contactEmail: "",
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "TBD"
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatDateRange(start: string | null, end: string | null) {
  if (!start || !end) return "Dates not set"
  const startDate = new Date(start)
  const endDate = new Date(end)
  const startMonth = startDate.toLocaleDateString("en-US", { month: "short" })
  const endMonth = endDate.toLocaleDateString("en-US", { month: "short" })

  if (startMonth === endMonth) {
    return `${startMonth} ${startDate.getDate()}-${endDate.getDate()}, ${startDate.getFullYear()}`
  }
  return `${formatDate(start)} - ${formatDate(end)}`
}

function toDateInputValue(dateStr: string | null): string {
  if (!dateStr) return ""
  try {
    return new Date(dateStr).toISOString().split("T")[0]
  } catch (_e) {
    return ""
  }
}



/** Normalize tracks from DB -- could be string[] or {id, name}[] */
function getTrackNames(tracks: (string | { id: string; name: string })[] | null): string[] {
  if (!Array.isArray(tracks)) return []
  return tracks.map((t) => (typeof t === "string" ? t : t?.name ?? "")).filter(Boolean)
}

// ------- Main Component -------

export function ConferencesManagement() {
  const { data, error, isLoading, mutate } = useSWR<{ conferences: Conference[] }>(
    "/api/admin/conferences",
    fetcher,
    { revalidateOnFocus: false },
  )

  const conferences = data?.conferences || []

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [yearFilter, setYearFilter] = useState<string>("all")

  // Create dialog
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [formData, setFormData] = useState(emptyFormState)
  const [isSaving, setIsSaving] = useState(false)

  // Edit dialog
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editFormData, setEditFormData] = useState(emptyFormState)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Pricing categories state
  const [pricingCategories, setPricingCategories] = useState<PricingCategory[]>([])
  const [editPricingCategories, setEditPricingCategories] = useState<PricingCategory[]>([])

const defaultCategory: PricingCategory = {
  name: "",
  earlyBirdPriceVirtual: "",
  standardPriceVirtual: "",
  onSpotPriceVirtual: "",
  earlyBirdPriceInPerson: "",
  standardPriceInPerson: "",
  onSpotPriceInPerson: "",
  isActive: true,
  }

  // View dialog
  const [selectedConference, setSelectedConference] = useState<Conference | null>(null)
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false)

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Conference | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Stats
  const stats = {
    total: conferences.length,
    active: conferences.filter((c) =>
      ["SUBMISSIONS_OPEN", "UNDER_REVIEW", "REGISTRATION_OPEN", "IN_PROGRESS"].includes(c.status),
    ).length,
    upcoming: conferences.filter((c) => c.status === "DRAFT" || c.status === "SUBMISSIONS_OPEN").length,
    completed: conferences.filter((c) => c.status === "COMPLETED").length,
  }

  // Filter conferences
  const filteredConferences = conferences.filter((conf) => {
    const matchesSearch =
      conf.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (conf.shortDescription || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (conf.conferenceCode || "").toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || conf.status === statusFilter
    const matchesYear = yearFilter === "all" || (conf.startDate && conf.startDate.startsWith(yearFilter))
    return matchesSearch && matchesStatus && matchesYear
  })

  // ------- CRUD Handlers -------

  const validateDates = (values: typeof formData): string | null => {
    const today = new Date().toISOString().split("T")[0]

    if (values.startDate && values.startDate < today) {
      return "Start Date must be today or a future date"
    }
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      return "End Date must be on or after Start Date"
    }
    if (values.submissionDeadline && values.startDate && values.submissionDeadline > values.startDate) {
      return "Submission Deadline must be on or before conference Start Date"
    }
    if (values.reviewDeadline && values.submissionDeadline && values.reviewDeadline < values.submissionDeadline) {
      return "Review Deadline must be on or after Submission Deadline"
    }
    if (values.reviewDeadline && values.startDate && values.reviewDeadline > values.startDate) {
      return "Review Deadline must be on or before conference Start Date"
    }
    if (values.registrationDeadline && values.startDate && values.registrationDeadline > values.startDate) {
      return "Registration Deadline must be on or before conference Start Date"
    }
    if (values.earlyBirdDeadline && values.registrationDeadline && values.earlyBirdDeadline > values.registrationDeadline) {
      return "Early Bird Deadline must be on or before Registration Deadline"
    }
    return null
  }

  const handleCreateConference = async () => {
    if (!formData.name) {
      toast.error("Conference name is required")
      return
    }
    const dateError = validateDates(formData)
    if (dateError) {
      toast.error(dateError)
      return
    }
    setIsSaving(true)
    try {
      const res = await fetch("/api/admin/conferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const result = await res.json()
      if (!res.ok) {
        toast.error(result.error || "Failed to create conference")
        return
      }
      
      // Save pricing categories if any were added
      if (pricingCategories.length > 0 && result.conference?.id) {
        try {
          const catRes = await fetch(`/api/admin/conferences/${result.conference.id}/categories`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ categories: pricingCategories }),
          })
          if (!catRes.ok) {
            console.error("[v0] Failed to save categories for new conference")
          }
        } catch (catError) {
          console.error("[v0] Error saving categories:", catError)
        }
      }
      
      toast.success("Conference created successfully")
      setIsCreateDialogOpen(false)
      setFormData(emptyFormState)
      setPricingCategories([])
      mutate()
    } catch (_e) {
      toast.error("Failed to create conference")
    } finally {
      setIsSaving(false)
    }
  }

  const openEditDialog = async (conf: Conference) => {
    setEditingId(conf.id)
    setEditFormData({
      name: conf.name || "",
      conferenceCode: conf.conferenceCode || "",
      shortDescription: conf.shortDescription || "",
      description: conf.description || "",
      startDate: toDateInputValue(conf.startDate),
      endDate: toDateInputValue(conf.endDate),
      venue: conf.venue || "",
      address: conf.address || "",
      city: conf.city || "",
      country: conf.country || "",
      tracks: getTrackNames(conf.tracks).join(", "),
      registrationFee: conf.registrationFee != null ? String(conf.registrationFee) : "",
      studentFee: conf.metadata && typeof conf.metadata === "object" && "studentFee" in conf.metadata
        ? String(conf.metadata.studentFee)
        : "",
      earlyBirdFee: conf.earlyBirdFee != null ? String(conf.earlyBirdFee) : "",
      currency: conf.currency || "INR",
      submissionDeadline: toDateInputValue(conf.submissionDeadline),
      reviewDeadline: toDateInputValue(conf.reviewDeadline),
      registrationDeadline: toDateInputValue(conf.registrationDeadline),
      earlyBirdDeadline: toDateInputValue(conf.earlyBirdDeadline),
      websiteUrl: conf.websiteUrl || "",
      contactEmail: conf.contactEmail || "",
    })
    
    // Fetch existing pricing categories for this conference
    try {
      const res = await fetch(`/api/admin/conferences/${conf.id}/categories`)
      if (res.ok) {
        const data = await res.json()
        const cats = (data.categories || []).map((cat: Record<string, unknown>) => ({
          id: cat.id as string,
          name: cat.name as string || "",
          earlyBirdPriceVirtual: cat.earlyBirdPriceVirtual != null ? String(cat.earlyBirdPriceVirtual) : "",
          standardPriceVirtual: cat.standardPriceVirtual != null ? String(cat.standardPriceVirtual) : "",
          onSpotPriceVirtual: cat.onSpotPriceVirtual != null ? String(cat.onSpotPriceVirtual) : "",
          earlyBirdPriceInPerson: cat.earlyBirdPriceInPerson != null ? String(cat.earlyBirdPriceInPerson) : "",
          standardPriceInPerson: cat.standardPriceInPerson != null ? String(cat.standardPriceInPerson) : "",
          onSpotPriceInPerson: cat.onSpotPriceInPerson != null ? String(cat.onSpotPriceInPerson) : "",
          isActive: cat.isActive !== false,
        }))
        setEditPricingCategories(cats)
      } else {
        setEditPricingCategories([])
      }
    } catch {
      setEditPricingCategories([])
    }
    
    setIsEditDialogOpen(true)
  }

  const handleUpdateConference = async () => {
    if (!editingId || isSaving) return
    const dateError = validateDates(editFormData)
    if (dateError) {
      toast.error(dateError)
      return
    }
    setIsSaving(true)
    try {
      // Update conference details
      const res = await fetch(`/api/admin/conferences/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      })
      const result = await res.json()
      if (!res.ok) {
        toast.error(result.error || "Failed to update conference")
        return
      }
      
      // Save pricing categories
      const catRes = await fetch(`/api/admin/conferences/${editingId}/categories`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: editPricingCategories }),
      })
      if (!catRes.ok) {
        const catResult = await catRes.json()
        toast.error(catResult.error || "Failed to save pricing categories")
        return
      }
      
      toast.success("Conference updated successfully")
      setIsEditDialogOpen(false)
      setEditingId(null)
      setEditPricingCategories([])
      mutate()
    } catch (_e) {
      toast.error("Failed to update conference")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteConference = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/admin/conferences/${deleteTarget.id}`, {
        method: "DELETE",
      })
      const result = await res.json()
      if (!res.ok) {
        toast.error(result.error || "Failed to delete conference")
        return
      }
      toast.success("Conference deleted successfully")
      setDeleteTarget(null)
      mutate()
    } catch (_e) {
      toast.error("Failed to delete conference")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleStatusChange = async (confId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/conferences/${confId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) {
        const result = await res.json()
        toast.error(result.error || "Failed to update status")
        return
      }
      toast.success(`Status changed to ${getStatusInfo(newStatus).label}`)
      mutate()
    } catch (_e) {
      toast.error("Failed to update status")
    }
  }

  // ------- Render helpers -------

  const renderFormFields = (
    values: typeof emptyFormState,
    onChange: (updates: Partial<typeof emptyFormState>) => void,
  ) => (
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-name">Conference Name *</Label>
          <Input
            id="form-name"
            placeholder="e.g., ICML 2025"
            value={values.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-code">Conference Code</Label>
          <Input
            id="form-code"
            placeholder="e.g., ICAI-2024"
            value={values.conferenceCode}
            onChange={(e) => onChange({ conferenceCode: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="form-short-desc">Short Description</Label>
        <Input
          id="form-short-desc"
          placeholder="Brief tagline for the conference"
          value={values.shortDescription}
          onChange={(e) => onChange({ shortDescription: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="form-description">Full Description</Label>
        <Textarea
          id="form-description"
          placeholder="Detailed description..."
          value={values.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-start">Start Date</Label>
          <Input
            id="form-start"
            type="date"
            min={new Date().toISOString().split("T")[0]}
            value={values.startDate}
            onChange={(e) => {
              const newStart = e.target.value
              const updates: Partial<typeof values> = { startDate: newStart }
              if (newStart) {
                if (values.endDate && values.endDate < newStart) updates.endDate = ""
                if (values.submissionDeadline && values.submissionDeadline > newStart) updates.submissionDeadline = ""
                if (values.reviewDeadline && values.reviewDeadline > newStart) updates.reviewDeadline = ""
                if (values.registrationDeadline && values.registrationDeadline > newStart) updates.registrationDeadline = ""
              }
              onChange(updates)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-end">End Date</Label>
          <Input
            id="form-end"
            type="date"
            min={values.startDate || new Date().toISOString().split("T")[0]}
            value={values.endDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-venue">Venue</Label>
          <Input
            id="form-venue"
            placeholder="Venue name"
            value={values.venue}
            onChange={(e) => onChange({ venue: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-address">Address</Label>
          <Input
            id="form-address"
            placeholder="Full address"
            value={values.address}
            onChange={(e) => onChange({ address: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-city">City</Label>
          <Input
            id="form-city"
            placeholder="City"
            value={values.city}
            onChange={(e) => onChange({ city: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-country">Country</Label>
          <Select value={values.country || undefined} onValueChange={(v) => onChange({ country: v })}>
            <SelectTrigger id="form-country">
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.name}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="form-tracks">Tracks (comma-separated)</Label>
        <Input
          id="form-tracks"
          placeholder="Deep Learning, NLP, Computer Vision..."
          value={values.tracks}
          onChange={(e) => onChange({ tracks: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-website">Website URL</Label>
          <Input
            id="form-website"
            placeholder="https://..."
            value={values.websiteUrl}
            onChange={(e) => onChange({ websiteUrl: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-email">Contact Email</Label>
          <Input
            id="form-email"
            type="email"
            placeholder="contact@conference.com"
            value={values.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-sub-deadline">Submission Deadline</Label>
          <Input
            id="form-sub-deadline"
            type="date"
            max={values.startDate || undefined}
            value={values.submissionDeadline}
            onChange={(e) => {
              const newSub = e.target.value
              const updates: Partial<typeof values> = { submissionDeadline: newSub }
              if (newSub && values.reviewDeadline && values.reviewDeadline < newSub) {
                updates.reviewDeadline = ""
              }
              onChange(updates)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-review-deadline">Review Deadline</Label>
          <Input
            id="form-review-deadline"
            type="date"
            min={values.submissionDeadline || undefined}
            max={values.startDate || undefined}
            value={values.reviewDeadline}
            onChange={(e) => onChange({ reviewDeadline: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="form-reg-deadline">Registration Deadline</Label>
          <Input
            id="form-reg-deadline"
            type="date"
            max={values.startDate || undefined}
            value={values.registrationDeadline}
            onChange={(e) => {
              const newReg = e.target.value
              const updates: Partial<typeof values> = { registrationDeadline: newReg }
              if (newReg && values.earlyBirdDeadline && values.earlyBirdDeadline > newReg) {
                updates.earlyBirdDeadline = ""
              }
              onChange(updates)
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="form-early-deadline">Early Bird Deadline</Label>
          <Input
            id="form-early-deadline"
            type="date"
            max={values.registrationDeadline || undefined}
            value={values.earlyBirdDeadline}
            onChange={(e) => onChange({ earlyBirdDeadline: e.target.value })}
          />
        </div>
      </div>
    </div>
  )

  // ------- Pricing Categories UI -------

  const renderPricingCategories = (
    categories: PricingCategory[],
    setCategories: React.Dispatch<React.SetStateAction<PricingCategory[]>>
  ) => (
    <div className="space-y-4 border-t pt-4 mt-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-muted-foreground" />
          <h4 className="font-semibold">Pricing Categories</h4>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCategories([...categories, { ...defaultCategory }])}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Category
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-6 border rounded-lg bg-muted/30">
          <DollarSign className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No pricing categories added</p>
          <p className="text-xs text-muted-foreground">Add categories like "Student" or "Delegate" with their pricing tiers</p>
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((category, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-4 bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-4">
                  <Label htmlFor={`category-name-${index}`}>Category Name</Label>
                  <Input
                    id={`category-name-${index}`}
                    placeholder="e.g., Student, Delegate, Industry"
                    value={category.name}
                    onChange={(e) => {
                      const updated = [...categories]
                      updated[index].name = e.target.value
                      setCategories(updated)
                    }}
                    className="mt-1"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    const updated = categories.filter((_, i) => i !== index)
                    setCategories(updated)
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid gap-4">
                {/* Virtual Pricing Row */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground font-medium">Virtual Pricing</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor={`eb-virtual-${index}`} className="text-xs">Early Bird</Label>
                      <Input
                        id={`eb-virtual-${index}`}
                        type="number"
                        placeholder="3000"
                        value={category.earlyBirdPriceVirtual}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].earlyBirdPriceVirtual = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`std-virtual-${index}`} className="text-xs">Standard</Label>
                      <Input
                        id={`std-virtual-${index}`}
                        type="number"
                        placeholder="4000"
                        value={category.standardPriceVirtual}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].standardPriceVirtual = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`onspot-virtual-${index}`} className="text-xs">On-Spot</Label>
                      <Input
                        id={`onspot-virtual-${index}`}
                        type="number"
                        placeholder="5000"
                        value={category.onSpotPriceVirtual}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].onSpotPriceVirtual = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* In-Person Pricing Row */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground font-medium">In-Person Pricing</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor={`eb-inperson-${index}`} className="text-xs">Early Bird</Label>
                      <Input
                        id={`eb-inperson-${index}`}
                        type="number"
                        placeholder="5000"
                        value={category.earlyBirdPriceInPerson}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].earlyBirdPriceInPerson = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`std-inperson-${index}`} className="text-xs">Standard</Label>
                      <Input
                        id={`std-inperson-${index}`}
                        type="number"
                        placeholder="6000"
                        value={category.standardPriceInPerson}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].standardPriceInPerson = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`onspot-inperson-${index}`} className="text-xs">On-Spot</Label>
                      <Input
                        id={`onspot-inperson-${index}`}
                        type="number"
                        placeholder="7000"
                        value={category.onSpotPriceInPerson}
                        onChange={(e) => {
                          const updated = [...categories]
                          updated[index].onSpotPriceInPerson = e.target.value
                          setCategories(updated)
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  // ------- Loading / Error states -------

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-semibold mb-2">Failed to load conferences</h2>
        <p className="text-muted-foreground mb-4">There was an error fetching your conferences.</p>
        <Button variant="outline" onClick={() => mutate()}>
          Try Again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Conference Management</h1>
          <p className="text-muted-foreground mt-2">
            Create and manage conferences, set deadlines, and configure settings
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
          setIsCreateDialogOpen(open)
          if (!open) setPricingCategories([])
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Conference
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Conference</DialogTitle>
              <DialogDescription>
                Set up a new conference with basic details. You can configure additional settings later.
              </DialogDescription>
            </DialogHeader>
            {renderFormFields(formData, (updates) => setFormData((prev) => ({ ...prev, ...updates })))}
            {renderPricingCategories(pricingCategories, setPricingCategories)}
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                  setIsCreateDialogOpen(false)
                  setPricingCategories([])
                }}>
                Cancel
              </Button>
              <Button onClick={handleCreateConference} disabled={!formData.name || isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Conference
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-blue-50">
                <CalendarDays className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Conferences</p>
                <p className="text-2xl font-bold">{isLoading ? "-" : stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-green-50">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold">{isLoading ? "-" : stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-yellow-50">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Upcoming</p>
                <p className="text-2xl font-bold">{isLoading ? "-" : stats.upcoming}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-slate-50">
                <Archive className="h-6 w-6 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold">{isLoading ? "-" : stats.completed}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conferences..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SUBMISSIONS_OPEN">Submissions Open</SelectItem>
            <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
            <SelectItem value="REGISTRATION_OPEN">Registration Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="ARCHIVED">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={yearFilter} onValueChange={setYearFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Years</SelectItem>
            <SelectItem value="2026">2026</SelectItem>
            <SelectItem value="2025">2025</SelectItem>
            <SelectItem value="2024">2024</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Conference Cards */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                  <div className="flex-1 space-y-4">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-72" />
                    <div className="flex gap-4">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                  <div className="lg:w-64">
                    <div className="grid grid-cols-2 gap-3">
                      <Skeleton className="h-16 rounded-lg" />
                      <Skeleton className="h-16 rounded-lg" />
                      <Skeleton className="h-16 rounded-lg" />
                      <Skeleton className="h-16 rounded-lg" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : filteredConferences.length === 0 ? (
          <Card className="p-12">
            <div className="text-center text-muted-foreground">
              <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No conferences found</p>
              <p className="text-sm">
                {conferences.length === 0
                  ? "Create your first conference to get started"
                  : "Try adjusting your search or filters"}
              </p>
            </div>
          </Card>
        ) : (
          filteredConferences.map((conf) => {
            const statusInfo = getStatusInfo(conf.status)
            const tracksArr = getTrackNames(conf.tracks)
            const currencySymbol = conf.currency === "USD" ? "$" : conf.currency === "EUR" ? "\u20AC" : conf.currency === "GBP" ? "\u00A3" : "\u20B9"

            return (
              <Card key={conf.id} className="overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                    {/* Main Info */}
                    <div className="flex-1 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold">{conf.name}</h3>
                            <Badge className={statusInfo.color}>
                              {statusInfo.icon}
                              <span className="ml-1">{statusInfo.label}</span>
                            </Badge>
                            {conf.conferenceCode && (
                              <Badge variant="outline" className="text-xs font-mono">
                                {conf.conferenceCode}
                              </Badge>
                            )}
                          </div>
                          {conf.shortDescription && (
                            <p className="text-muted-foreground">{conf.shortDescription}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {formatDateRange(conf.startDate, conf.endDate)}
                        </div>
                        {(conf.city || conf.venue) && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {[conf.venue, conf.city, conf.country].filter(Boolean).join(", ")}
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {(conf.registrationCount ?? 0).toLocaleString()} registered
                        </div>
                      </div>

                      {/* Deadlines */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Submission</p>
                          <p className={`font-medium flex items-center gap-1 ${conf.submissionDeadline && new Date(conf.submissionDeadline) < new Date() ? "text-green-600" : ""}`}>
                            {conf.submissionDeadline && new Date(conf.submissionDeadline) < new Date() && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {formatDate(conf.submissionDeadline)}
                          </p>
                        </div>
                        <div className="text-sm">
                          <p className="text-muted-foreground">Review</p>
                          <p className={`font-medium flex items-center gap-1 ${conf.reviewDeadline && new Date(conf.reviewDeadline) < new Date() ? "text-green-600" : ""}`}>
                            {conf.reviewDeadline && new Date(conf.reviewDeadline) < new Date() && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {formatDate(conf.reviewDeadline)}
                          </p>
                        </div>
                        <div className="text-sm">
                          <p className="text-muted-foreground">Registration</p>
                          <p className={`font-medium flex items-center gap-1 ${conf.registrationDeadline && new Date(conf.registrationDeadline) < new Date() ? "text-green-600" : ""}`}>
                            {conf.registrationDeadline && new Date(conf.registrationDeadline) < new Date() && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {formatDate(conf.registrationDeadline)}
                          </p>
                        </div>
                        <div className="text-sm">
                          <p className="text-muted-foreground">Early Bird</p>
                          <p className={`font-medium flex items-center gap-1 ${conf.earlyBirdDeadline && new Date(conf.earlyBirdDeadline) < new Date() ? "text-green-600" : ""}`}>
                            {conf.earlyBirdDeadline && new Date(conf.earlyBirdDeadline) < new Date() && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {formatDate(conf.earlyBirdDeadline)}
                          </p>
                        </div>
                      </div>

                      {/* Tracks */}
                      {tracksArr.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {tracksArr.slice(0, 4).map((track) => (
                            <Badge key={track} variant="outline" className="text-xs">
                              <Tag className="h-3 w-3 mr-1" />
                              {track}
                            </Badge>
                          ))}
                          {tracksArr.length > 4 && (
                            <Badge variant="outline" className="text-xs">
                              +{tracksArr.length - 4} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Stats & Actions */}
                    <div className="lg:w-64 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-2xl font-bold">{conf.submissionCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Submissions</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-2xl font-bold">{conf.acceptedCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Accepted</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-2xl font-bold">{conf.sessionCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Sessions</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-2xl font-bold">
                            {conf.registrationFee != null ? `${currencySymbol}${conf.registrationFee}` : "-"}
                          </p>
                          <p className="text-xs text-muted-foreground">Reg. Fee</p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1 bg-transparent"
                          onClick={() => {
                            setSelectedConference(conf)
                            setIsDetailsDialogOpen(true)
                          }}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditDialog(conf)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Conference
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toast.info("Opening session manager...")}>
                              <Layers className="h-4 w-4 mr-2" />
                              Manage Sessions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toast.info("Opening analytics...")}>
                              <BarChart3 className="h-4 w-4 mr-2" />
                              View Analytics
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {conf.status !== "DRAFT" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    const code = conf.conferenceCode || conf.slug
                                    const link = `${window.location.origin}/signup?redirect=${encodeURIComponent(`/submit/${code}?type=abstract`)}`
                                    navigator.clipboard.writeText(link)
                                    toast.success("Abstract submission link copied!")
                                  }}
                                >
                                  <Copy className="h-4 w-4 mr-2" />
                                  Copy Abstract Link
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    const code = conf.conferenceCode || conf.slug
                                    const link = `${window.location.origin}/signup?redirect=${encodeURIComponent(`/submit/${code}?type=registration`)}`
                                    navigator.clipboard.writeText(link)
                                    toast.success("Registration link copied!")
                                  }}
                                >
                                  <ClipboardList className="h-4 w-4 mr-2" />
                                  Copy Registration Link
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                              </>
                            )}
                            {conf.status !== "ARCHIVED" && conf.status !== "COMPLETED" && (
                              <DropdownMenuItem onClick={() => handleStatusChange(conf.id, "ARCHIVED")}>
                                <Archive className="h-4 w-4 mr-2" />
                                Archive
                              </DropdownMenuItem>
                            )}
                            {conf.status === "DRAFT" && (
                              <DropdownMenuItem onClick={() => handleStatusChange(conf.id, "SUBMISSIONS_OPEN")}>
                                <FileText className="h-4 w-4 mr-2" />
                                Open Submissions
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => setDeleteTarget(conf)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* View Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedConference && (() => {
            const sc = selectedConference
            const scStatus = getStatusInfo(sc.status)
            const scTracks = getTrackNames(sc.tracks)
            const scCurrency = sc.currency === "USD" ? "$" : sc.currency === "EUR" ? "\u20AC" : sc.currency === "GBP" ? "\u00A3" : "\u20B9"
            const studentFee = sc.metadata && typeof sc.metadata === "object" && "studentFee" in sc.metadata
              ? Number(sc.metadata.studentFee)
              : null

            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <DialogTitle className="text-2xl">{sc.name}</DialogTitle>
                    <Badge className={scStatus.color}>
                      {scStatus.label}
                    </Badge>
                  </div>
                  <DialogDescription>{sc.shortDescription || sc.description || "No description"}</DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                  {sc.description && (
                    <div>
                      <h4 className="font-semibold mb-2">About</h4>
                      <p className="text-muted-foreground">{sc.description}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4" /> Dates
                      </p>
                      <p className="font-medium">{formatDateRange(sc.startDate, sc.endDate)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <MapPin className="h-4 w-4" /> Venue
                      </p>
                      <p className="font-medium">{[sc.venue, sc.city, sc.country].filter(Boolean).join(", ") || "Not set"}</p>
                      {sc.address && <p className="text-sm text-muted-foreground">{sc.address}</p>}
                    </div>
                  </div>

                  {/* Stats */}
                  <div>
                    <h4 className="font-semibold mb-3">Statistics</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <Card>
                        <CardContent className="p-4 text-center">
                          <Users className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                          <p className="text-2xl font-bold">{(sc.registrationCount ?? 0).toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">Registered</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <FileText className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                          <p className="text-2xl font-bold">{sc.submissionCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Submissions</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <CheckCircle2 className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                          <p className="text-2xl font-bold">{sc.acceptedCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Accepted</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4 text-center">
                          <Layers className="h-5 w-5 mx-auto mb-1 text-muted-foreground" />
                          <p className="text-2xl font-bold">{sc.sessionCount ?? 0}</p>
                          <p className="text-xs text-muted-foreground">Sessions</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  {/* Fees */}
                  <div>
                    <h4 className="font-semibold mb-3">Registration Fees</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="border rounded-lg p-4">
                        <p className="text-sm text-muted-foreground">Regular</p>
                        <p className="text-xl font-bold">
                          {sc.registrationFee != null ? `${scCurrency}${sc.registrationFee}` : "Not set"}
                        </p>
                      </div>
                      <div className="border rounded-lg p-4">
                        <p className="text-sm text-muted-foreground">Student</p>
                        <p className="text-xl font-bold">
                          {studentFee != null ? `${scCurrency}${studentFee}` : "Not set"}
                        </p>
                      </div>
                      <div className="border rounded-lg p-4 bg-green-50 border-green-200">
                        <p className="text-sm text-green-700">Early Bird</p>
                        <p className="text-xl font-bold text-green-700">
                          {sc.earlyBirdFee != null ? `${scCurrency}${sc.earlyBirdFee}` : "Not set"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tracks */}
                  {scTracks.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-3">Tracks</h4>
                      <div className="flex flex-wrap gap-2">
                        {scTracks.map((track) => (
                          <Badge key={track} variant="secondary">
                            {track}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Deadlines */}
                  <div>
                    <h4 className="font-semibold mb-3">Important Deadlines</h4>
                    <div className="space-y-2">
                      {[
                        { label: "Submission", date: sc.submissionDeadline },
                        { label: "Review", date: sc.reviewDeadline },
                        { label: "Registration", date: sc.registrationDeadline },
                        { label: "Early Bird", date: sc.earlyBirdDeadline },
                      ].map((dl) => {
                        const passed = dl.date && new Date(dl.date) < new Date()
                        return (
                          <div
                            key={dl.label}
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              passed ? "bg-green-50" : "bg-muted/50"
                            }`}
                          >
                            <span>{dl.label}</span>
                            <span className={`font-medium flex items-center gap-2 ${passed ? "text-green-600" : ""}`}>
                              {passed && <CheckCircle2 className="h-4 w-4" />}
                              {formatDate(dl.date)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      setIsDetailsDialogOpen(false)
                      openEditDialog(sc)
                    }}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Conference
                  </Button>
                </DialogFooter>
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open)
        if (!open) {
          setEditingId(null)
          setEditPricingCategories([])
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Conference</DialogTitle>
            <DialogDescription>
              Update conference details. Changes are saved immediately.
            </DialogDescription>
          </DialogHeader>
          {renderFormFields(editFormData, (updates) => setEditFormData((prev) => ({ ...prev, ...updates })))}
          {renderPricingCategories(editPricingCategories, setEditPricingCategories)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateConference} disabled={!editFormData.name || isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Conference</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
              Conferences with existing submissions, registrations, or payments cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConference}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
