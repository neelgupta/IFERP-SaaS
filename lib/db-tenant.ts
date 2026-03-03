import type { PrismaClient } from "@prisma/client"

/**
 * Tenant-aware database client wrapper
 * Automatically filters all queries by organizationId to ensure data isolation
 */

export interface TenantContext {
  organizationId: string
  userId?: string
}

/**
 * Creates a tenant-scoped Prisma client that automatically filters queries
 * by organizationId to prevent cross-tenant data leaks
 */
export function createTenantClient(prisma: PrismaClient, context: TenantContext) {
  const { organizationId } = context

  return {
    // User operations
    user: {
      findMany: (args?: any) =>
        prisma.user.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.user.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.user.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.user.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.user.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      delete: (args: any) =>
        prisma.user.delete({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.user.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Conference operations
    conference: {
      findMany: (args?: any) =>
        prisma.conference.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.conference.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.conference.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.conference.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.conference.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      delete: (args: any) =>
        prisma.conference.delete({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.conference.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Submission operations
    submission: {
      findMany: (args?: any) =>
        prisma.submission.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.submission.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.submission.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.submission.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.submission.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      delete: (args: any) =>
        prisma.submission.delete({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.submission.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Review operations
    review: {
      findMany: (args?: any) =>
        prisma.review.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.review.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.review.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.review.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.review.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      delete: (args: any) =>
        prisma.review.delete({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.review.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Payment operations
    payment: {
      findMany: (args?: any) =>
        prisma.payment.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.payment.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.payment.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.payment.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.payment.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.payment.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Certificate operations
    certificate: {
      findMany: (args?: any) =>
        prisma.certificate.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.certificate.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      findFirst: (args?: any) =>
        prisma.certificate.findFirst({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      create: (args: any) =>
        prisma.certificate.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.certificate.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.certificate.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Notification operations
    notification: {
      findMany: (args?: any) =>
        prisma.notification.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.notification.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      create: (args: any) =>
        prisma.notification.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      update: (args: any) =>
        prisma.notification.update({
          ...args,
          where: { ...args.where, organizationId },
        }),
      deleteMany: (args?: any) =>
        prisma.notification.deleteMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      count: (args?: any) =>
        prisma.notification.count({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Session operations (also needs org filter)
    session: {
      findMany: (args?: any) =>
        prisma.session.findMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
      findUnique: (args: any) =>
        prisma.session.findUnique({
          ...args,
          where: { ...args.where, organizationId },
        }),
      create: (args: any) =>
        prisma.session.create({
          ...args,
          data: { ...args.data, organizationId },
        }),
      delete: (args: any) =>
        prisma.session.delete({
          ...args,
          where: { ...args.where, organizationId },
        }),
      deleteMany: (args?: any) =>
        prisma.session.deleteMany({
          ...args,
          where: { ...args?.where, organizationId },
        }),
    },

    // Add other models as needed (ReviewerProfile, AuthorProfile, etc.)
  }
}

/**
 * Helper to get tenant context from request headers (set by middleware)
 */
export function getTenantContextFromHeaders(headers: Headers): TenantContext {
  const organizationId = headers.get("x-tenant-id")

  if (!organizationId) {
    throw new Error("Tenant context not found. Ensure middleware is properly configured.")
  }

  return { organizationId }
}

/**
 * Demo mode tenant client - returns mock data
 */
export function createDemoTenantClient() {
  // In demo mode, return a client that works with mock data
  // This allows the app to function without a real database
  return {
    // Return empty arrays or mock data
    user: { findMany: async () => [], findUnique: async () => null },
    conference: { findMany: async () => [], findUnique: async () => null },
    submission: { findMany: async () => [], findUnique: async () => null },
    review: { findMany: async () => [], findUnique: async () => null },
    payment: { findMany: async () => [], findUnique: async () => null },
    certificate: { findMany: async () => [], findUnique: async () => null },
    notification: { findMany: async () => [], findUnique: async () => null },
    session: { findMany: async () => [], findUnique: async () => null },
  }
}
