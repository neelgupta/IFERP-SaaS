import { type NextRequest, NextResponse } from "next/server"
import { MOCK_TICKETS } from "@/lib/data/mock-tickets"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ticket = MOCK_TICKETS.find((t) => t.id === id)

  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
  }

  return NextResponse.json({ ticket })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()

  const ticketIndex = MOCK_TICKETS.findIndex((t) => t.id === id)

  if (ticketIndex === -1) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 })
  }

  MOCK_TICKETS[ticketIndex] = {
    ...MOCK_TICKETS[ticketIndex],
    ...body,
    updatedAt: new Date().toISOString(),
  }

  return NextResponse.json({ ticket: MOCK_TICKETS[ticketIndex] })
}
