import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"
import type { AuthorProfileData } from "@/lib/types/author-profile"
import { validateAuthorProfileConditional } from "@/lib/validations/author-profile"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user basic info (use session.id directly - getSession returns user data at top level)
    const userResult = await sql`
      SELECT 
        id, email, "firstName", "lastName", role, affiliation, "organizationId",
        salutation, phone, "phoneCountryCode", "whatsappNumber", "whatsappCountryCode",
        "sameWhatsappAsPhone", country, "userType"
      FROM "User"
      WHERE id = ${session.id}
    `

    if (userResult.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = userResult[0]

    // Get author profile if exists
    const profileResult = await sql`
      SELECT *
      FROM "AuthorProfile"
      WHERE "userId" = ${session.id}
    `

    const authorProfile = profileResult.length > 0 ? profileResult[0] : null

    // Combine user and author profile data
    const profileData: AuthorProfileData = {
      // Personal Info
      salutation: user.salutation || "",
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      country: user.country || "",
      phone: user.phone || "",
      phoneCountryCode: user.phoneCountryCode || "",
      whatsappNumber: user.whatsappNumber || "",
      whatsappCountryCode: user.whatsappCountryCode || "",
      sameWhatsappAsPhone: user.sameWhatsappAsPhone || false,
      userType: user.userType || null,
      affiliation: user.affiliation || "",

      // Student fields
      course: authorProfile?.course || "",
      department: authorProfile?.department || "",
      university: authorProfile?.university || "",
      institution: authorProfile?.institution || "",
      courseStatus: authorProfile?.courseStatus || null,
      expectedCompletionYear: authorProfile?.expectedCompletionYear || null,
      completionYear: authorProfile?.completionYear || null,
      additionalDegrees: authorProfile?.additionalDegrees || [],

      // Professional fields
      totalYearsExperience: authorProfile?.totalYearsExperience || null,
      currentOrganization: authorProfile?.currentOrganization || "",
      currentDepartment: authorProfile?.currentDepartment || "",
      designation: authorProfile?.designation || "",
      workCountry: authorProfile?.workCountry || "",
      workState: authorProfile?.workState || "",
      currentJobExperience: authorProfile?.currentJobExperience || null,
      workHistory: authorProfile?.workHistory || [],

      // Research
      researchAreas: authorProfile?.researchAreas || [],

      // Academic Profiles
      orcid: authorProfile?.orcid || "",
      googleScholarUrl: authorProfile?.googleScholarUrl || "",
    }

    return NextResponse.json(profileData)
  } catch (error) {
    console.error("Error fetching author profile:", error)
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession()
    if (!session?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rawData = await request.json()
    
    // Server-side validation
    const validation = validateAuthorProfileConditional(rawData)
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: "Validation failed", 
          details: validation.errors 
        }, 
        { status: 400 }
      )
    }
    
    const data: AuthorProfileData = validation.data as AuthorProfileData

    // Update User table with basic info
    await sql`
      UPDATE "User"
      SET
        salutation = ${data.salutation || null},
        "firstName" = ${data.firstName},
        "lastName" = ${data.lastName},
        country = ${data.country || null},
        phone = ${data.phone || null},
        "phoneCountryCode" = ${data.phoneCountryCode || null},
        "whatsappNumber" = ${data.whatsappNumber || null},
        "whatsappCountryCode" = ${data.whatsappCountryCode || null},
        "sameWhatsappAsPhone" = ${data.sameWhatsappAsPhone || false},
        "userType" = ${data.userType || null},
        affiliation = ${data.affiliation || null},
        "updatedAt" = NOW()
      WHERE id = ${session.id}
    `

    // Check if author profile exists
    const existingProfile = await sql`
      SELECT id FROM "AuthorProfile" WHERE "userId" = ${session.id}
    `

    if (existingProfile.length > 0) {
      // Update existing author profile
      await sql`
        UPDATE "AuthorProfile"
        SET
          course = ${data.course || null},
          department = ${data.department || null},
          university = ${data.university || null},
          institution = ${data.institution || null},
          "courseStatus" = ${data.courseStatus || null},
          "expectedCompletionYear" = ${data.expectedCompletionYear || null},
          "completionYear" = ${data.completionYear || null},
          "additionalDegrees" = ${JSON.stringify(data.additionalDegrees || [])},
          "totalYearsExperience" = ${data.totalYearsExperience || null},
          "currentOrganization" = ${data.currentOrganization || null},
          "currentDepartment" = ${data.currentDepartment || null},
          designation = ${data.designation || null},
          "workCountry" = ${data.workCountry || null},
          "workState" = ${data.workState || null},
          "currentJobExperience" = ${data.currentJobExperience || null},
          "workHistory" = ${JSON.stringify(data.workHistory || [])},
          "researchAreas" = ${JSON.stringify(data.researchAreas || [])},
          orcid = ${data.orcid || null},
          "googleScholarUrl" = ${data.googleScholarUrl || null},
          "updatedAt" = NOW()
        WHERE "userId" = ${session.id}
      `
    } else {
      // Create new author profile
      const profileId = `ap_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
      
      // Get organization ID from user
      const userOrg = await sql`
        SELECT "organizationId" FROM "User" WHERE id = ${session.id}
      `
      const organizationId = userOrg[0]?.organizationId

      await sql`
        INSERT INTO "AuthorProfile" (
          id, "userId", "organizationId",
          course, department, university, institution,
          "courseStatus", "expectedCompletionYear", "completionYear", "additionalDegrees",
          "totalYearsExperience", "currentOrganization", "currentDepartment", designation,
          "workCountry", "workState", "currentJobExperience", "workHistory",
          "researchAreas", orcid, "googleScholarUrl", "createdAt", "updatedAt"
        ) VALUES (
          ${profileId}, ${session.id}, ${organizationId},
          ${data.course || null}, ${data.department || null}, ${data.university || null}, ${data.institution || null},
          ${data.courseStatus || null}, ${data.expectedCompletionYear || null}, ${data.completionYear || null}, ${JSON.stringify(data.additionalDegrees || [])},
          ${data.totalYearsExperience || null}, ${data.currentOrganization || null}, ${data.currentDepartment || null}, ${data.designation || null},
          ${data.workCountry || null}, ${data.workState || null}, ${data.currentJobExperience || null}, ${JSON.stringify(data.workHistory || [])},
          ${JSON.stringify(data.researchAreas || [])}, ${data.orcid || null}, ${data.googleScholarUrl || null}, NOW(), NOW()
        )
      `
    }

    return NextResponse.json({ success: true, message: "Profile updated successfully" })
  } catch (error) {
    console.error("Error updating author profile:", error)
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    )
  }
}
