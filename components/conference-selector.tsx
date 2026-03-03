"use client"

import { useState, useMemo } from "react"
import { Search, Calendar, X, Check, SlidersHorizontal, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { ExternalLink } from "lucide-react" // Import ExternalLink

interface Conference {
  id: string
  name: string
  acronym: string
  submissionDeadline: string
  startDate?: string
  status?: string
  websiteUrl?: string
  tracks?: Array<{ id: string; name: string }>
}

interface ConferenceSelectorProps {
  conferences: Conference[]
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  placeholder?: string
}

const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
]

export function ConferenceSelector({
  conferences,
  value,
  onValueChange,
  disabled = false,
}: ConferenceSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("active")
  const [monthFilter, setMonthFilter] = useState<string>("all")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [showFilters, setShowFilters] = useState(false)

  // Filter and sort conferences
  const filteredConferences = useMemo(() => {
    let result = [...conferences]

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (conf) =>
          conf.name.toLowerCase().includes(query) ||
          conf.acronym.toLowerCase().includes(query)
      )
    }

    // Status filter
    const activeStatuses = ["ONGOING", "UPCOMING", "SUBMISSIONS_OPEN", "REGISTRATION_OPEN", "UNDER_REVIEW", "IN_PROGRESS"]
    if (statusFilter === "active") {
      result = result.filter((conf) => activeStatuses.includes(conf.status || ""))
    } else if (statusFilter === "ongoing") {
      result = result.filter((conf) => conf.status === "ONGOING" || conf.status === "IN_PROGRESS")
    } else if (statusFilter === "upcoming") {
      result = result.filter((conf) => conf.status === "UPCOMING" || conf.status === "SUBMISSIONS_OPEN" || conf.status === "REGISTRATION_OPEN")
    } else if (statusFilter === "completed") {
      result = result.filter((conf) => conf.status === "COMPLETED")
    } else if (statusFilter === "all") {
      result = result.filter((conf) => conf.status)
    }

    // Month filter
    if (monthFilter !== "all") {
      result = result.filter((conf) => {
        if (!conf.startDate) return false
        const month = new Date(conf.startDate).getMonth() + 1
        return month.toString() === monthFilter
      })
    }

    // Sort: active statuses first, then by date
    result.sort((a, b) => {
      // First sort by status priority
      const statusPriority: Record<string, number> = { ONGOING: 0, IN_PROGRESS: 0, SUBMISSIONS_OPEN: 1, REGISTRATION_OPEN: 1, UNDER_REVIEW: 1, UPCOMING: 1, COMPLETED: 2, CANCELLED: 3, ARCHIVED: 3, DRAFT: 4 }
      const aPriority = statusPriority[a.status || "UPCOMING"] ?? 1
      const bPriority = statusPriority[b.status || "UPCOMING"] ?? 1
      
      if (aPriority !== bPriority) {
        return aPriority - bPriority
      }

      // Then sort by start date
      const aDate = a.startDate ? new Date(a.startDate).getTime() : 0
      const bDate = b.startDate ? new Date(b.startDate).getTime() : 0
      return sortOrder === "asc" ? aDate - bDate : bDate - aDate
    })

    return result
  }, [conferences, searchQuery, statusFilter, monthFilter, sortOrder])

  // Group conferences by status
  const groupedConferences = useMemo(() => {
    const ongoing = filteredConferences.filter((c) => c.status === "ONGOING" || c.status === "IN_PROGRESS")
    const upcoming = filteredConferences.filter((c) => c.status === "UPCOMING" || c.status === "SUBMISSIONS_OPEN" || c.status === "REGISTRATION_OPEN" || c.status === "UNDER_REVIEW")
    const completed = filteredConferences.filter((c) => c.status === "COMPLETED" || c.status === "CANCELLED" || c.status === "ARCHIVED")
    return { ongoing, upcoming, completed }
  }, [filteredConferences])

  const handleSelect = (conferenceId: string) => {
    if (!disabled) {
      onValueChange(conferenceId)
    }
  }

  const clearFilters = () => {
    setSearchQuery("")
    setStatusFilter("active")
    setMonthFilter("all")
    setSortOrder("asc")
  }

  const hasActiveFilters = statusFilter !== "active" || monthFilter !== "all" || sortOrder !== "asc" || searchQuery !== ""
  
  // Count active filters (excluding search)
  const activeFilterCount = [
    statusFilter !== "active",
    monthFilter !== "all",
    sortOrder !== "asc"
  ].filter(Boolean).length

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  return (
    <div className={cn("w-full space-y-3", disabled && "opacity-50 pointer-events-none")}>
      {/* Search Input + Filter Toggle */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conferences by name or acronym..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            disabled={disabled}
          />
        </div>
        <Button
          variant="outline"
          size="default"
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            "h-9 gap-2 bg-transparent",
            activeFilterCount > 0 && "border-primary"
          )}
          disabled={disabled}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="h-5 min-w-5 px-1.5 text-xs">
              {activeFilterCount}
            </Badge>
          )}
          {showFilters ? (
            <ChevronUp className="h-4 w-4 ml-1" />
          ) : (
            <ChevronDown className="h-4 w-4 ml-1" />
          )}
        </Button>
      </div>

      {/* Collapsible Filters Row */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/30 rounded-lg border">
          <Select value={statusFilter} onValueChange={setStatusFilter} disabled={disabled}>
            <SelectTrigger className="w-[200px] h-9">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active (Ongoing + Upcoming)</SelectItem>
              <SelectItem value="ongoing">Ongoing Only</SelectItem>
              <SelectItem value="upcoming">Upcoming Only</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="all">All Conferences</SelectItem>
            </SelectContent>
          </Select>

          <Select value={monthFilter} onValueChange={setMonthFilter} disabled={disabled}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {MONTHS.map((month) => (
                <SelectItem key={month.value} value={month.value}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as "asc" | "desc")} disabled={disabled}>
            <SelectTrigger className="w-[160px] h-9">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="asc">Date (Earliest first)</SelectItem>
              <SelectItem value="desc">Date (Latest first)</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-9 text-xs gap-1.5 text-muted-foreground bg-transparent"
              disabled={disabled}
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}

          <span className="ml-auto text-xs text-muted-foreground">
            {filteredConferences.length} conference{filteredConferences.length !== 1 ? "s" : ""} found
          </span>
        </div>
      )}

      {/* Conference List */}
      <div className="border rounded-lg overflow-hidden">
        <div className="max-h-[320px] overflow-y-auto">
          {filteredConferences.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No conferences found matching your criteria
            </div>
          ) : (
            <>
              {/* Ongoing Section */}
              {groupedConferences.ongoing.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground bg-muted/50 border-b sticky top-0 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    ONGOING ({groupedConferences.ongoing.length})
                  </div>
                  {groupedConferences.ongoing.map((conf) => (
                    <ConferenceItem
                      key={conf.id}
                      conference={conf}
                      isSelected={conf.id === value}
                      onSelect={handleSelect}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              )}

              {/* Upcoming Section */}
              {groupedConferences.upcoming.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground bg-muted/50 border-b sticky top-0 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    UPCOMING ({groupedConferences.upcoming.length})
                  </div>
                  {groupedConferences.upcoming.map((conf) => (
                    <ConferenceItem
                      key={conf.id}
                      conference={conf}
                      isSelected={conf.id === value}
                      onSelect={handleSelect}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              )}

              {/* Completed Section */}
              {groupedConferences.completed.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground bg-muted/50 border-b sticky top-0 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-gray-400" />
                    COMPLETED ({groupedConferences.completed.length})
                  </div>
                  {groupedConferences.completed.map((conf) => (
                    <ConferenceItem
                      key={conf.id}
                      conference={conf}
                      isSelected={conf.id === value}
                      onSelect={handleSelect}
                      formatDate={formatDate}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function ConferenceItem({
  conference,
  isSelected,
  onSelect,
  formatDate,
}: {
  conference: Conference
  isSelected: boolean
  onSelect: (id: string) => void
  formatDate: (date: string) => string
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(conference.id)}
      className={cn(
        "w-full px-3 py-3 flex items-center gap-3 text-left transition-colors border-b last:border-b-0",
        isSelected 
          ? "bg-primary/5 border-l-2 border-l-primary" 
          : "hover:bg-accent/50"
      )}
    >
      {/* Radio indicator */}
      <div
        className={cn(
          "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
          isSelected ? "border-primary bg-primary" : "border-muted-foreground/50"
        )}
      >
        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>

      {/* Status dot */}
      <div
        className={cn(
          "w-2.5 h-2.5 rounded-full shrink-0",
          conference.status === "ONGOING" && "bg-green-500",
          conference.status === "UPCOMING" && "bg-blue-500",
          conference.status === "COMPLETED" && "bg-gray-400"
        )}
      />

      {/* Conference info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">{conference.acronym}</span>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] px-1.5 py-0 h-4",
              conference.status === "ONGOING" && "border-green-500 text-green-700 bg-green-50",
              conference.status === "UPCOMING" && "border-blue-500 text-blue-700 bg-blue-50",
              conference.status === "COMPLETED" && "border-gray-400 text-gray-600 bg-gray-50"
            )}
          >
            {conference.status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate mt-0.5">{conference.name}</p>
        {conference.startDate && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
            <Calendar className="h-3 w-3" />
            {formatDate(conference.startDate)}
          </div>
        )}
      </div>

      {/* Website link */}
      {conference.websiteUrl && (
        <a
          href={conference.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="shrink-0 text-xs text-muted-foreground hover:text-primary flex items-center gap-1.5 px-2 py-1 rounded hover:bg-accent transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Visit Conference Website</span>
        </a>
      )}

      {/* Selected checkmark */}
      {isSelected && (
        <Check className="h-5 w-5 text-primary shrink-0" />
      )}
    </button>
  )
}
