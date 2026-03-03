"use client"

import { useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { Check, Search, AlertCircle, CheckCheck, Clock, XCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface SentMessage {
  id: string
  threadId: string // Added threadId
  paperId: string
  recipientName: string
  paperTitle: string
  subject: string
  preview: string
  timestamp: string
  deliveryStatus: string // Changed from isRead to deliveryStatus
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const data = await res.json()

  if (!res.ok || data.error) {
    const error = new Error(data.error || `HTTP ${res.status}`)
    ;(error as any).status = res.status
    ;(error as any).info = data
    throw error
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

function DeliveryStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "SENT":
      return (
        <Badge variant="secondary" className="text-xs gap-1">
          <Check className="h-3 w-3" />
          Sent
        </Badge>
      )
    case "DELIVERED":
      return (
        <Badge variant="default" className="text-xs gap-1 bg-green-500">
          <CheckCheck className="h-3 w-3" />
          Delivered
        </Badge>
      )
    case "FAILED":
      return (
        <Badge variant="destructive" className="text-xs gap-1">
          <XCircle className="h-3 w-3" />
          Failed
        </Badge>
      )
    case "QUEUED":
      return (
        <Badge variant="outline" className="text-xs gap-1">
          <Clock className="h-3 w-3" />
          Queued
        </Badge>
      )
    default:
      return (
        <Badge variant="secondary" className="text-xs">
          {status}
        </Badge>
      )
  }
}

export default function SentPage() {
  const [searchQuery, setSearchQuery] = useState("")

  const { data, error, isLoading } = useSWR<{ messages: SentMessage[]; total: number }>(
    `/api/admin/messaging/sent?search=${encodeURIComponent(searchQuery)}`,
    fetcher,
  )

  const messages = data?.messages || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sent Messages</h1>
        <p className="text-muted-foreground">View your sent communications</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search sent..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error.message || "Failed to load messages"}
            {(error as any).status && ` (Status: ${(error as any).status})`}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-lg border bg-card">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Sent</h2>
          <p className="text-sm text-muted-foreground">Messages you have sent to customers</p>
        </div>

        <div className="divide-y">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-4">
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
            <div className="p-8 text-center text-destructive">Failed to load messages: {error.message}</div>
          ) : messages.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No sent messages found</div>
          ) : (
            messages.map((message) => (
              <Link
                key={message.id}
                href={`/admin/messaging/threads/${message.threadId}`}
                className="flex items-start gap-4 p-4 hover:bg-muted/50 transition-colors"
              >
                <Check className="h-4 w-4 mt-1.5 text-muted-foreground" />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-muted-foreground text-sm">To:</span>
                    <span className="font-medium">{message.recipientName}</span>
                    <Badge variant="outline" className="text-xs">
                      {message.paperId}
                    </Badge>
                    <DeliveryStatusBadge status={message.deliveryStatus} />
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{message.paperTitle}</p>
                  <p className="text-sm font-medium">{message.subject}</p>
                  <p className="text-sm text-muted-foreground truncate">{message.preview}</p>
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
  )
}
