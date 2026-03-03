import { type NextRequest, NextResponse } from "next/server"
import { MOCK_TICKET_MESSAGES } from "@/lib/data/mock-tickets"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const messages = MOCK_TICKET_MESSAGES.filter((m) => m.ticketId === id).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )

  return NextResponse.json({ messages })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()

  const newMessage = {
    id: `msg_${Date.now()}`,
    ticketId: id,
    ...body,
    createdAt: new Date().toISOString(),
  }

  MOCK_TICKET_MESSAGES.push(newMessage)

  return NextResponse.json({ message: newMessage }, { status: 201 })
}
