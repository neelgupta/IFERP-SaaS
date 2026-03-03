"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import useSWR from "swr"
import { ArrowLeft, Star, Download, Send, AlertTriangle, Paperclip, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { detectContactInfo, type ContactMatch } from "@/lib/messaging/contact-detection"
import { RichTextEditor } from "@/components/messaging/rich-text-editor"

interface Message {
  id: string
  senderId: string
  senderName: string
  senderType: "STAFF" | "CUSTOMER"
  content: string
  timestamp: string
  attachments?: { name: string; size: string; url: string }[]
}

interface Thread {
  id: string
  paperId: string
  authorName: string
  authorEmail: string
  paperTitle: string
  subject: string
  isStarred: boolean
  messages: Message[]
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function maskEmail(email: string | undefined): string {
  if (!email) return ""
  const [local, domain] = email.split("@")
  if (!domain) return email
  const maskedLocal =
    local.length > 2 ? local[0] + "***" + local.slice(-1) : local.length > 0 ? local[0] + "***" : "***"
  const domainParts = domain.split(".")
  const domainName = domainParts[0]
  const tld = domainParts.slice(1).join(".")
  const maskedDomain = domainName.length > 3 ? domainName.slice(0, 3) + "***" : domainName + "***"
  return `${maskedLocal}@${maskedDomain}.${tld}`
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

export default function ThreadPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const threadId = params.id as string

  const { data, error, isLoading, mutate } = useSWR<{ thread: Thread }>(
    `/api/admin/messaging/threads/${threadId}`,
    fetcher,
  )

  const thread = data?.thread
  const [replyMessage, setReplyMessage] = useState("")
  const [attachments, setAttachments] = useState<File[]>([])
  const [contactViolations, setContactViolations] = useState<ContactMatch[]>([])
  const [isSending, setIsSending] = useState(false)
  const [editorKey, setEditorKey] = useState(0)

  useEffect(() => {
    const plainText = replyMessage.replace(/<[^>]*>/g, "")
    const violations = detectContactInfo(plainText)
    setContactViolations(violations)
  }, [replyMessage])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments((prev) => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  // Helper function to convert File to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const result = reader.result as string
        // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
        const base64 = result.split(",")[1]
        resolve(base64)
      }
      reader.onerror = (error) => reject(error)
    })
  }

  const handleSendReply = async () => {
    if (!replyMessage.trim() || contactViolations.length > 0 || !thread || isSending) return

    setIsSending(true)

    const messageContent = replyMessage
    setReplyMessage("")
    setEditorKey((prev) => prev + 1)

    try {
      // Convert attachments to base64 for email sending
      const attachmentData = await Promise.all(
        attachments.map(async (file) => ({
          name: file.name,
          size: `${(file.size / 1024).toFixed(0)} KB`,
          type: file.type || "application/octet-stream",
          content: await fileToBase64(file),
        }))
      )

      const response = await fetch(`/api/admin/messaging/threads/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: messageContent,
          attachments: attachmentData,
        }),
      })

      if (!response.ok) throw new Error("Failed to send reply")

      const result = await response.json()

      setAttachments([])

      mutate(
        {
          thread: {
            ...thread,
            messages: [
              ...thread.messages,
              result.message || {
                id: `m${Date.now()}`,
                senderId: "staff1",
                senderName: "Conference Team",
                senderType: "STAFF" as const,
                content: messageContent,
                timestamp: new Date().toISOString(),
              },
            ],
          },
        },
        false,
      )

      toast({ title: "Reply sent", description: "Your message has been sent successfully." })
    } catch (error) {
      console.error("Failed to send reply:", error)
      setReplyMessage(messageContent)
      setEditorKey((prev) => prev + 1)
      toast({ title: "Error", description: "Failed to send reply. Please try again.", variant: "destructive" })
    } finally {
      setIsSending(false)
    }
  }

  const toggleStar = async () => {
    if (!thread) return

    mutate({ thread: { ...thread, isStarred: !thread.isStarred } }, false)

    try {
      await fetch(`/api/admin/messaging/threads/${threadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isStarred: !thread.isStarred }),
      })
    } catch (error) {
      mutate()
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-lg border p-4">
              <div className="flex items-start gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error || !thread) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back
        </Button>
        <div className="text-center text-destructive">{error ? "Failed to load thread" : "Thread not found"}</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" className="mt-1" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          {/* Customer Info */}
          {thread.authorName && (
            <div className="flex items-center gap-3 mb-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="text-xs bg-muted text-muted-foreground">
                  {thread.authorName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold leading-none">{thread.authorName}</p>
                {thread.authorEmail && (
                  <p className="text-xs text-muted-foreground mt-0.5">{maskEmail(thread.authorEmail)}</p>
                )}
              </div>
            </div>
          )}
          {/* Subject */}
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{thread.subject}</h1>
            <button onClick={toggleStar}>
              <Star className={cn("h-5 w-5", thread.isStarred && "fill-yellow-500 text-yellow-500")} />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline">{thread.paperId}</Badge>
            <span className="text-sm text-muted-foreground">{thread.paperTitle}</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="space-y-4">
        {thread.messages.map((message) => (
          <div
            key={message.id}
            className={cn("rounded-lg border p-4", message.senderType === "STAFF" ? "bg-muted/30" : "bg-card")}
          >
            <div className="flex items-start gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className={message.senderType === "STAFF" ? "bg-primary text-primary-foreground" : ""}>
                  {message.senderName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{message.senderName}</span>
                    {message.senderType === "CUSTOMER" && (
                      <Badge variant="outline" className="text-xs">
                        Customer
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{formatRelativeTime(message.timestamp)}</span>
                </div>
                <div
                  className="mt-2 text-sm prose prose-sm max-w-none prose-p:my-1 prose-a:text-primary prose-strong:font-semibold"
                  dangerouslySetInnerHTML={{ __html: message.content }}
                />
                {message.attachments && message.attachments.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-2">
                      {message.attachments.length} Attachment{message.attachments.length > 1 ? "s" : ""}
                    </p>
                    {message.attachments.map((attachment, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg mb-2">
                        <div className="flex items-center gap-2">
                          <div className="h-10 w-10 rounded bg-background flex items-center justify-center">
                            <Paperclip className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{attachment.name}</p>
                            <p className="text-xs text-muted-foreground">{attachment.size}</p>
                          </div>
                        </div>
                        {attachment.url && (
                          <a href={attachment.url} download={attachment.name} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="icon">
                              <Download className="h-4 w-4" />
                            </Button>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Reply Box */}
      <div className="rounded-lg border bg-card p-4 space-y-4">
        <div className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          <span className="font-medium">Reply</span>
        </div>

        <RichTextEditor
          key={editorKey}
          value={replyMessage}
          onChange={setReplyMessage}
          placeholder="Type your message..."
        />

        {contactViolations.length > 0 && (
          <Alert variant="destructive" className="bg-amber-50 border-amber-200 text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Contact information detected</AlertTitle>
            <AlertDescription>
              {contactViolations.map((v) => v.type).join(", ")} not allowed in messages. Please remove before sending.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex items-center gap-2">
          <input type="file" id="reply-file-upload" className="hidden" multiple onChange={handleFileChange} />
          <Button variant="outline" size="sm" onClick={() => document.getElementById("reply-file-upload")?.click()}>
            <Paperclip className="h-4 w-4 mr-2" />
            Attach Files
          </Button>
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((file, index) => (
                <Badge key={index} variant="secondary" className="gap-1">
                  {file.name}
                  <button onClick={() => removeAttachment(index)} className="ml-1 hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleSendReply}
            disabled={!replyMessage.trim() || contactViolations.length > 0 || isSending}
          >
            <Send className="h-4 w-4 mr-2" />
            {isSending ? "Sending..." : "Send Reply"}
          </Button>
        </div>
      </div>
    </div>
  )
}
