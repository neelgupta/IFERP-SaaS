import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// POST - Add services to a submission
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    const userId = session?.user?.id || session?.id
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const { services } = await request.json()

    if (!services || !Array.isArray(services)) {
      return NextResponse.json({ error: "Services array is required" }, { status: 400 })
    }

    // Verify the submission belongs to the user
    const existingSubmission = await sql`
      SELECT id, metadata, "authorId" 
      FROM "Submission" 
      WHERE id = ${id} AND "authorId" = ${userId}
    `

    if (existingSubmission.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Update the submission metadata with selected services
    const currentMetadata = existingSubmission[0].metadata || {}
    const updatedMetadata = {
      ...currentMetadata,
      selectedServices: services,
      servicesAddedAt: new Date().toISOString(),
    }

    await sql`
      UPDATE "Submission"
      SET metadata = ${JSON.stringify(updatedMetadata)}::jsonb,
          "updatedAt" = NOW()
      WHERE id = ${id}
    `

    return NextResponse.json({ 
      success: true, 
      message: "Services added successfully",
      services 
    })
  } catch (error) {
    console.error("Error adding services to submission:", error)
    return NextResponse.json({ error: "Failed to add services" }, { status: 500 })
  }
}

// GET - Get services for a submission
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    const userId = session?.user?.id || session?.id
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const submission = await sql`
      SELECT metadata 
      FROM "Submission" 
      WHERE id = ${id} AND "authorId" = ${userId}
    `

    if (submission.length === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    const services = submission[0].metadata?.selectedServices || []

    return NextResponse.json({ services })
  } catch (error) {
    console.error("Error fetching submission services:", error)
    return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 })
  }
}
