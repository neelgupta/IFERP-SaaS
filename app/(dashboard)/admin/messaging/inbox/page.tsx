"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { Star, Search, Maximize2, Minimize2, MessageSquare, User, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { FeatureAccessGuard } from "@/components/feature-access-guard"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  paperId: string
  authorName: string
  authorEmail?: string
  paperTitle: string
  subject: string
  preview: string
  timestamp: string
  isRead: boolean
  isStarred: boolean
  isNew: boolean
  hasCustomerReply?: boolean
  lastSenderType?: string
}

/**
 * Masks an email address for privacy display
 * e.g., "johnson.t@technoarete.org" -> "j***n.t@tech***.org"
 */
function maskEmail(email: string | undefined): string {
  if (!email) return ""
  const [local, domain] = email.split("@")
  if (!domain) return email

  // Mask local part: show first char, ***, last char before @
  const maskedLocal =
    local.length > 2 ? local[0] + "***" + local.slice(-1) : local.length > 0 ? local[0] + "***" : "***"

  // Mask domain: show first 3 chars of domain name, ***, then TLD
  const domainParts = domain.split(".")
  const domainName = domainParts[0]
  const tld = domainParts.slice(1).join(".")

  const maskedDomain = domainName.length > 3 ? domainName.slice(0, 3) + "***" : domainName + "***"

  return `${maskedLocal}@${maskedDomain}.${tld}`
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const data = await res.json()
  if (!res.ok || data.error) {
    throw new Error(data.error || "Failed to fetch")
  }
  return data
}

function formatRelativeTime(timestamp: string): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffHours / 24)

  if (diffHours < 1) return "Just now"
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
  if (diffDays === 1) return "1 day ago"
  return `${diffDays} days ago`
}

function stripHtml(html: string): string {
  if (!html) return ""
  return html
    .replace(/<br\s*\/?>/gi, " ") // Replace <br> with space
    .replace(/<[^>]*>/g, "") // Remove all other HTML tags
    .replace(/&nbsp;/g, " ") // Replace &nbsp; with space
    .replace(/&amp;/g, "&") // Decode &amp;
    .replace(/&lt;/g, "<") // Decode &lt;
    .replace(/&gt;/g, ">") // Decode &gt;
    .replace(/&quot;/g, '"') // Decode &quot;
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim()
}

export default function InboxPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isFullscreen, setIsFullscreen] = useState(false)

  const { data, error, isLoading, mutate } = useSWR<{ messages: Message[]; total: number }>(
    `/api/admin/messaging/inbox?search=${encodeURIComponent(searchQuery)}`,
    fetcher,
    { refreshInterval: 30000 }, // Refresh every 30 seconds
  )

  const messages = data?.messages || []

  const toggleStar = async (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    const message = messages.find((m) => m.id === id)
    if (!message) return

    // Optimistic update
    mutate(
      {
        ...data!,
        messages: messages.map((m) => (m.id === id ? { ...m, isStarred: !m.isStarred } : m)),
      },
      false,
    )

    try {
      await fetch(`/api/admin/messaging/threads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: !message.isStarred }),
      })
    } catch (error) {
      // Revert on error
      mutate()
    }
  }

  return (
    <FeatureAccessGuard
      feature="messaging"
      fallback={
        <div className="space-y-6 p-8">
          <h1 className="text-3xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">
            You don&apos;t have permission to access the messaging feature. Please contact your administrator to request
            access.
          </p>
        </div>
      }
    >
      <div className={cn("space-y-6", isFullscreen && "fixed inset-0 z-50 bg-background p-6")}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">All Tickets</h1>
            <p className="text-muted-foreground">Manage all conversations and customer communications</p>
          </div>
          <Button variant="outline" size="icon" onClick={() => setIsFullscreen(!isFullscreen)}>
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, paper ID, or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="rounded-lg border bg-card">
          <div className="p-4 border-b">
            <h2 className="font-semibold">Tickets</h2>
            <p className="text-sm text-muted-foreground">All conversations with customers</p>
          </div>

          <div className="divide-y">
            {isLoading ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start gap-4">
                    <Skeleton className="h-4 w-4 mt-1" />
                    <Skeleton className="h-4 w-4 mt-1" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-64" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <Skeleton className="h-3 w-20" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-8 text-center text-destructive">Failed to load tickets: {error.message}</div>
            ) : messages.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No tickets found</div>
            ) : (
              messages.map((message) => (
                <Link
                  key={message.id}
                  href={`/admin/messaging/threads/${message.id}`}
                  className={cn(
                    "flex items-start gap-4 p-4 hover:bg-muted/50 transition-colors",
                    !message.isRead && "bg-muted/30",
                  )}
                >
                  <button
                    onClick={(e) => toggleStar(message.id, e)}
                    className="mt-1 text-muted-foreground hover:text-yellow-500"
                  >
                    <Star className={cn("h-4 w-4", message.isStarred && "fill-yellow-500 text-yellow-500")} />
                  </button>

                  {message.lastSenderType === "CUSTOMER" ? (
                    <User className="h-4 w-4 mt-1.5 text-blue-500" />
                  ) : (
                    <Send className="h-4 w-4 mt-1.5 text-muted-foreground" />
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={cn("font-medium", !message.isRead && "font-semibold")}>
                        {message.lastSenderType === "CUSTOMER" ? (
                          <>
                            {message.authorName}
                            {message.authorEmail && (
                              <span className="text-muted-foreground font-normal text-xs ml-1">
                                ({maskEmail(message.authorEmail)})
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="text-muted-foreground font-normal">To:</span> {message.authorName}
                            {message.authorEmail && (
                              <span className="text-muted-foreground font-normal text-xs ml-1">
                                ({maskEmail(message.authorEmail)})
                              </span>
                            )}
                          </>
                        )}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {message.paperId}
                      </Badge>
                      {message.isNew && <Badge className="text-xs">New</Badge>}
                      {message.hasCustomerReply && message.lastSenderType === "CUSTOMER" && (
                        <Badge variant="secondary" className="text-xs">
                          <MessageSquare className="h-3 w-3 mr-1" />
                          Customer Reply
                        </Badge>
                      )}
                    </div>
                    <p className={cn("text-sm", !message.isRead && "font-medium")}>
                      <span className="text-muted-foreground font-normal">Subject:</span> {message.subject}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">{stripHtml(message.preview)}</p>
                  </div>

                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatRelativeTime(message.timestamp)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </FeatureAccessGuard>
  )
}
