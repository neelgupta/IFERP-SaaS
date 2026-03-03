"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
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
import { Icons } from "@/components/icons"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { Loader2, ChevronDown } from "lucide-react"

interface Contact {
  id: string
  name: string | null
  maskedPhoneNumber: string
  email: string | null
  tags: string[]
  dataSourceId?: string | null
}

interface DataSource {
  id: string
  name: string
  contactCount: number
}

interface Conversation {
  id: string
  contact: Contact
  status: "open" | "closed" | "pending"
  lastMessageAt: string
  lastMessagePreview: string
  unreadCount: number
  sessionExpiresAt: string | null
}

interface Message {
  id: string
  direction: "inbound" | "outbound"
  messageType: "text" | "image" | "document" | "template"
  content: string
  status: "pending" | "sent" | "delivered" | "read" | "failed"
  createdAt: string
  templateId?: string
}



// Parse and clean message content for display - handles raw JSON payloads from MSG91
function formatMessageContent(content: string, messageType?: string): string {
  if (!content) return messageType === "template" ? "Template message sent" : ""

  const trimmed = content.trim()

  // Detect raw template API payloads: {"messaging_product":"whatsapp","to":"...","type":"template",...}
  if (trimmed.includes("messaging_product") && trimmed.includes("template")) {
    try {
      const parsed = JSON.parse(trimmed)
      const name = parsed?.template?.name || "template"
      const params = parsed?.template?.components
        ?.find((c: Record<string, unknown>) => c.type === "body")
        ?.parameters?.map((p: Record<string, unknown>) => p.text)
        ?.join(", ")
      return params ? `Template: ${name} (${params})` : `Template: ${name}`
    } catch {
      // Not valid JSON, continue
    }
  }

  // Try to parse as JSON and extract actual text content
  if (trimmed.startsWith("{") || trimmed.startsWith('"')) {
    try {
      let parsed = JSON.parse(trimmed)
      // Handle double-stringified JSON: '"{\"text\":\"Hello\"}"'
      if (typeof parsed === "string" && parsed.startsWith("{")) {
        try { parsed = JSON.parse(parsed) } catch { return parsed }
      }
      if (typeof parsed === "object" && parsed !== null) {
        if (typeof parsed.text === "string") return parsed.text
        if (typeof parsed.body === "string") return parsed.body
        if (typeof parsed.content === "string") return parsed.content
      }
    } catch {
      // Not valid JSON, show as-is
    }
  }

  return content
}

