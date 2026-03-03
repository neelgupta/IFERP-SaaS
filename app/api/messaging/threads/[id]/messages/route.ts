import { type NextRequest, NextResponse } from "next/server"

// Mock messages
const mockMessages: Record<string, any[]> = {
  "1": [
    {
      id: "m1",
      threadId: "1",
      senderId: "staff1",
      senderName: "Conference Team",
      senderType: "STAFF",
      content: "Dear Dr. Johnson,\n\nThank you for your submission...",
      isRead: true,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "m2",
      threadId: "1",
      senderId: "author1",
      senderName: "Dr. Sarah Johnson",
      senderType: "CUSTOMER",
      content: "Could you please provide more details about the dataset specifications...",
      isRead: false,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
  ],
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const messages = mockMessages[id] || []

  return NextResponse.json({ messages })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: threadId } = await params
    const body = await request.json()
    const { content, attachments } = body

    if (!content) {
      return NextResponse.json({ error: "Message content is required" }, { status: 400 })
    }

    // In real app: save message to database
    const newMessage = {
      id: `msg_${Date.now()}`,
      threadId,
      senderId: "staff1",
      senderName: "Conference Team",
      senderType: "STAFF",
      content,
      isRead: false,
      createdAt: new Date().toISOString(),
    }

    return NextResponse.json({ message: newMessage }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error sending message:", error)
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 })
  }
}
