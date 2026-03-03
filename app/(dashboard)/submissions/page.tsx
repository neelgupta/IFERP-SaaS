"use client"

import { useState, useEffect, Suspense } from "react"
import { SubmissionsList } from "@/components/submissions/submissions-list"
import { useSearchParams } from "next/navigation"
import useSWR from "swr"
import { Loader2 } from "lucide-react"

const fetcher = async (url: string) => {
  try {
    const res = await fetch(url, { credentials: "include" })
    if (!res.ok) {
      // Return empty data instead of throwing
      return url.includes('drafts') ? { drafts: [] } : []
    }
    const data = await res.json()
    return data
  } catch {
    // Return empty data on network errors
    return url.includes('drafts') ? { drafts: [] } : []
  }
}

function SubmissionsContent() {
  const searchParams = useSearchParams()
  const [filter, setFilter] = useState("all")

  useEffect(() => {
    const status = searchParams.get("status")
    if (status) {
      setFilter(status.toLowerCase())
    }
  }, [searchParams])

  // Fetch both submissions and drafts - fetcher returns empty arrays on error
  const { data: submissions, isLoading: submissionsLoading } = useSWR("/api/submissions", fetcher)
  const { data: draftsData, isLoading: draftsLoading } = useSWR("/api/submissions/drafts", fetcher)

  const isLoading = submissionsLoading || draftsLoading

  // Transform submissions API data to list view format
  const formattedSubmissions = (Array.isArray(submissions) ? submissions : []).map((sub: any) => ({
    id: sub.id,
    paperId: sub.paperId || `#${sub.id.slice(0, 8)}`,
    title: sub.title,
    abstract: sub.abstract,
    status: sub.status,
    submissionType: sub.type || "FULL_PAPER",
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
    conference: sub.conference ? {
      id: sub.conferenceId,
      name: sub.conference.name,
      shortName: sub.conference.shortName,
    } : null,
    track: sub.track ? {
      id: sub.trackId,
      name: sub.track.name,
    } : null,
    _count: sub._count || { reviews: 0 },
    services: sub.services || [],
    authors: sub.authors || [],
    isRegistered: sub.isRegistered || false,
    registrationPassNumber: sub.registrationPassNumber,
    cameraReady: sub.cameraReadyStatus ? {
      status: sub.cameraReadyStatus,
      submittedAt: sub.cameraReadySubmittedAt,
      approvedAt: sub.cameraReadyApprovedAt,
    } : null,
    stage: sub.stage,
  }))

  // Transform drafts to submission format
  const drafts = draftsData?.drafts || []
  const formattedDrafts = drafts.map((draft: any) => {
    const formData = typeof draft.formData === 'string' ? JSON.parse(draft.formData) : draft.formData || {}
    // Get conference info from either the joined table (conferenceName) or from formData
    const conferenceName = draft.conferenceName || formData.conferenceName
    const conferenceShortName = draft.conferenceShortName || formData.conferenceAcronym
    const conferenceId = draft.conferenceId || formData.conferenceId
    
    return {
      id: draft.id,
      paperId: `Draft`,
      title: formData.title || draft.title || "Untitled Draft",
      abstract: formData.abstract || draft.abstract || "",
      status: "DRAFT",
      submissionType: formData.submissionType || "FULL_PAPER",
      createdAt: draft.createdAt,
      updatedAt: draft.updatedAt || draft.lastSavedAt,
      conference: conferenceName ? {
        id: conferenceId,
        name: conferenceName,
        shortName: conferenceShortName,
      } : null,
      track: formData.trackId ? { id: formData.trackId, name: formData.trackName || null } : null,
      _count: { reviews: 0 },
      services: formData.selectedServices || formData.services || [],
      // Transform authors to include 'name' property (drafts store firstName/lastName separately)
      authors: (formData.authors || []).map((a: any) => ({
        ...a,
        name: a.name || `${a.firstName || ''} ${a.lastName || ''}`.trim() || 'Unknown Author'
      })),
      isRegistered: false,
      registrationPassNumber: null,
      cameraReady: null,
      stage: null,
      // Draft-specific fields
      isDraft: true,
      currentStep: draft.currentStep || 1,
      draftId: draft.id,
    }
  })

  // Combine drafts and submissions (drafts first)
  const allItems = [...formattedDrafts, ...formattedSubmissions]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (allItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-lg font-medium">No submissions yet</p>
        <p className="text-sm text-muted-foreground mt-1">Start by creating a new submission</p>
      </div>
    )
  }

  return <SubmissionsList submissions={allItems} initialFilter={filter} />
}

export default function SubmissionsPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">My Submissions</h1>
        <p className="text-muted-foreground">Manage your paper submissions and track their progress</p>
      </div>
      <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
        <SubmissionsContent />
      </Suspense>
    </div>
  )
}
