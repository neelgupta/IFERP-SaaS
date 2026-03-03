"use client"

import Link from "next/link"
import useSWR from "swr"
import { Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

interface StarredMessage {
  id: string
  paperId: string
  authorName: string
  paperTitle: string
  subject: string
  preview: string
  timestamp: string
  isStarred: boolean
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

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

export default function StarredPage() {
  const { data, error, isLoading } = useSWR<{ messages: StarredMessage[]; total: number }>(
    `/api/admin/messaging/inbox?starred=true`,
    fetcher,
  )

  const messages = data?.messages || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Starred Messages</h1>
        <p className="text-muted-foreground">Important messages you've marked</p>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Starred</h2>
          <p className="text-sm text-muted-foreground">Messages marked as important</p>
        </div>

        <div className="divide-y">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {[1, 2].map((i) => (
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
            <div className="p-8 text-center text-destructive">Failed to load messages</div>
          ) : messages.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No starred messages</div>
          ) : (
            messages.map((message) => (
              <Link
                key={message.id}
                href={`/admin/messaging/threads/${message.id}`}
                className="flex items-start gap-4 p-4 hover:bg-muted/50 transition-colors"
              >
                <Star className="h-4 w-4 mt-1.5 fill-yellow-500 text-yellow-500" />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{message.authorName}</span>
                    <Badge variant="outline" className="text-xs">
                      {message.paperId}
                    </Badge>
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
