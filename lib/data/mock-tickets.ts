import type { SupportTicket, TicketMessage } from "@/lib/types/support"

export const MOCK_TICKETS: SupportTicket[] = [
  {
    id: "ticket_1",
    organizationId: "default-org-id",
    organizationName: "IFERP",
    userId: "user_admin_iferp",
    userEmail: "admin@iferp.org",
    subject: "Unable to upload conference proceedings",
    description:
      'We are getting an error when trying to upload the final proceedings PDF. The error message says "File size exceeds limit".',
    category: "TECHNICAL",
    priority: "HIGH",
    status: "IN_PROGRESS",
    assignedTo: "superadmin@platform.com",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "ticket_2",
    organizationId: "org-stanford",
    organizationName: "Stanford University",
    userId: "user_stanford",
    userEmail: "admin@stanford.edu",
    subject: "Question about upgrading to Professional plan",
    description:
      "Our trial is ending soon. Can you help us understand the pricing for the Professional plan with 3 additional admin users?",
    category: "BILLING",
    priority: "NORMAL",
    status: "OPEN",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "ticket_3",
    organizationId: "org-ieee",
    organizationName: "IEEE",
    userId: "user_ieee",
    userEmail: "contact@ieee.org",
    subject: "Feature request: Bulk reviewer assignment",
    description:
      "It would be very helpful if we could assign multiple papers to a reviewer at once instead of one by one.",
    category: "FEATURE_REQUEST",
    priority: "NORMAL",
    status: "RESOLVED",
    assignedTo: "superadmin@platform.com",
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

export const MOCK_TICKET_MESSAGES: TicketMessage[] = [
  {
    id: "msg_1",
    ticketId: "ticket_1",
    userEmail: "admin@iferp.org",
    message:
      'We are getting an error when trying to upload the final proceedings PDF. The error message says "File size exceeds limit".',
    isInternalNote: false,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "msg_2",
    ticketId: "ticket_1",
    userEmail: "superadmin@platform.com",
    message: "Thank you for reaching out. What is the size of the PDF you are trying to upload?",
    isInternalNote: false,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString(),
  },
  {
    id: "msg_3",
    ticketId: "ticket_1",
    userEmail: "admin@iferp.org",
    message: "The PDF is 125 MB. It contains all the papers from the conference.",
    isInternalNote: false,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "msg_4",
    ticketId: "ticket_1",
    userEmail: "superadmin@platform.com",
    message:
      "Note to self: Need to increase storage limit for this org. Their Professional plan allows 50GB but proceedings upload has 100MB limit.",
    isInternalNote: true,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString(),
  },
]
