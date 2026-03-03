import type { NextRequest } from "next/server"
import { prisma } from "@/lib/db"
import { getRequestContext, createErrorResponse, createSuccessResponse } from "@/lib/api-helpers"
import { hasAnyRole } from "@/lib/auth"
import { initializeBenefits } from "@/lib/campus-partner/benefits"
import { sendEmail } from "@/lib/email-service"

export async function GET(request: NextRequest) {
  try {
    const { session, organizationId } = await getRequestContext(request)

    if (!hasAnyRole(session, ["ADMIN"])) {
      return createErrorResponse("Unauthorized", 403)
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get("status")

    const applications = await prisma.campusPartner.findMany({
      where: {
        organizationId,
        ...(status && { status: status as any }),
      },
      orderBy: { appliedAt: "desc" },
      select: {
        id: true,
        institutionName: true,
        institutionType: true,
        contactPersonName: true,
        email: true,
        phone: true,
        country: true,
        state: true,
        plan: true,
        pricingZone: true,
        annualPrice: true,
        status: true,
        appliedAt: true,
        reviewedAt: true,
        isTrial: true,
      },
    })

    return createSuccessResponse({ applications })
  } catch (error) {
    console.error("[v0] Get applications error:", error)
    return createErrorResponse("Failed to get applications", 500)
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, organizationId } = await getRequestContext(request)

    if (!hasAnyRole(session, ["ADMIN"])) {
      return createErrorResponse("Unauthorized", 403)
    }

    const body = await request.json()
    const { partnerId, action, rejectionReason } = body

    if (!partnerId || !action) {
      return createErrorResponse("Partner ID and action required", 400)
    }

    if (action === "reject" && !rejectionReason) {
      return createErrorResponse("Rejection reason required", 400)
    }

    const partner = await prisma.campusPartner.findUnique({
      where: { id: partnerId },
    })

    if (!partner || partner.organizationId !== organizationId) {
      return createErrorResponse("Partner not found", 404)
    }

    if (partner.status !== "PENDING") {
      return createErrorResponse("Application has already been reviewed", 400)
    }

    const updateData: any = {
      reviewedAt: new Date(),
      reviewedBy: session.email,
    }

    if (action === "approve") {
      updateData.status = "APPROVED"

      if (partner.isTrial) {
        // Start trial immediately
        updateData.status = "ACTIVE"
        updateData.trialStartDate = new Date()
        updateData.trialEndDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days
        updateData.subscriptionStartDate = new Date()
      }
    } else if (action === "reject") {
      updateData.status = "REJECTED"
      updateData.rejectionReason = rejectionReason
    }

    const updatedPartner = await prisma.campusPartner.update({
      where: { id: partnerId },
      data: updateData,
    })

    // Initialize benefits if activated
    if (updateData.status === "ACTIVE") {
      await initializeBenefits(partnerId, partner.plan)
    }

    // Get organization details
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { brandName: true },
    })

    // Send notification email
    if (action === "approve") {
      await sendEmail({
        to: partner.email,
        subject: `Campus Partner Application Approved - ${organization?.brandName}`,
        template: "application-approved",
        data: {
          institutionName: partner.institutionName,
          contactPerson: partner.contactPersonName,
          organizationName: organization?.brandName,
          plan: partner.plan,
          annualPrice: partner.annualPrice,
          isTrial: partner.isTrial,
          loginUrl: `${process.env.NEXT_PUBLIC_APP_URL}/campus-partner/login`,
        },
      })
    } else {
      await sendEmail({
        to: partner.email,
        subject: `Campus Partner Application Update - ${organization?.brandName}`,
        template: "application-rejected",
        data: {
          institutionName: partner.institutionName,
          contactPerson: partner.contactPersonName,
          organizationName: organization?.brandName,
          reason: rejectionReason,
        },
      })
    }

    return createSuccessResponse({ partner: updatedPartner })
  } catch (error) {
    console.error("[v0] Review application error:", error)
    return createErrorResponse("Failed to review application", 500)
  }
}
