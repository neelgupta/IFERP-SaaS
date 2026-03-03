import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { put } from "@vercel/blob"

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Upload API: Checking session...")
    const session = await getSession()
    console.log("[v0] Upload API: Session result =", session ? `User: ${session.email}` : "null")
    if (!session) {
      return NextResponse.json({ error: "Unauthorized - Please log in to upload files" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const fileType = formData.get("fileType") as string

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate file size (50MB max)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds 50MB limit" }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/x-rar-compressed",
    ]

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 })
    }

    // Upload to Vercel Blob storage
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
    const pathname = `submissions/${timestamp}-${sanitizedName}`
    
    const blob = await put(pathname, file, {
      access: "public",
      contentType: file.type,
    })

    console.log("[v0] File uploaded to Blob:", blob.url)

    return NextResponse.json({
      url: blob.url,
      fileName: file.name,
      fileType,
      fileSize: file.size,
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 })
  }
}