export default function WhatsAppConversationsPage() {
  const { toast } = useToast()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [messageText, setMessageText] = useState("")
  const [showTemplateDialog, setShowTemplateDialog] = useState(false)
  const [templateNameInput, setTemplateNameInput] = useState("")
  const [providerTemplates, setProviderTemplates] = useState<Array<{ name: string; category: string; language: string; status: string; content: string }>>([])
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false)
  const [showNewConversationDialog, setShowNewConversationDialog] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContactId, setSelectedContactId] = useState<string>("")
  const [newConversationTemplate, setNewConversationTemplate] = useState<string>("")
  const [isCreatingConversation, setIsCreatingConversation] = useState(false)
  const [contactSearch, setContactSearch] = useState("")
  const [contactDataSourceId, setContactDataSourceId] = useState<string>("all")
  const [dataSources, setDataSources] = useState<DataSource[]>([])
  const [contactsTotal, setContactsTotal] = useState(0)
  const [contactsPage, setContactsPage] = useState(1)
  const [contactsHasMore, setContactsHasMore] = useState(false)
  const [isLoadingContacts, setIsLoadingContacts] = useState(false)
  const [isLoadingMoreContacts, setIsLoadingMoreContacts] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)


  useEffect(() => {
    fetchConversations()
    fetchProviderTemplates()
    // Initial fetch for data sources only (contacts will be fetched when dialog opens or user searches)
    fetchDataSources()
  }, [])

  const fetchProviderTemplates = async () => {
    try {
      setIsLoadingTemplates(true)
      const response = await fetch("/api/admin/whatsapp/provider-templates")
      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Provider templates:", JSON.stringify(data.debug))
        setProviderTemplates(data.templates || [])
      } else {
        console.error("[v0] Failed to fetch templates:", await response.text())
      }
    } catch (error) {
      console.error("[v0] Error fetching templates:", error)
    } finally {
      setIsLoadingTemplates(false)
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

  const fetchContacts = async (search = "", dataSourceId = "all", page = 1, append = false) => {
    try {
      if (append) {
        setIsLoadingMoreContacts(true)
      } else {
        setIsLoadingContacts(true)
      }
      
      const params = new URLSearchParams({
        search,
        dataSourceId,
        page: page.toString(),
        limit: "50"
      })
      
      const response = await fetch(`/api/admin/whatsapp/contacts?${params}`)
      if (response.ok) {
        const data = await response.json()
        if (append) {
          setContacts(prev => [...prev, ...(data.contacts || [])])
        } else {
          setContacts(data.contacts || [])
        }
        setContactsTotal(data.total || 0)
        setContactsPage(data.page || 1)
        setContactsHasMore(data.hasMore || false)
        setDataSources(data.dataSources || [])
      }
    } catch (error) {
      console.error("Error fetching contacts:", error)
    } finally {
      setIsLoadingContacts(false)
      setIsLoadingMoreContacts(false)
    }
  }

  // Debounced search effect
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      fetchContacts(contactSearch, contactDataSourceId, 1, false)
    }, 300)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [contactSearch, contactDataSourceId])

  // Fetch contacts when dialog opens
  useEffect(() => {
    if (showNewConversationDialog) {
      fetchContacts(contactSearch, contactDataSourceId, 1, false)
    }
  }, [showNewConversationDialog])

  const handleLoadMoreContacts = () => {
    if (contactsHasMore && !isLoadingMoreContacts) {
      fetchContacts(contactSearch, contactDataSourceId, contactsPage + 1, true)
    }
  }

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id)
    }
  }, [selectedConversation])

  // Poll for new messages every 8 seconds when a conversation is selected
  useEffect(() => {
    if (!selectedConversation) return

    const intervalId = setInterval(() => {
      // Silently fetch messages without setting isLoadingMessages
      fetch(`/api/admin/whatsapp/conversations/${selectedConversation.id}/messages`)
        .then((res) => {
          if (res.ok) return res.json()
          return null
        })
        .then((data) => {
          if (data?.messages) {
            setMessages((prev) => {
              // Only update if there are new messages
              if (data.messages.length !== prev.length) {
                return data.messages
              }
              return prev
            })
          }
        })
        .catch(() => {
          // Silent fail for polling
        })

      // Also refresh conversation list to show latest previews/unread counts
      fetch("/api/admin/whatsapp/conversations")
        .then((res) => {
          if (res.ok) return res.json()
          return null
        })
        .then((data) => {
          if (data?.conversations) {
            setConversations(data.conversations)
          }
        })
        .catch(() => {})
    }, 8000)

    return () => clearInterval(intervalId)
  }, [selectedConversation])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const fetchConversations = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/admin/whatsapp/conversations")
      if (response.ok) {
        const data = await response.json()
        setConversations(data.conversations || [])
      }
    } catch (error) {
      console.error("Error fetching conversations:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchMessages = async (conversationId: string) => {
    try {
      setIsLoadingMessages(true)
      const response = await fetch(`/api/admin/whatsapp/conversations/${conversationId}/messages`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const sendMessage = async () => {
    if (!selectedConversation || !messageText.trim()) return

    try {
      setIsSending(true)
      const response = await fetch(`/api/admin/whatsapp/conversations/${selectedConversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: messageText,
          messageType: "text",
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setMessages((prev) => [...prev, data.message])
        setMessageText("")
        toast({ title: "Message sent" })
      } else {
        const error = await response.json()
        toast({ title: "Failed to send message", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error sending message", variant: "destructive" })
    } finally {
      setIsSending(false)
    }
  }

  const sendTemplateMessage = async () => {
    if (!selectedConversation || !templateNameInput.trim()) return

    try {
      setIsSending(true)
      const response = await fetch(`/api/admin/whatsapp/conversations/${selectedConversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: templateNameInput.trim(),
          messageType: "template",
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setMessages((prev) => [...prev, data.message])
        setShowTemplateDialog(false)
        setTemplateNameInput("")
        toast({ title: "Template message sent" })
      } else {
        const error = await response.json()
        toast({ title: "Failed to send template", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error sending template", variant: "destructive" })
    } finally {
      setIsSending(false)
    }
  }

  const isSessionActive = (conversation: Conversation) => {
    if (!conversation.sessionExpiresAt) return false
    return new Date(conversation.sessionExpiresAt) > new Date()
  }

  const createNewConversation = async () => {
    if (!selectedContactId || !newConversationTemplate) {
      toast({ title: "Please select a contact and template", variant: "destructive" })
      return
    }

    try {
      setIsCreatingConversation(true)
      const response = await fetch("/api/admin/whatsapp/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: selectedContactId,
          templateId: newConversationTemplate,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        toast({ title: "Conversation started", description: "Template message sent successfully" })
        setShowNewConversationDialog(false)
        setSelectedContactId("")
        setNewConversationTemplate("")
        setContactSearch("")
        fetchConversations()
        // Select the new conversation
        if (data.conversation) {
          setSelectedConversation(data.conversation)
        }
      } else {
        const error = await response.json()
        toast({ title: "Failed to start conversation", description: error.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error starting conversation", variant: "destructive" })
    } finally {
      setIsCreatingConversation(false)
    }
  }

  // Contacts are now filtered server-side, no need for client-side filtering

  const filteredConversations = conversations.filter((conv) => {
    if (!conv?.contact) return false
    const nameMatch = conv.contact.name?.toLowerCase().includes(searchQuery.toLowerCase()) || false
    const phoneMatch = conv.contact.maskedPhoneNumber?.includes(searchQuery) || false
    return !searchQuery || nameMatch || phoneMatch
  })

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    } else if (diffDays === 1) {
      return "Yesterday"
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" })
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" })
    }
  }

  const getStatusIcon = (status: Message["status"]) => {
    switch (status) {
      case "pending":
        return <Icons.clock className="size-3 opacity-70" />
      case "sent":
        return <Icons.check className="size-3 opacity-70" />
      case "delivered":
        return <Icons.checkCheck className="size-3 opacity-70" />
      case "read":
        return (
          <span className="inline-flex flex-col items-center gap-0">
            <Icons.checkCheck className="size-3 text-blue-400" />
            <span className="text-[9px] leading-none text-blue-400">Seen</span>
          </span>
        )
      case "failed":
        return <Icons.x className="size-3 text-red-500" />
      default:
        return null
    }
  }

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-theme(spacing.32))] min-w-0 overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp Conversations</h1>
          <p className="text-muted-foreground">Manage your WhatsApp conversations with contacts</p>
        </div>
        <Dialog open={showNewConversationDialog} onOpenChange={setShowNewConversationDialog}>
          <DialogTrigger asChild>
            <Button>
              <Icons.plus className="size-4 mr-2" />
              New Conversation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg sm:max-w-lg max-h-[85vh] flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle>Start New Conversation</DialogTitle>
              <DialogDescription>
                Select a contact and an approved template to start a WhatsApp conversation
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4 w-full max-w-full overflow-y-auto flex-1 min-h-0">
              {/* Data Source Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Data Source</label>
                <Select value={contactDataSourceId} onValueChange={(value) => {
                  setContactDataSourceId(value)
                  setContactsPage(1)
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select data source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sources ({contactsTotal.toLocaleString()})</SelectItem>
                    {dataSources.map((ds) => (
                      <SelectItem key={ds.id} value={ds.id}>
                        {ds.name} ({ds.contactCount.toLocaleString()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Contact Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Contact</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none">
                    <Icons.search />
                  </span>
                  <Input
                    placeholder="Type to search contacts..."
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                {contactsTotal > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Showing {contacts.length.toLocaleString()} of {contactsTotal.toLocaleString()} contacts
                  </p>
                )}
                <ScrollArea className="h-36 border rounded-md">
                  {isLoadingContacts ? (
                    <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                      <Icons.spinner className="size-6 animate-spin text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">Loading contacts...</p>
                    </div>
                  ) : contacts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                      <Icons.users className="size-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">No contacts found</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {contactSearch ? "Try a different search term" : "Import contacts from your data sources first"}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {contacts.map((contact) => (
                        <button
                          key={contact.id}
                          onClick={() => setSelectedContactId(contact.id)}
                          className={cn(
                            "w-full p-3 text-left hover:bg-muted/50 transition-colors",
                            selectedContactId === contact.id && "bg-primary/10"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8">
                              <AvatarFallback className="text-xs">
                                {(contact.name || "?").replace(/^#/, "").charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">
                                {(contact.name || "Unknown").replace(/^#/, "").trim() || "Unknown"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {contact.maskedPhoneNumber}
                              </p>
                            </div>
                            {selectedContactId === contact.id && (
                              <Icons.check className="size-4 text-primary ml-auto" />
                            )}
                          </div>
                        </button>
                      ))}
                      {contactsHasMore && (
                        <div className="p-2 border-t bg-muted/30">
                          <button
                            onClick={handleLoadMoreContacts}
                            disabled={isLoadingMoreContacts}
                            className="w-full py-2.5 px-4 text-center text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 rounded-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            {isLoadingMoreContacts ? (
                              <>
                                <Loader2 className="size-4 animate-spin" />
                                <span>Loading more contacts...</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="size-4" />
                                <span>Load more contacts ({(contactsTotal - contacts.length).toLocaleString()} remaining)</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* Template Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Template</label>
                {isLoadingTemplates ? (
                  <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
                    <Icons.spinner className="size-4 animate-spin" />
                    Loading templates from Msg91...
                  </div>
                ) : providerTemplates.length > 0 ? (
                  <Select value={newConversationTemplate} onValueChange={setNewConversationTemplate}>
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
                  <div className="p-3 border rounded-md text-sm text-muted-foreground space-y-2">
                    <p>No approved templates found in Msg91.</p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={fetchProviderTemplates}>
                        <Icons.refresh className="size-3 mr-1" />
                        Retry
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <a href="https://control.msg91.com/app/m/l/whatsapp/templates" target="_blank" rel="noopener noreferrer">
                          Create in Msg91
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                {newConversationTemplate && (() => {
                  const tmpl = providerTemplates.find(t => t.name === newConversationTemplate)
                  const selectedContact = selectedContactId ? contacts.find(c => c.id === selectedContactId) : null
                  const contactName = selectedContact?.name?.replace(/^#/, "").trim() || "User"
                  return (
                    <div className="p-3 bg-muted rounded-lg text-sm space-y-2">
                      {tmpl?.content && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Preview:</p>
                          <p>{tmpl.content.replace(/\{\{1\}\}/g, contactName)}</p>
                        </div>
                      )}
                      {selectedContactId && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            {'{{1}}'} will be replaced with:
                          </p>
                          <p className="font-medium">{contactName}</p>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>

              <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg w-full max-w-full">
                <Icons.info className="size-4 mt-0.5 flex-shrink-0" />
                <p className="break-words min-w-0 flex-1">
                  WhatsApp requires you to use an approved template message to initiate conversations. 
                  Once the customer replies, you can send free-form messages for 24 hours.
                </p>
              </div>
            </div>
            <DialogFooter className="flex-shrink-0 border-t pt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowNewConversationDialog(false)
                  setSelectedContactId("")
                  setNewConversationTemplate("")
                  setContactSearch("")
                }}
              >
                Cancel
              </Button>
              <Button 
                onClick={createNewConversation} 
                disabled={!selectedContactId || !newConversationTemplate || isCreatingConversation}
              >
                {isCreatingConversation ? (
                  <Icons.spinner className="size-4 animate-spin mr-2" />
                ) : (
                  <Icons.send className="size-4 mr-2" />
                )}
                Start Conversation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0 min-w-0 overflow-hidden">
        {/* Conversation List */}
        <Card className="lg:col-span-1 flex flex-col min-h-0 overflow-hidden">
          <CardHeader className="pb-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none">
                <Icons.search />
              </span>
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden">
            <ScrollArea className="h-full">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Icons.spinner className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-center p-4">
                  <Icons.messageSquare className="size-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No conversations yet</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredConversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      onClick={() => setSelectedConversation(conversation)}
                      className={cn(
                        "w-full p-4 text-left hover:bg-muted/50 transition-colors",
                        selectedConversation?.id === conversation.id && "bg-muted"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="size-10">
                          <AvatarFallback>
                            {conversation.contact.name?.[0]?.toUpperCase() || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium truncate">
                              {conversation.contact.name || "Unknown"}
                            </p>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {formatTime(conversation.lastMessageAt)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mb-1">
                            {conversation.contact.maskedPhoneNumber}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm text-muted-foreground truncate">
                              {formatMessageContent(conversation.lastMessagePreview || "") || "No messages"}
                            </p>
                            {conversation.unreadCount > 0 && (
                              <Badge variant="default" className="size-5 p-0 flex items-center justify-center text-xs">
                                {conversation.unreadCount}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-2 flex flex-col min-h-0 gap-0 py-0">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <CardHeader className="border-b py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarFallback>
                        {selectedConversation.contact.name?.[0]?.toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">
                        {selectedConversation.contact.name || "Unknown"}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {selectedConversation.contact.maskedPhoneNumber}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isSessionActive(selectedConversation) ? (
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        Session Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-600">
                        Template Only
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>

              {/* Messages */}
              <CardContent className="flex-1 px-4 pt-2 pb-0 overflow-hidden min-h-0">
                <ScrollArea className="h-full pr-4" type="always">
                  {isLoadingMessages ? (
                    <div className="flex items-center justify-center h-full">
                      <Icons.spinner className="size-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <Icons.messageSquare className="size-12 text-muted-foreground mb-3" />
                      <p className="text-muted-foreground">No messages yet</p>
                      <p className="text-sm text-muted-foreground">
                        Send a template message to start the conversation
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={cn(
                            "flex",
                            message.direction === "outbound" ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[70%] rounded-lg px-4 py-2",
                              message.direction === "outbound"
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            )}
                          >
                            <p className="text-sm whitespace-pre-wrap">{formatMessageContent(message.content, message.messageType)}</p>
                            <div
                              className={cn(
                                "flex items-center justify-end gap-1 mt-1",
                                message.direction === "outbound"
                                  ? "text-primary-foreground/70"
                                  : "text-muted-foreground"
                              )}
                            >
                              <span className="text-xs">
                                {new Date(message.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              {message.direction === "outbound" && getStatusIcon(message.status)}
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>
              </CardContent>

              {/* Message Input */}
              <div className="border-t px-4 py-2">
                {isSessionActive(selectedConversation) ? (
                  <div className="flex items-end gap-2">
                    <Textarea
                      placeholder="Type a message..."
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          sendMessage()
                        }
                      }}
                      className="min-h-[44px] max-h-32 resize-none"
                      rows={1}
                    />
                    <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="icon">
                          <Icons.layout className="size-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Send Template Message</DialogTitle>
                          <DialogDescription>
                            Select a template from your Msg91 account
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          {providerTemplates.length > 0 ? (
                            <Select value={templateNameInput} onValueChange={setTemplateNameInput}>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose a template" />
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
                            <p className="text-sm text-muted-foreground">No approved templates found. <button onClick={fetchProviderTemplates} className="text-primary underline">Retry</button></p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {'{{1}}'} will be auto-filled with the contact{"'"}s name.
                          </p>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
                            Cancel
                          </Button>
                          <Button onClick={sendTemplateMessage} disabled={!templateNameInput.trim() || isSending}>
                            {isSending ? <Icons.spinner className="size-4 animate-spin mr-2" /> : null}
                            Send Template
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <Button onClick={sendMessage} disabled={!messageText.trim() || isSending}>
                      {isSending ? (
                        <Icons.spinner className="size-4 animate-spin" />
                      ) : (
                        <Icons.send className="size-4" />
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
                      <Icons.alertTriangle className="size-4" />
                      <span>
                        24-hour session expired. You can only send template messages.
                      </span>
                    </div>
                    <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
                      <DialogTrigger asChild>
                        <Button className="w-full">
                          <Icons.layout className="size-4 mr-2" />
                          Send Template Message
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Send Template Message</DialogTitle>
                          <DialogDescription>
                            Select a template to re-engage this contact
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          {providerTemplates.length > 0 ? (
                            <Select value={templateNameInput} onValueChange={setTemplateNameInput}>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose a template" />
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
                            <p className="text-sm text-muted-foreground">No approved templates found. <button onClick={fetchProviderTemplates} className="text-primary underline">Retry</button></p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {'{{1}}'} will be auto-filled with the contact{"'"}s name.
                          </p>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
                            Cancel
                          </Button>
                          <Button onClick={sendTemplateMessage} disabled={!templateNameInput.trim() || isSending}>
                            {isSending ? <Icons.spinner className="size-4 animate-spin mr-2" /> : null}
                            Send Template
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <Icons.messageSquare className="size-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
              <p className="text-muted-foreground max-w-sm">
                Choose a conversation from the list to view messages and reply
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
