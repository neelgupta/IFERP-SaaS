import { type NextRequest, NextResponse } from "next/server"
import { MOCK_TICKETS } from "@/lib/data/mock-tickets"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const organizationId = searchParams.get("organizationId")
  const status = searchParams.get("status")

  let tickets = [...MOCK_TICKETS]

  if (organizationId) {
    tickets = tickets.filter((t) => t.organizationId === organizationId)
  }

  if (status) {
    tickets = tickets.filter((t) => t.status === status)
  }

  // Sort by created date (newest first)
  tickets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return NextResponse.json({ tickets })
}

export async function POST(request: NextRequest) {
  const body = await request.json()

  const newTicket = {
    id: `ticket_${Date.now()}`,
    ...body,
    status: "OPEN",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  MOCK_TICKETS.push(newTicket)

  return NextResponse.json({ ticket: newTicket }, { status: 201 })
}
