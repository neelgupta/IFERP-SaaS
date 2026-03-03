/**
 * Zoho CRM sync hooks - fire-and-forget functions called from API routes
 * All functions are non-blocking and log results to external_sync_logs
 */

import { sql } from "@/lib/db"
import { getZohoConfig, upsertLead, upsertDeal, createTask, type ZohoConfig } from "@/lib/zoho-crm"

// ---------- Sync Log Helper ----------

async function logSync(
  organizationId: string,
  action: string,
  module: string,
  status: "success" | "failed",
  details: Record<string, any>,
) {
  try {
    // Check if sync_logs table exists with this structure, if not use metadata approach
    await sql`
      INSERT INTO external_data_sources (
        "organizationId", name, type, description, "connectionConfig",
        "authType", "authStatus", "isActive", metadata
      )
      SELECT
        ${organizationId},
        ${"sync_log_" + Date.now()},
        'zoho_crm_log',
        ${`${action} - ${module} - ${status}`},
        ${JSON.stringify(details)}::jsonb,
        'none',
        ${status},
        false,
        ${JSON.stringify({ action, module, timestamp: new Date().toISOString(), ...details })}::jsonb
      WHERE NOT EXISTS (
        SELECT 1 FROM external_data_sources
        WHERE "organizationId" = ${organizationId}
          AND type = 'zoho_crm_log'
          AND "createdAt" > NOW() - INTERVAL '1 second'
      )
    `
  } catch (err) {
    // Non-critical - log failure shouldn't break sync
    console.error("Failed to write sync log:", err)
  }
}

// ---------- Sync Functions ----------

/**
 * Sync user to Zoho CRM as a Lead
 * Called when: user signs up, user updates profile
 */
export async function syncUserToZoho(
  organizationId: string,
  user: {
    email: string
    firstName: string
    lastName: string
    phone?: string
    country?: string
    affiliation?: string
  },
) {
  // Fire and forget - don't await in calling code
  _syncUserToZoho(organizationId, user).catch((err) => {
    console.error("[zoho-sync] syncUserToZoho failed:", err)
  })
}

async function _syncUserToZoho(
  organizationId: string,
  user: {
    email: string
    firstName: string
    lastName: string
    phone?: string
    country?: string
    affiliation?: string
  },
) {
  const config = await getZohoConfig(organizationId)
  if (!config || !config.isActive || !config.syncModules.leads) return

  const result = await upsertLead(config, {
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    country: user.country,
    company: user.affiliation,
    source: "Conference Platform",
  })

  await logSync(organizationId, "upsert", "Leads", result.success ? "success" : "failed", {
    email: user.email,
    zohoId: result.id,
    error: result.error,
  })
}

/**
 * Sync paper submission to Zoho CRM as a Deal
 * Called when: paper submitted, paper status changes
 */
export async function syncSubmissionToZoho(
  organizationId: string,
  submission: {
    id: string
    title: string
    status: string
    authorEmail: string
    authorName: string
    conferenceName?: string
  },
) {
  _syncSubmissionToZoho(organizationId, submission).catch((err) => {
    console.error("[zoho-sync] syncSubmissionToZoho failed:", err)
  })
}

