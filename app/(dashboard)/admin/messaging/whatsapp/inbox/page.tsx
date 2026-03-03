"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Search,
  Send,
  Plus,
  Phone,
  Check,
  CheckCheck,
  Clock,
  AlertCircle,
  FileText,
  ImageIcon,
  ArrowLeft,
  RefreshCw,
} from "lucide-react"
import Link from "next/link"

interface Contact {
  id: string
  name: string | null
  maskedPhoneNumber: string
  tags: string[]
}

interface Conversation {
  id: string
  contactId: string
  contact: Contact
  status: "open" | "closed" | "pending"
  lastMessageAt: string | null
  lastMessagePreview: string | null
  unreadCount: number
}

interface Message {
  id: string
  direction: "inbound" | "outbound"
  messageType: "text" | "image" | "document" | "template"
  content: string | null
  mediaUrl: string | null
  status: "pending" | "sent" | "delivered" | "read" | "failed"
  createdAt: string
  templateId: string | null
}

interface Template {
  id: string
  name: string
  content: string
  variables: string[]
  providerStatus: string
}

const statusIcons = {
  pending: <Clock className="h-3 w-3 text-muted-foreground" />,
  sent: <Check className="h-3 w-3 text-muted-foreground" />,
  delivered: <CheckCheck className="h-3 w-3 text-muted-foreground" />,
  read: <CheckCheck className="h-3 w-3 text-blue-500" />,
  failed: <AlertCircle className="h-3 w-3 text-red-500" />,
}

