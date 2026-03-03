import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const messageId = formData.get("messageId") as string

    if (!file || !messageId) {
      return NextResponse.json({ error: "File and messageId required" }, { status: 400 })
    }

    // Verify message exists and user has access
    const message = await prisma.message.findUnique({
      where: { id: messageId },
    })

    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    })

    if (message.organizationId !== user?.organizationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Upload file (using Vercel Blob or similar)
    const buffer = await file.arrayBuffer()
    // In production, use Vercel Blob or another storage service
    const fileUrl = `https://storage.example.com/${messageId}/${file.name}`

    // Create attachment record
    const attachment = await prisma.messageAttachment.create({
      data: {
        organizationId: user.organizationId,
        messageId,
        fileName: file.name,
        fileUrl,
        fileSize: buffer.byteLength,
        fileType: file.type,
        uploadedBy: session.user.id,
      },
    })

    // Mark message as having attachments
    await prisma.message.update({
      where: { id: messageId },
      data: { messageType: "ATTACHMENT" },
    })

    return NextResponse.json({ attachment }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error uploading attachment:", error)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}

async function getSession(request: NextRequest) {
  return { user: { id: "user-id-from-token" } }
}