async function _syncSubmissionToZoho(
  organizationId: string,
  submission: {
    id: string
    title: string
    status: string
    authorEmail: string
    authorName: string
    conferenceName?: string
  },
) {
  const config = await getZohoConfig(organizationId)
  if (!config || !config.isActive || !config.syncModules.deals) return

  // Map CMS status to Zoho Deal stages
  const stageMap: Record<string, string> = {
    SUBMITTED: "Qualification",
    UNDER_REVIEW: "Needs Analysis",
    REVISION_REQUIRED: "Value Proposition",
    ACCEPTED: "Closed Won",
    REJECTED: "Closed Lost",
    PUBLISHED: "Closed Won",
  }

  const stage = stageMap[submission.status] || "Qualification"

  // Also upsert the author as a lead
  if (config.syncModules.leads) {
    const nameParts = submission.authorName.split(" ")
    await upsertLead(config, {
      email: submission.authorEmail,
      firstName: nameParts[0] || submission.authorName,
      lastName: nameParts.slice(1).join(" ") || submission.authorName,
      source: "Paper Submission",
    })
  }

  const closingDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const result = await upsertDeal(config, {
    dealName: `Paper: ${submission.title} (${submission.id.slice(0, 8)})`,
    stage,
    type: "Paper Submission",
    conferenceName: submission.conferenceName,
    closingDate,
    description: `Paper ID: ${submission.id}\nAuthor: ${submission.authorName} (${submission.authorEmail})\nStatus: ${submission.status}`,
  })

  await logSync(organizationId, "upsert", "Deals", result.success ? "success" : "failed", {
    submissionId: submission.id,
    title: submission.title,
    status: submission.status,
    zohoId: result.id,
    error: result.error,
  })
}

/**
 * Sync registration to Zoho CRM as a Deal
 * Called when: registration created, payment completed
 */
export async function syncRegistrationToZoho(
  organizationId: string,
  registration: {
    id: string
    fullName: string
    email: string
    phone?: string
    country?: string
    affiliation?: string
    conferenceName?: string
    categoryName?: string
    amount?: number
    currency?: string
    paymentStatus: string // "PENDING" | "COMPLETED" | "FAILED"
  },
) {
  _syncRegistrationToZoho(organizationId, registration).catch((err) => {
    console.error("[zoho-sync] syncRegistrationToZoho failed:", err)
  })
}

async function _syncRegistrationToZoho(
  organizationId: string,
  registration: {
    id: string
    fullName: string
    email: string
    phone?: string
    country?: string
    affiliation?: string
    conferenceName?: string
    categoryName?: string
    amount?: number
    currency?: string
    paymentStatus: string
  },
) {
  const config = await getZohoConfig(organizationId)
  if (!config || !config.isActive || !config.syncModules.deals) return

  // Upsert the user as a lead first
  if (config.syncModules.leads) {
    const nameParts = registration.fullName.split(" ")
    await upsertLead(config, {
      email: registration.email,
      firstName: nameParts[0] || registration.fullName,
      lastName: nameParts.slice(1).join(" ") || registration.fullName,
      phone: registration.phone,
      country: registration.country,
      company: registration.affiliation,
      source: "Conference Registration",
    })
  }

  // Map payment status to deal stage
  const stageMap: Record<string, string> = {
    PENDING: "Needs Analysis",
    COMPLETED: "Closed Won",
    FAILED: "Value Proposition",
  }
  const stage = stageMap[registration.paymentStatus] || "Needs Analysis"

  const closingDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const result = await upsertDeal(config, {
    dealName: `Reg: ${registration.fullName} - ${registration.conferenceName || "Conference"} (${registration.id.slice(0, 8)})`,
    stage,
    amount: registration.amount,
    currency: registration.currency,
    type: "Conference Registration",
    conferenceName: registration.conferenceName,
    closingDate,
    description: `Registration ID: ${registration.id}\nCategory: ${registration.categoryName || "N/A"}\nPayment: ${registration.paymentStatus}\nEmail: ${registration.email}`,
  })

  await logSync(organizationId, "upsert", "Deals", result.success ? "success" : "failed", {
    registrationId: registration.id,
    fullName: registration.fullName,
    paymentStatus: registration.paymentStatus,
    zohoId: result.id,
    error: result.error,
  })
}

/**
 * Sync payment result (success or failure) to Zoho CRM
 * Called when: CCAvenue callback, PayPal capture
 */
export async function syncPaymentResultToZoho(
  organizationId: string,
  data: {
    registrationId: string
    email: string
    fullName: string
    status: "SUCCESS" | "FAILED"
    amount: number
    currency: string
    transactionId?: string
    paymentMethod: string
    failureReason?: string
  },
) {
  _syncPaymentResultToZoho(organizationId, data).catch((err) => {
    console.error("[zoho-sync] syncPaymentResultToZoho failed:", err)
  })
}

