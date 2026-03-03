import { neonSql } from "@/lib/db"

export async function subscribeToModule(organizationId: string, moduleId: string, price: number) {
  if (!neonSql) throw new Error("Database not configured")

  // Add to subscribedModules array
  await neonSql`
    UPDATE organizations 
    SET subscribed_modules = array_append(COALESCE(subscribed_modules, ARRAY[]::text[]), ${moduleId})
    WHERE id = ${organizationId}
  `

  // Create subscription record
  await neonSql`
    INSERT INTO module_subscriptions (organization_id, module_id, status, activated_at, monthly_price)
    VALUES (${organizationId}, ${moduleId}, 'ACTIVE', NOW(), ${price})
  `

  return { success: true }
}

export async function suspendModule(organizationId: string, moduleId: string, reason?: string) {
  if (!neonSql) throw new Error("Database not configured")

  const orgs = await neonSql`
    SELECT subscribed_modules, suspended_modules 
    FROM organizations 
    WHERE id = ${organizationId}
  `

  if (orgs.length === 0) throw new Error("Organization not found")
  const org = orgs[0]

  // Calculate 90-day deletion date
  const deleteAt = new Date()
  deleteAt.setDate(deleteAt.getDate() + 90)

  // Build suspended module entry
  const suspendedEntry = JSON.stringify({
    moduleId,
    suspendedAt: new Date().toISOString(),
    deleteAt: deleteAt.toISOString(),
    reason: reason || null,
  })

  // Update organization: remove from active, add to suspended
  await neonSql`
    UPDATE organizations 
    SET 
      subscribed_modules = array_remove(COALESCE(subscribed_modules, ARRAY[]::text[]), ${moduleId}),
      suspended_modules = COALESCE(suspended_modules, '[]'::jsonb) || ${suspendedEntry}::jsonb
    WHERE id = ${organizationId}
  `

  // Update subscription status
  await neonSql`
    UPDATE module_subscriptions 
    SET 
      status = 'SUSPENDED',
      suspended_at = NOW(),
      deletion_scheduled_at = ${deleteAt.toISOString()}
    WHERE organization_id = ${organizationId} AND module_id = ${moduleId}
  `

  return { success: true, deleteAt }
}

export async function resumeModule(organizationId: string, moduleId: string) {
  if (!neonSql) throw new Error("Database not configured")

  const orgs = await neonSql`
    SELECT subscribed_modules, suspended_modules 
    FROM organizations 
    WHERE id = ${organizationId}
  `

  if (orgs.length === 0) throw new Error("Organization not found")

  // Remove from suspended_modules JSON array and add back to subscribed_modules
  await neonSql`
    UPDATE organizations 
    SET 
      subscribed_modules = array_append(COALESCE(subscribed_modules, ARRAY[]::text[]), ${moduleId}),
      suspended_modules = (
        SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
        FROM jsonb_array_elements(COALESCE(suspended_modules, '[]'::jsonb)) elem
        WHERE elem->>'moduleId' != ${moduleId}
      )
    WHERE id = ${organizationId}
  `

  // Update subscription status
  await neonSql`
    UPDATE module_subscriptions 
    SET 
      status = 'ACTIVE',
      activated_at = NOW(),
      suspended_at = NULL,
      deletion_scheduled_at = NULL
    WHERE organization_id = ${organizationId} AND module_id = ${moduleId}
  `

  return { success: true }
}

export async function deleteModuleData(organizationId: string, moduleId: string) {
  if (!neonSql) throw new Error("Database not configured")

  // Update subscription status to cancelled
  await neonSql`
    UPDATE module_subscriptions 
    SET 
      status = 'CANCELLED',
      cancelled_at = NOW()
    WHERE organization_id = ${organizationId} AND module_id = ${moduleId}
  `

  return { success: true }
}
