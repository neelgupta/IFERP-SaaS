"use client"

import type React from "react"

import { useState, useEffect, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Search, Paperclip, Send, AlertTriangle, Maximize2, Minimize2, X, AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { detectContactInfo, validateMessageContent, type DetectedViolation } from "@/lib/messaging/contact-detection"
import { RichTextEditor } from "@/components/messaging/rich-text-editor"
import { useToast } from "@/hooks/use-toast"
import { useRole } from "@/lib/contexts/role-context"

interface Contact {
  id: string
  name: string
  email: string
  phone?: string
  paperId: string | null
  paperTitle: string | null
  source: string
}

function maskEmail(email: string): string {
  if (!email || !email.includes("@")) return email
  const [localPart, domain] = email.split("@")
  const [domainName, ...tld] = domain.split(".")
  const maskedLocal =
    localPart.length > 2 ? localPart[0] + "***" + localPart[localPart.length - 1] : localPart[0] + "***"
  const maskedDomain =
    domainName.length > 2 ? domainName[0] + "***" + domainName[domainName.length - 1] : domainName[0] + "***"
  return `${maskedLocal}@${maskedDomain}.${tld.join(".")}`
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return phone
  return phone.slice(0, 2) + "****" + phone.slice(-2)
}

export default function ComposePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { activeRole } = useRole()
  const isSalesTeam = activeRole === "SALES_TEAM"

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [attachments, setAttachments] = useState<File[]>([])
  const [contactViolations, setContactViolations] = useState<DetectedViolation[]>([])
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [hasMessagingAccess, setHasMessagingAccess] = useState(true)
  const [accessCheckLoading, setAccessCheckLoading] = useState(true)

  const [contacts, setContacts] = useState<Contact[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchDebounce, setSearchDebounce] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const response = await fetch("/api/admin/messaging")
        if (response.status === 403) {
          console.log("[v0] Compose: Access denied to messaging")
          setHasMessagingAccess(false)
          router.push("/admin/messaging")
        } else if (response.ok) {
          setHasMessagingAccess(true)
        }
      } catch (error) {
        console.error("[v0] Error checking messaging access:", error)
      } finally {
        setAccessCheckLoading(false)
      }
    }

    checkAccess()
  }, [router])

  const searchContacts = useCallback(async (query: string) => {
    setIsSearching(true)
    try {
      const params = new URLSearchParams({ limit: "20" })
      if (query) {
        params.set("search", query)
      }

      const response = await fetch(`/api/admin/messaging/contacts?${params.toString()}`)
      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Contacts API response:", data)
        const mappedContacts: Contact[] = (data.contacts || []).map((c: any) => ({
          id: c.id,
          name:
            c.name ||
            [c.firstname, c.lastname].filter(Boolean).join(" ") ||
            [c.firstName, c.lastName].filter(Boolean).join(" ") ||
            c.email,
          email: c.emailid || c.email,
          phone: c.phone || c.mobile,
          paperId: c.paperid || c.paperId || null,
          paperTitle: c.papertitle || c.paperTitle || null,
          source: c.source || "External API",
        }))
        console.log("[v0] Mapped contacts:", mappedContacts)
        setContacts(mappedContacts)
      } else {
        console.error("[v0] Contacts API error:", response.status, await response.text())
        setContacts([])
      }
    } catch (error) {
      console.error("[v0] Error searching contacts:", error)
      setContacts([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  useEffect(() => {
    if (searchDebounce) {
      clearTimeout(searchDebounce)
    }

    if (searchQuery.length >= 2) {
      const timeout = setTimeout(() => {
        searchContacts(searchQuery)
      }, 300)
      setSearchDebounce(timeout)
    } else if (searchQuery.length === 0) {
      searchContacts("")
    }

    return () => {
      if (searchDebounce) {
        clearTimeout(searchDebounce)
      }
    }
  }, [searchQuery, searchContacts])

  useEffect(() => {
    const result = detectContactInfo(message)
    if (result.violations.length > 0) {
      setContactViolations(result.violations)
    } else {
      setContactViolations([])
    }
  }, [message])

  useEffect(() => {
    const contactName = searchParams.get("contact")
    if (contactName) {
      setSearchQuery(contactName)
      setShowSearchResults(true)
    }
  }, [searchParams])

  const handleSelectContact = (contact: Contact) => {
    setSelectedContact(contact)
    setSearchQuery("")
    setShowSearchResults(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments((prev) => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSend = async () => {
    if (!selectedContact || !subject.trim() || !message.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields (recipient, subject, and message).",
        variant: "destructive",
      })
      return
    }

    const validation = validateMessageContent(message)
    if (!validation.isValid) {
      try {
        await fetch("/api/messaging/violations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "CONTACT_INFO_ATTEMPT",
            content: message,
            violations: validation.violations,
            recipientPaperId: selectedContact.paperId,
          }),
        })
      } catch (error) {
        console.error("Failed to log violation:", error)
      }
      toast({
        title: "Cannot Send Message",
        description: "Please remove personal contact information before sending.",
        variant: "destructive",
      })
      return
    }

    setIsSending(true)

    try {
      const attachmentData = await Promise.all(
        attachments.map(async (file) => {
          const buffer = await file.arrayBuffer()
          const base64 = btoa(new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ""))
          return {
            filename: file.name,
            content: base64,
            contentType: file.type || "application/octet-stream",
            size: file.size,
          }
        }),
      )

      const response = await fetch("/api/messaging/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paperId: selectedContact.paperId || `CONTACT-${selectedContact.id}`,
          paperTitle: selectedContact.paperTitle || "Direct Message",
          authorId: selectedContact.id,
          authorName: selectedContact.name,
          authorEmail: selectedContact.email,
          subject,
          message,
          attachments: attachmentData,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: data.emailSent ? "Message Sent" : "Message Queued",
          description: data.emailSent
            ? `Your message to ${selectedContact.name} has been sent successfully.`
            : `Your message has been saved. Email delivery is pending.`,
        })
        router.push("/admin/messaging/inbox")
      } else {
        throw new Error(data.error || "Failed to send message")
      }
    } catch (error) {
      console.error("[v0] Compose: Failed to send message:", error)
      toast({
        title: "Send Failed",
        description: error instanceof Error ? error.message : "Failed to send message. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSending(false)
    }
  }

  if (accessCheckLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Checking access...</p>
        </div>
      </div>
    )
  }

  if (!hasMessagingAccess) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>You do not have permission to access the messaging app.</AlertDescription>
        </Alert>
      </div>
    )
  }

  const getDisplayEmail = (email: string) => {
    return isSalesTeam ? maskEmail(email) : email
  }

  const getDisplayPhone = (phone: string | undefined) => {
    if (!phone) return null
    return isSalesTeam ? maskPhone(phone) : phone
  }

  return (
    <div className={cn("space-y-6", isFullscreen && "fixed inset-0 z-50 bg-background p-6 overflow-auto")}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compose Message</h1>
          <p className="text-muted-foreground">Send a new email to a customer by paper submission</p>
        </div>
        <Button variant="outline" size="icon" onClick={() => setIsFullscreen(!isFullscreen)}>
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>

      <div className="rounded-lg border bg-card p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold">New Message</h2>
          <p className="text-sm text-muted-foreground">
            Compose and send an email via Brevo - All conversations are mapped to Paper ID
          </p>
        </div>

        <div className="space-y-2">
          <Label>Search Customer by Name, Paper ID, or Title</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Type to search... (e.g., John, IFERP-2024-001, AI in Healthcare)"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setShowSearchResults(true)
              }}
              onFocus={() => setShowSearchResults(true)}
              className="pl-10"
            />
            {showSearchResults && (
              <div className="absolute z-10 w-full mt-1 bg-popover border rounded-lg shadow-lg max-h-60 overflow-auto">
                {isSearching ? (
                  <div className="p-4 text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Searching...
                  </div>
                ) : contacts.length === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground">
                    {searchQuery.length < 2 ? "Type at least 2 characters to search" : "No contacts found"}
                  </div>
                ) : (
                  contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => handleSelectContact(contact)}
                      className="w-full text-left p-3 hover:bg-muted transition-colors border-b last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{contact.name}</span>
                        {contact.paperId && (
                          <Badge variant="outline" className="text-xs">
                            {contact.paperId}
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-xs ml-auto">
                          {contact.source}
                        </Badge>
                      </div>
                      {contact.paperTitle && (
                        <p className="text-sm text-muted-foreground truncate">{contact.paperTitle}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{maskEmail(contact.email)}</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {selectedContact && (
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <span className="text-sm">To:</span>
            <Badge variant="secondary">{selectedContact.name}</Badge>
            {selectedContact.paperId && <Badge variant="outline">{selectedContact.paperId}</Badge>}
            <span className="text-sm text-muted-foreground truncate flex-1">
              {selectedContact.paperTitle || getDisplayEmail(selectedContact.email)}
            </span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedContact(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            placeholder="Email subject..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Message</Label>
          <RichTextEditor value={message} onChange={setMessage} placeholder="Type your message..." />
        </div>

        {contactViolations.length > 0 && (
          <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-900">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <AlertTitle className="text-red-900 font-semibold">Personal contact information detected</AlertTitle>
            <AlertDescription className="text-red-800 mt-2 space-y-2">
              <p className="font-medium">You cannot send messages containing personal contact details like:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                {contactViolations.map((v, i) => (
                  <li key={i} className="text-sm">
                    <span className="font-semibold">{v.type}:</span> "{v.content}"
                  </li>
                ))}
              </ul>
              <p className="text-sm mt-3">Please remove this information before sending.</p>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input type="file" id="file-upload" className="hidden" multiple onChange={handleFileChange} />
            <Button variant="outline" size="sm" onClick={() => document.getElementById("file-upload")?.click()}>
              <Paperclip className="h-4 w-4 mr-2" />
              Attach Files
            </Button>
          </div>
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
            onClick={handleSend}
            disabled={
              !selectedContact || !subject.trim() || !message.trim() || contactViolations.length > 0 || isSending
            }
          >
            <Send className="h-4 w-4 mr-2" />
            {isSending ? "Sending..." : "Send Message"}
          </Button>
        </div>
      </div>
    </div>
  )
}