async function _syncPaymentResultToZoho(
  organizationId: string,
  data: {
    registrationId: string
    email: string
    fullName: string
    status: "SUCCESS" | "FAILED"
    amount: number
    currency: string
    transactionId?: string
    paymentMethod: string
    failureReason?: string
  },
) {
  const config = await getZohoConfig(organizationId)
  if (!config || !config.isActive) return

  // Update Deal stage based on payment result
  if (config.syncModules.deals) {
    const stage = data.status === "SUCCESS" ? "Closed Won" : "Value Proposition"
    const closingDate = new Date().toISOString().split("T")[0]

    await upsertDeal(config, {
      dealName: `Reg: ${data.fullName} - (${data.registrationId.slice(0, 8)})`,
      stage,
      amount: data.amount,
      currency: data.currency,
      closingDate,
      description: `Payment ${data.status}: ${data.paymentMethod}\nTransaction: ${data.transactionId || "N/A"}\n${data.failureReason ? "Reason: " + data.failureReason : ""}`,
    })
  }

  // On failure, create a follow-up task for sales
  if (data.status === "FAILED" && config.syncModules.tasks) {
    const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
    await createTask(config, {
      subject: `Payment failed: ${data.fullName} (${data.paymentMethod})`,
      description: `Registration ID: ${data.registrationId}\nEmail: ${data.email}\nAmount: ${data.currency} ${data.amount}\nMethod: ${data.paymentMethod}\nReason: ${data.failureReason || "Unknown"}\n\nAction: Contact user to retry or send PayPal link.`,
      dueDate,
      priority: "High",
    })
  }

  await logSync(organizationId, "payment_sync", "Deals", "success", {
    registrationId: data.registrationId,
    paymentStatus: data.status,
    paymentMethod: data.paymentMethod,
  })
}

/**
 * Sync submission status change to Zoho CRM
 * Called when: admin bulk accept/reject submissions
 */
export async function syncSubmissionStatusToZoho(
  organizationId: string,
  data: {
    submissionId: string
    title: string
    newStatus: string
  },
) {
  // Re-use syncSubmissionToZoho with updated status
  syncSubmissionToZoho(organizationId, {
    id: data.submissionId,
    title: data.title,
    status: data.newStatus,
    authorEmail: "",
    authorName: "",
  })
}

/**
 * Create a follow-up task when payment fails
 * Called when: CCAvenue/PayPal payment fails
 */
export async function syncPaymentFailedToZoho(
  organizationId: string,
  data: {
    registrationId: string
    fullName: string
    email: string
    phone?: string
    conferenceName?: string
    amount?: number
    currency?: string
    dealId?: string
  },
) {
  _syncPaymentFailedToZoho(organizationId, data).catch((err) => {
    console.error("[zoho-sync] syncPaymentFailedToZoho failed:", err)
  })
}

async function _syncPaymentFailedToZoho(
  organizationId: string,
  data: {
    registrationId: string
    fullName: string
    email: string
    phone?: string
    conferenceName?: string
    amount?: number
    currency?: string
    dealId?: string
  },
) {
  const config = await getZohoConfig(organizationId)
  if (!config || !config.isActive || !config.syncModules.tasks) return

  const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const result = await createTask(config, {
    subject: `Follow up: Payment failed for ${data.fullName}`,
    description: [
      `Registration ID: ${data.registrationId}`,
      `Name: ${data.fullName}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || "N/A"}`,
      `Conference: ${data.conferenceName || "N/A"}`,
      `Amount: ${data.currency || ""} ${data.amount || "N/A"}`,
      `Action: Contact the registrant to complete payment or send PayPal link.`,
    ].join("\n"),
    dueDate,
    priority: "High",
    relatedDealId: data.dealId,
  })

  await logSync(organizationId, "create", "Tasks", result.success ? "success" : "failed", {
    registrationId: data.registrationId,
    fullName: data.fullName,
    zohoTaskId: result.id,
    error: result.error,
  })
}
