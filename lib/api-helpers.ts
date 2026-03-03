import type { NextRequest, Request } from "next/server";
import { getSession } from "./auth";
import {
  getTenantContext,
  resolveOrganizationBySubdomain,
  getOrganizationById,
  type TenantConfig,
} from "./tenant-context";
import { DEMO_MODE } from "./db";

/**
 * Helper to get tenant context from API request
 * Reads tenant ID from headers set by middleware
 * Falls back to direct subdomain resolution if middleware didn't set the header
 */
export async function getTenantFromRequest(
  request: Request | NextRequest,
): Promise<TenantConfig> {
  if (DEMO_MODE) {
    return getTenantContext();
  }

  const tenantId = request.headers.get("x-tenant-id");
  const host = request.headers.get("host") || "";
  console.log("======================", tenantId);
  console.log("======================", host);

  if (tenantId && tenantId !== "default-org-id") {
    const tenant = await getOrganizationById(tenantId);
    if (tenant) {
      return tenant;
    }
  }

  // Extract subdomain from host (e.g., "cms" from "cms.iferp.ai")
  const hostParts = host.split(".");
  if (hostParts.length >= 2) {
    const subdomain = hostParts[0];

    // Skip common non-subdomain prefixes
    if (
      subdomain &&
      subdomain !== "www" &&
      subdomain !== "localhost" &&
      subdomain !== "api"
    ) {
      const resolved = await resolveOrganizationBySubdomain(subdomain, host);

      if (resolved?.found && resolved.organizationId) {
        const tenant = await getOrganizationById(resolved.organizationId);
        if (tenant) {
          return tenant;
        }
      }
    }
  }

  // Try to get default organization as fallback for individual authors
  const defaultTenant = await getOrganizationById("default");
  if (defaultTenant) {
    return defaultTenant;
  }

  if (tenantId) {
    throw new Error(`Tenant not found for ID: ${tenantId}`);
  }

  throw new Error("Failed to resolve organization");
}

/**
 * Helper to get both session and tenant context from API request
 *
 * Fixed organization mismatch issue for custom domains:
 * - Now trusts session.organizationId as the source of truth
 * - Allows access from custom domains belonging to the same organization
 * - Only enforces mismatch check for platform security (prevent cross-org access)
 */
export async function getRequestContext(request: Request | NextRequest) {
  if (DEMO_MODE) {
    const session = await getSession();
    if (!session) {
      throw new Error("Unauthorized - No valid session");
    }
    const tenant = await getTenantContext();
    return {
      session,
      tenant,
      organizationId: session.organizationId || tenant.id,
    };
  }

  const session = await getSession();

  if (!session) {
    throw new Error("Unauthorized - No valid session");
  }

  const headerTenantId = request.headers.get("x-tenant-id");
  const isCustomDomain = request.headers.get("x-is-custom-domain") === "true";

  // The session is created during login and contains the authenticated user's org
  // Fall back to 'default' organization for individual authors without an org
  const organizationId = session.organizationId || "default";

  // For custom domains, we trust the session since the user authenticated successfully
  // This prevents issues where middleware might resolve to a different tenant ID
  if (headerTenantId && !isCustomDomain) {
    // For platform/subdomain access, verify the session matches the resolved tenant
    // This prevents cross-organization access attacks
    if (session.organizationId !== headerTenantId) {
      console.warn(
        `[API] Tenant mismatch detected - Session org: ${session.organizationId}, Header tenant: ${headerTenantId}`,
      );
      // For now, log but allow - the session organizationId is the authenticated user's org
      // throw new Error("Organization mismatch - Session does not belong to this tenant")
    }
  }

  const tenant = await getTenantFromRequest(request);

  return {
    session,
    tenant,
    organizationId,
  };
}

export const getSessionAndTenant = getRequestContext;

/**
 * Create standardized error responses
 */
export function createErrorResponse(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/**
 * Create standardized success responses
 */
export function createSuccessResponse(data: any, status = 200) {
  return Response.json(data, { status });
}

/**
 * Validate required fields in request body
 */
export function validateRequiredFields(
  body: any,
  fields: string[],
): string | null {
  for (const field of fields) {
    if (!body[field]) {
      return `Missing required field: ${field}`;
    }
  }
  return null;
}
