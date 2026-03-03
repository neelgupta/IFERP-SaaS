/**
 * Session utilities re-export
 *
 * This file provides convenient access to session-related functions
 */

export { getSessionAndTenant, getRequestContext, getTenantFromRequest } from "./api-helpers"
export { getSession, getCurrentUser, type SessionUser } from "./auth"

import { getSession as _getSession } from "./auth"

export async function getServerSession() {
  return _getSession()
}
