"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { TicketStatusBadge } from "@/components/support/ticket-status-badge"
import { TicketPriorityBadge } from "@/components/support/ticket-priority-badge"
import { ArrowLeft, Send } from "lucide-react"
import type { SupportTicket, TicketMessage } from "@/lib/types/support"

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return <TicketDetailClient ticketId={id} />
}

function TicketDetailClient({ ticketId }: { ticketId: string }) {
  const router = useRouter()
  const [ticket, setTicket] = useState<SupportTicket | null>(null)
  const [messages, setMessages] = useState<TicketMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isInternal, setIsInternal] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTicket()
    fetchMessages()
  }, [ticketId])

  const fetchTicket = async () => {
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}`)
      const data = await response.json()
      setTicket(data.ticket)
    } catch (error) {
      console.error("Failed to fetch ticket:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async () => {
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}/messages`)
      const data = await response.json()
      setMessages(data.messages || [])
    } catch (error) {
      console.error("Failed to fetch messages:", error)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return

    try {
      await fetch(`/api/support/tickets/${ticketId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: "superadmin@platform.com",
          message: newMessage,
          isInternalNote: isInternal,
        }),
      })

      setNewMessage("")
      fetchMessages()
    } catch (error) {
      console.error("Failed to send message:", error)
    }
  }

  const handleStatusChange = async (status: string) => {
    try {
      await fetch(`/api/support/tickets/${ticketId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })

      fetchTicket()
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  if (!ticket) {
    return <div className="p-8">Ticket not found</div>
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.back()} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        Back to Tickets
      </Button>

      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">{ticket.subject}</h1>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>{ticket.organizationName}</span>
            <span>•</span>
            <span>{ticket.userEmail}</span>
            <span>•</span>
            <span>{new Date(ticket.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <TicketPriorityBadge priority={ticket.priority} />
          <TicketStatusBadge status={ticket.status} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Messages */}
          <Card className="p-6 space-y-6">
            {messages.map((message) => (
              <div key={message.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{message.userEmail}</span>
                    {message.isInternalNote && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 px-2 py-0.5 rounded">
                        Internal Note
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground">{new Date(message.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{message.message}</p>
                <Separator />
              </div>
            ))}
          </Card>

          {/* Reply Form */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Reply to Ticket</h3>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="rounded"
                />
                Internal note (not visible to customer)
              </label>
            </div>
            <Textarea
              placeholder="Type your message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              rows={6}
            />
            <div className="flex justify-end">
              <Button onClick={handleSendMessage} className="gap-2">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold">Ticket Details</h3>

            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Status</p>
                <Select value={ticket.status} onValueChange={handleStatusChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="RESOLVED">Resolved</SelectItem>
                    <SelectItem value="CLOSED">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Priority</p>
                <TicketPriorityBadge priority={ticket.priority} />
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Category</p>
                <p className="text-sm font-medium">{ticket.category}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Organization</p>
                <p className="text-sm font-medium">{ticket.organizationName}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Requester</p>
                <p className="text-sm font-medium">{ticket.userEmail}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Created</p>
                <p className="text-sm">{new Date(ticket.createdAt).toLocaleString()}</p>
              </div>

              {ticket.resolvedAt && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Resolved</p>
                  <p className="text-sm">{new Date(ticket.resolvedAt).toLocaleString()}</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