export default function WhatsAppInboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [newMessage, setNewMessage] = useState("")
  const [isNewConversationOpen, setIsNewConversationOpen] = useState(false)
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({})
  const [newContactPhone, setNewContactPhone] = useState("")
  const [newContactName, setNewContactName] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchConversations = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/whatsapp/conversations")
      if (response.ok) {
        const data = await response.json()
        setConversations(data.conversations || [])
      }
    } catch (error) {
      console.error("Failed to fetch conversations:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchMessages = async (conversationId: string) => {
    try {
      setIsLoadingMessages(true)
      const response = await fetch(`/api/whatsapp/conversations/${conversationId}/messages`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error)
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const fetchTemplates = async () => {
    try {
      const response = await fetch("/api/admin/whatsapp/templates?status=approved")
      if (response.ok) {
        const data = await response.json()
        setTemplates(data.templates || [])
      }
    } catch (error) {
      console.error("Failed to fetch templates:", error)
    }
  }

  useEffect(() => {
    fetchConversations()
    fetchTemplates()
  }, [])

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id)
      // Mark as read
      fetch(`/api/whatsapp/conversations/${selectedConversation.id}/read`, {
        method: "POST",
      })
    }
  }, [selectedConversation])

  const handleSendMessage = async () => {
    if (!selectedConversation || !newMessage.trim()) return

    try {
      setIsSending(true)
      const response = await fetch(`/api/whatsapp/conversations/${selectedConversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: newMessage,
          messageType: "text",
        }),
      })

      if (response.ok) {
        setNewMessage("")
        await fetchMessages(selectedConversation.id)
        await fetchConversations()
      } else {
        const error = await response.json()
        alert(error.error || "Failed to send message")
      }
    } catch (error) {
      console.error("Failed to send message:", error)
      alert("Failed to send message")
    } finally {
      setIsSending(false)
    }
  }

  const handleSendTemplate = async () => {
    if (!selectedConversation || !selectedTemplate) return

    try {
      setIsSending(true)
      const response = await fetch(`/api/whatsapp/conversations/${selectedConversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selectedTemplate.id,
          messageType: "template",
          variables: templateVariables,
        }),
      })

      if (response.ok) {
        setIsTemplateDialogOpen(false)
        setSelectedTemplate(null)
        setTemplateVariables({})
        await fetchMessages(selectedConversation.id)
        await fetchConversations()
      } else {
        const error = await response.json()
        alert(error.error || "Failed to send template")
      }
    } catch (error) {
      console.error("Failed to send template:", error)
      alert("Failed to send template")
    } finally {
      setIsSending(false)
    }
  }

  const handleStartConversation = async () => {
    if (!newContactPhone.trim()) {
      alert("Please enter a phone number")
      return
    }

    try {
      setIsSending(true)
      const response = await fetch("/api/whatsapp/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: newContactPhone,
          name: newContactName || null,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setIsNewConversationOpen(false)
        setNewContactPhone("")
        setNewContactName("")
        await fetchConversations()
        setSelectedConversation(data.conversation)
      } else {
        const error = await response.json()
        alert(error.error || "Failed to start conversation")
      }
    } catch (error) {
      console.error("Failed to start conversation:", error)
      alert("Failed to start conversation")
    } finally {
      setIsSending(false)
    }
  }

  const filteredConversations = conversations.filter((conv) => {
    const searchLower = searchQuery.toLowerCase()
    return (
      conv.contact.name?.toLowerCase().includes(searchLower) ||
      conv.contact.maskedPhoneNumber.includes(searchQuery) ||
      conv.lastMessagePreview?.toLowerCase().includes(searchLower)
    )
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

  const getInitials = (name: string | null, phone: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    }
    return phone.slice(-2)
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b">
        <Link href="/admin/messaging/whatsapp">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold">WhatsApp Inbox</h1>
          <p className="text-sm text-muted-foreground">Manage your WhatsApp conversations</p>
        </div>
        <Button variant="outline" onClick={fetchConversations}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
        <Button onClick={() => setIsNewConversationOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Conversation
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Conversation List */}
        <div className="w-80 border-r flex flex-col">
          <div className="p-3 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No conversations found
              </div>
            ) : (
              <div className="divide-y">
                {filteredConversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedConversation(conversation)}
                    className={`w-full p-3 text-left hover:bg-muted/50 transition-colors ${
                      selectedConversation?.id === conversation.id ? "bg-muted" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-green-100 text-green-700 text-sm">
                          {getInitials(conversation.contact.name, conversation.contact.maskedPhoneNumber)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium truncate">
                            {conversation.contact.name || conversation.contact.maskedPhoneNumber}
                          </p>
                          {conversation.lastMessageAt && (
                            <span className="text-xs text-muted-foreground">
                              {formatTime(conversation.lastMessageAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground truncate">
                            {conversation.lastMessagePreview || "No messages yet"}
                          </p>
                          {conversation.unreadCount > 0 && (
                            <Badge className="bg-green-500 text-white h-5 min-w-5 flex items-center justify-center">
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
        </div>

        {/* Message Area */}
        <div className="flex-1 flex flex-col">
          {selectedConversation ? (
            <>
              {/* Conversation Header */}
              <div className="p-4 border-b flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-green-100 text-green-700">
                    {getInitials(
                      selectedConversation.contact.name,
                      selectedConversation.contact.maskedPhoneNumber
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium">
                    {selectedConversation.contact.name || "Unknown Contact"}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3 w-3" />
                    <span>{selectedConversation.contact.maskedPhoneNumber}</span>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    selectedConversation.status === "open"
                      ? "text-green-600 border-green-600"
                      : "text-muted-foreground"
                  }
                >
                  {selectedConversation.status.charAt(0).toUpperCase() +
                    selectedConversation.status.slice(1)}
                </Badge>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No messages yet</p>
                    <p className="text-sm">Send a template message to start the conversation</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.direction === "outbound" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg p-3 ${
                            message.direction === "outbound"
                              ? "bg-green-500 text-white"
                              : "bg-muted"
                          }`}
                        >
                          {message.messageType === "image" && message.mediaUrl && (
                            <div className="mb-2">
                              <ImageIcon className="h-32 w-32 text-muted-foreground" />
                            </div>
                          )}
                          {message.messageType === "document" && (
                            <div className="flex items-center gap-2 mb-2">
                              <FileText className="h-5 w-5" />
                              <span className="text-sm">Document</span>
                            </div>
                          )}
                          {message.content && (
                            <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                          )}
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 ${
                              message.direction === "outbound" ? "text-green-100" : "text-muted-foreground"
                            }`}
                          >
                            <span className="text-xs">
                              {new Date(message.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {message.direction === "outbound" && statusIcons[message.status]}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Message Input */}
              <div className="p-4 border-t">
                <div className="flex items-end gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsTemplateDialogOpen(true)}
                    title="Send Template"
                  >
                    <FileText className="h-4 w-4" />
                  </Button>
                  <Textarea
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        handleSendMessage()
                      }
                    }}
                    className="min-h-[44px] max-h-32 resize-none"
                    rows={1}
                  />
                  <Button onClick={handleSendMessage} disabled={isSending || !newMessage.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Note: Free-form messages can only be sent within 24 hours of customer contact.
                  Use templates for initiating conversations.
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <Phone className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Dialog */}
      <Dialog open={isNewConversationOpen} onOpenChange={setIsNewConversationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start New Conversation</DialogTitle>
            <DialogDescription>Enter the customer phone number to start a WhatsApp conversation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              <Input
                placeholder="+91 98765 43210"
                value={newContactPhone}
                onChange={(e) => setNewContactPhone(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Include country code (e.g., +91 for India)</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Contact Name (Optional)</label>
              <Input
                placeholder="John Doe"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewConversationOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStartConversation} disabled={isSending}>
              {isSending ? "Starting..." : "Start Conversation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Template Selection Dialog */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Template Message</DialogTitle>
            <DialogDescription>Select an approved template to send.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Template</label>
              <Select
                value={selectedTemplate?.id || ""}
                onValueChange={(value) => {
                  const template = templates.find((t) => t.id === value)
                  setSelectedTemplate(template || null)
                  if (template) {
                    const vars: Record<string, string> = {}
                    template.variables.forEach((v) => {
                      vars[v] = ""
                    })
                    setTemplateVariables(vars)
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a template" />
                </SelectTrigger>
                <SelectContent>
                  {templates
                    .filter((t) => t.providerStatus === "approved")
                    .map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {selectedTemplate && (
              <>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{selectedTemplate.content}</p>
                </div>

                {selectedTemplate.variables.length > 0 && (
                  <div className="space-y-3">
                    <label className="text-sm font-medium">Variables</label>
                    {selectedTemplate.variables.map((variable) => (
                      <div key={variable} className="space-y-1">
                        <label className="text-xs text-muted-foreground">{`{{${variable}}}`}</label>
                        <Input
                          placeholder={`Enter value for ${variable}`}
                          value={templateVariables[variable] || ""}
                          onChange={(e) =>
                            setTemplateVariables({ ...templateVariables, [variable]: e.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTemplateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendTemplate} disabled={isSending || !selectedTemplate}>
              {isSending ? "Sending..." : "Send Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
