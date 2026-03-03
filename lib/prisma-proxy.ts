/**
 * Lightweight Prisma-compatible ORM proxy for Neon serverless.
 * Translates Prisma-style calls (findUnique, findMany, create, update, etc.)
 * into raw SQL against the Neon sql tagged template client.
 *
 * This allows 100+ files using prisma.model.method() to work without changes.
 */

import type { NeonQueryFunction } from "@neondatabase/serverless"

// Map camelCase Prisma model names to actual PostgreSQL table names
const MODEL_TO_TABLE: Record<string, string> = {
  addOn: "AddOn",
  addOnPurchase: "AddOnPurchase",
  authorProfile: "AuthorProfile",
  certificate: "Certificate",
  coAuthorOTP: "CoAuthorOTP",
  coAuthorSession: "CoAuthorSession",
  conference: "Conference",
  conferencePass: "ConferencePass",
  customDomain: "CustomDomain",
  domainVerificationLog: "DomainVerificationLog",
  emailTemplate: "EmailTemplate",
  facultyProfile: "FacultyProfile",
  featureFlag: "FeatureFlag",
  invoice: "Invoice",
  messagingAttachment: "MessagingAttachment",
  messagingAuditLog: "MessagingAuditLog",
  messagingContactViolation: "MessagingContactViolation",
  messagingMessage: "MessagingMessage",
  messagingSettings: "MessagingSettings",
  messagingThread: "MessagingThread",
  moduleSubscription: "ModuleSubscription",
  notification: "Notification",
  oTPCode: "OTPCode",
  otpCode: "OTPCode",
  organization: "Organization",
  organizationEmailSettings: "OrganizationEmailSettings",
  paperIdCounter: "PaperIdCounter",
  payment: "Payment",
  paymentGatewayConfig: "PaymentGatewayConfig",
  platformConfig: "PlatformConfig",
  rateLimit: "RateLimit",
  registration: "Registration",
  registrationCategory: "RegistrationCategory",
  registrationParticipant: "RegistrationParticipant",
  review: "Review",
  reviewer: "Reviewer",
  reviewerInvitation: "UserInvitation",
  salesTeamMember: "SalesTeamMember",
  session: "Session",
  studentProfile: "StudentProfile",
  submission: "Submission",
  submissionAuthor: "SubmissionAuthor",
  submissionDraft: "SubmissionDraft",
  submissionLead: "SubmissionLead",
  taxConfig: "TaxConfig",
  user: "User",
  userGroup: "UserGroup",
  userInvitation: "UserInvitation",
  userSession: "UserSession",
  whatsAppAuditLog: "WhatsAppAuditLog",
  whatsAppBroadcast: "WhatsAppBroadcast",
  whatsAppBroadcastRecipient: "WhatsAppBroadcastRecipient",
  whatsAppConfig: "WhatsAppConfig",
  whatsAppContact: "WhatsAppContact",
  whatsAppConversation: "WhatsAppConversation",
  whatsAppMessage: "WhatsAppMessage",
  whatsAppTemplate: "WhatsAppTemplate",
  // Snake_case table names
  auditLog: "audit_logs",
  cronSchedule: "cron_schedules",
  dataSourceSegment: "data_source_segments",
  deletionRequest: "deletion_requests",
  externalDataSource: "external_data_sources",
  externalSyncLog: "external_sync_logs",
  kbArticle: "kb_articles",
  kbCategory: "kb_categories",
  loginHistory: "login_history",
  messagingAuditLogSnake: "messaging_audit_logs",
  newsletterBouncDetail: "newsletter_bounce_details",
  newsletterCampaignClone: "newsletter_campaign_clones",
  newsletterCampaignGroup: "newsletter_campaign_groups",
  newsletterCampaignStat: "newsletter_campaign_stats",
  newsletterCampaign: "newsletter_campaigns",
  newsletterDeviceStat: "newsletter_device_stats",
  newsletterEvent: "newsletter_events",
  newsletterFeedback: "newsletter_feedback",
  newsletterGeoStat: "newsletter_geo_stats",
  newsletterGroup: "newsletter_groups",
  newsletterLinkClick: "newsletter_link_clicks",
  newsletterLinkStat: "newsletter_link_stats",
  newsletterSettings: "newsletter_settings",
  newsletterSubscriberEngagement: "newsletter_subscriber_engagement",
  newsletterTemplate: "newsletter_templates",
  newsletterUnsubscribeReason: "newsletter_unsubscribe_reasons",
  orgHealthMetric: "org_health_metrics",
  organizationEmailConfig: "organization_email_configs",
  organizationEmailSetting: "organization_email_settings",
  permissionDefinition: "permission_definitions",
  platformAlert: "platform_alerts",
  supportTicketMessage: "support_ticket_messages",
  supportTicket: "support_tickets",
  syncJob: "sync_jobs",
  syncedContact: "synced_contacts",
  teamPermission: "team_permissions",
  // Aliases used in code that map to messaging tables
  message: "MessagingMessage",
  messageConversation: "MessagingThread",
  messageConversationParticipant: "SalesTeamMember",
  messageRead: "MessagingMessage",
  messageAttachment: "MessagingAttachment",
  messageAuditLog: "MessagingAuditLog",
  // Campus partner
  campusPartner: "UserGroup",
  // Track (not a real table, conferences have tracks as jsonb)
  track: "Conference",
  // Exchange rate tables (may not exist yet)
  exchangeRateConfig: "Organization",
  exchangeRate: "Organization",
}

// Quote identifier for Postgres
function qi(name: string): string {
  return `"${name.replace(/"/g, '""')}"`
}

// Build WHERE clause from Prisma-style where object
function buildWhere(where: any, params: any[], depth = 0): string {
  if (!where || Object.keys(where).length === 0) return ""

  const conditions: string[] = []

  for (const [key, value] of Object.entries(where)) {
    if (key === "AND") {
      const andArr = Array.isArray(value) ? value : [value]
      const sub = andArr.map((w: any) => buildWhere(w, params, depth + 1)).filter(Boolean)
      if (sub.length) conditions.push(`(${sub.join(" AND ")})`)
      continue
    }
    if (key === "OR") {
      const orArr = Array.isArray(value) ? value : [value]
      const sub = orArr.map((w: any) => buildWhere(w, params, depth + 1)).filter(Boolean)
      if (sub.length) conditions.push(`(${sub.join(" OR ")})`)
      continue
    }
    if (key === "NOT") {
      const notWhere = buildWhere(value, params, depth + 1)
      if (notWhere) conditions.push(`NOT (${notWhere})`)
      continue
    }

    if (value === null || value === undefined) {
      conditions.push(`${qi(key)} IS NULL`)
    } else if (typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
      // Prisma operators: { in, notIn, contains, startsWith, endsWith, gt, gte, lt, lte, not, equals, mode }
      for (const [op, opVal] of Object.entries(value as any)) {
        switch (op) {
          case "equals":
            params.push(opVal)
            conditions.push(`${qi(key)} = $${params.length}`)
            break
          case "not":
            if (opVal === null) {
              conditions.push(`${qi(key)} IS NOT NULL`)
            } else {
              params.push(opVal)
              conditions.push(`${qi(key)} != $${params.length}`)
            }
            break
          case "in":
            if (Array.isArray(opVal) && opVal.length > 0) {
              const placeholders = opVal.map((v: any) => { params.push(v); return `$${params.length}` })
              conditions.push(`${qi(key)} IN (${placeholders.join(", ")})`)
            } else {
              conditions.push("FALSE")
            }
            break
          case "notIn":
            if (Array.isArray(opVal) && opVal.length > 0) {
              const placeholders = opVal.map((v: any) => { params.push(v); return `$${params.length}` })
              conditions.push(`${qi(key)} NOT IN (${placeholders.join(", ")})`)
            }
            break
          case "contains":
            params.push(`%${opVal}%`)
            // Check if case insensitive mode
            if ((value as any).mode === "insensitive") {
              conditions.push(`${qi(key)} ILIKE $${params.length}`)
            } else {
              conditions.push(`${qi(key)} LIKE $${params.length}`)
            }
            break
          case "startsWith":
            params.push(`${opVal}%`)
            conditions.push(`${qi(key)} LIKE $${params.length}`)
            break
          case "endsWith":
            params.push(`%${opVal}`)
            conditions.push(`${qi(key)} LIKE $${params.length}`)
            break
          case "gt":
            params.push(opVal)
            conditions.push(`${qi(key)} > $${params.length}`)
            break
          case "gte":
            params.push(opVal)
            conditions.push(`${qi(key)} >= $${params.length}`)
            break
          case "lt":
            params.push(opVal)
            conditions.push(`${qi(key)} < $${params.length}`)
            break
          case "lte":
            params.push(opVal)
            conditions.push(`${qi(key)} <= $${params.length}`)
            break
          case "mode":
            // Handled in "contains" branch
            break
          case "has":
            params.push(opVal)
            conditions.push(`${qi(key)} @> ARRAY[$${params.length}]`)
            break
          default:
            // Unknown operator, treat as equals
            params.push(opVal)
            conditions.push(`${qi(key)} = $${params.length}`)
        }
      }
    } else {
      params.push(value)
      conditions.push(`${qi(key)} = $${params.length}`)
    }
  }

  return conditions.join(" AND ")
}

// Build SELECT columns from Prisma `select` option
function buildSelect(select: any): string {
  if (!select) return "*"
  const cols = Object.entries(select)
    .filter(([, v]) => v === true)
    .map(([k]) => qi(k))
  return cols.length > 0 ? cols.join(", ") : "*"
}

// Build ORDER BY from Prisma `orderBy`
function buildOrderBy(orderBy: any): string {
  if (!orderBy) return ""
  const clauses: string[] = []

  const items = Array.isArray(orderBy) ? orderBy : [orderBy]
  for (const item of items) {
    for (const [key, dir] of Object.entries(item)) {
      clauses.push(`${qi(key)} ${(dir as string).toUpperCase()}`)
    }
  }

  return clauses.length > 0 ? ` ORDER BY ${clauses.join(", ")}` : ""
}

// Execute a raw query with parameter binding
async function rawQuery(client: NeonQueryFunction<false, false>, queryStr: string, params: any[]): Promise<any[]> {
  if (params.length === 0) {
    return client(queryStr) as Promise<any[]>
  }
  return client(queryStr, params) as Promise<any[]>
}

// Build the model proxy methods
function createModelProxy(getClient: () => NeonQueryFunction<false, false> | null, tableName: string) {
  function getClientOrThrow() {
    const client = getClient()
    if (!client) throw new Error("Database not configured")
    return client
  }

  return {
    async findUnique(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const selectClause = buildSelect(args.select)
      const whereClause = buildWhere(args.where, params)
      const query = `SELECT ${selectClause} FROM ${qi(tableName)} WHERE ${whereClause} LIMIT 1`
      const rows = await rawQuery(client, query, params)
      return rows[0] || null
    },

    async findFirst(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const selectClause = buildSelect(args.select)
      const whereClause = buildWhere(args.where, params)
      const orderClause = buildOrderBy(args.orderBy)
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""
      const query = `SELECT ${selectClause} FROM ${qi(tableName)}${whereStr}${orderClause} LIMIT 1`
      const rows = await rawQuery(client, query, params)
      return rows[0] || null
    },

    async findMany(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const selectClause = buildSelect(args.select)
      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const orderClause = buildOrderBy(args.orderBy)
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""

      let limitStr = ""
      if (args.take !== undefined) {
        params.push(args.take)
        limitStr = ` LIMIT $${params.length}`
      }
      let offsetStr = ""
      if (args.skip !== undefined) {
        params.push(args.skip)
        offsetStr = ` OFFSET $${params.length}`
      }

      const query = `SELECT ${selectClause} FROM ${qi(tableName)}${whereStr}${orderClause}${limitStr}${offsetStr}`
      return rawQuery(client, query, params)
    },

    async create(args: any = {}) {
      const client = getClientOrThrow()
      const data = args.data || {}
      const keys = Object.keys(data)
      if (keys.length === 0) {
        const rows = await rawQuery(client, `INSERT INTO ${qi(tableName)} DEFAULT VALUES RETURNING *`, [])
        return rows[0]
      }

      const params: any[] = []
      const cols = keys.map(k => qi(k)).join(", ")
      const vals = keys.map(k => {
        const v = data[k]
        // Handle JSON/JSONB - serialize objects/arrays
        if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date)) {
          params.push(JSON.stringify(v))
        } else {
          params.push(v)
        }
        return `$${params.length}`
      }).join(", ")

      const selectClause = args.select ? buildSelect(args.select) : "*"
      const query = `INSERT INTO ${qi(tableName)} (${cols}) VALUES (${vals}) RETURNING ${selectClause}`
      const rows = await rawQuery(client, query, params)
      return rows[0]
    },

    async createMany(args: any = {}) {
      const client = getClientOrThrow()
      const dataArr = args.data || []
      if (dataArr.length === 0) return { count: 0 }

      const keys = Object.keys(dataArr[0])
      const cols = keys.map(k => qi(k)).join(", ")
      const params: any[] = []
      const valueRows = dataArr.map((row: any) => {
        const vals = keys.map(k => {
          const v = row[k]
          if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date)) {
            params.push(JSON.stringify(v))
          } else {
            params.push(v)
          }
          return `$${params.length}`
        }).join(", ")
        return `(${vals})`
      }).join(", ")

      const query = `INSERT INTO ${qi(tableName)} (${cols}) VALUES ${valueRows}`
      await rawQuery(client, query, params)
      return { count: dataArr.length }
    },

    async update(args: any = {}) {
      const client = getClientOrThrow()
      const data = args.data || {}
      const params: any[] = []

      const setClauses = Object.entries(data).map(([k, v]) => {
        if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v)) {
          // Check for Prisma increment/decrement
          const obj = v as any
          if (obj.increment !== undefined) {
            params.push(obj.increment)
            return `${qi(k)} = ${qi(k)} + $${params.length}`
          }
          if (obj.decrement !== undefined) {
            params.push(obj.decrement)
            return `${qi(k)} = ${qi(k)} - $${params.length}`
          }
          if (obj.set !== undefined) {
            if (obj.set !== null && typeof obj.set === "object" && !(obj.set instanceof Date)) {
              params.push(JSON.stringify(obj.set))
            } else {
              params.push(obj.set)
            }
            return `${qi(k)} = $${params.length}`
          }
          // Regular JSON object
          params.push(JSON.stringify(v))
          return `${qi(k)} = $${params.length}`
        }
        if (Array.isArray(v)) {
          params.push(JSON.stringify(v))
          return `${qi(k)} = $${params.length}`
        }
        params.push(v)
        return `${qi(k)} = $${params.length}`
      })

      const whereClause = buildWhere(args.where, params)
      const selectClause = args.select ? buildSelect(args.select) : "*"
      const query = `UPDATE ${qi(tableName)} SET ${setClauses.join(", ")} WHERE ${whereClause} RETURNING ${selectClause}`
      const rows = await rawQuery(client, query, params)
      return rows[0] || null
    },

    async updateMany(args: any = {}) {
      const client = getClientOrThrow()
      const data = args.data || {}
      const params: any[] = []

      const setClauses = Object.entries(data).map(([k, v]) => {
        if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date)) {
          params.push(JSON.stringify(v))
        } else {
          params.push(v)
        }
        return `${qi(k)} = $${params.length}`
      })

      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""
      const query = `UPDATE ${qi(tableName)} SET ${setClauses.join(", ")}${whereStr}`
      await rawQuery(client, query, params)
      return { count: 1 }
    },

    async delete(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const whereClause = buildWhere(args.where, params)
      const query = `DELETE FROM ${qi(tableName)} WHERE ${whereClause} RETURNING *`
      const rows = await rawQuery(client, query, params)
      return rows[0] || null
    },

    async deleteMany(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""
      const query = `DELETE FROM ${qi(tableName)}${whereStr}`
      await rawQuery(client, query, params)
      return { count: 1 }
    },

    async count(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""
      const query = `SELECT COUNT(*)::int as count FROM ${qi(tableName)}${whereStr}`
      const rows = await rawQuery(client, query, params)
      return rows[0]?.count ?? 0
    },

    async aggregate(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""

      const selectParts: string[] = []

      if (args._count) {
        if (args._count === true || args._count._all) {
          selectParts.push("COUNT(*)::int as _count_all")
        }
        for (const [field, val] of Object.entries(args._count || {})) {
          if (field !== "_all" && val === true) {
            selectParts.push(`COUNT(${qi(field)})::int as "_count_${field}"`)
          }
        }
      }
      if (args._sum) {
        for (const [field, val] of Object.entries(args._sum || {})) {
          if (val === true) {
            selectParts.push(`COALESCE(SUM(${qi(field)}), 0) as "_sum_${field}"`)
          }
        }
      }
      if (args._avg) {
        for (const [field, val] of Object.entries(args._avg || {})) {
          if (val === true) {
            selectParts.push(`AVG(${qi(field)}) as "_avg_${field}"`)
          }
        }
      }
      if (args._min) {
        for (const [field, val] of Object.entries(args._min || {})) {
          if (val === true) {
            selectParts.push(`MIN(${qi(field)}) as "_min_${field}"`)
          }
        }
      }
      if (args._max) {
        for (const [field, val] of Object.entries(args._max || {})) {
          if (val === true) {
            selectParts.push(`MAX(${qi(field)}) as "_max_${field}"`)
          }
        }
      }

      if (selectParts.length === 0) {
        selectParts.push("COUNT(*)::int as _count_all")
      }

      const query = `SELECT ${selectParts.join(", ")} FROM ${qi(tableName)}${whereStr}`
      const rows = await rawQuery(client, query, params)
      const row = rows[0] || {}

      // Restructure into Prisma aggregate format
      const result: any = {}
      if (args._count) {
        result._count = {}
        if (args._count === true || args._count._all) {
          result._count._all = row._count_all || 0
        }
        for (const field of Object.keys(args._count || {})) {
          if (field !== "_all") {
            result._count[field] = row[`_count_${field}`] || 0
          }
        }
      }
      if (args._sum) {
        result._sum = {}
        for (const field of Object.keys(args._sum || {})) {
          result._sum[field] = row[`_sum_${field}`] ?? null
        }
      }
      if (args._avg) {
        result._avg = {}
        for (const field of Object.keys(args._avg || {})) {
          result._avg[field] = row[`_avg_${field}`] ?? null
        }
      }
      if (args._min) {
        result._min = {}
        for (const field of Object.keys(args._min || {})) {
          result._min[field] = row[`_min_${field}`] ?? null
        }
      }
      if (args._max) {
        result._max = {}
        for (const field of Object.keys(args._max || {})) {
          result._max[field] = row[`_max_${field}`] ?? null
        }
      }

      return result
    },

    async groupBy(args: any = {}) {
      const client = getClientOrThrow()
      const params: any[] = []
      const whereClause = args.where ? buildWhere(args.where, params) : ""
      const whereStr = whereClause ? ` WHERE ${whereClause}` : ""

      const by = Array.isArray(args.by) ? args.by : [args.by]
      const groupCols = by.map((col: string) => qi(col)).join(", ")

      const selectParts = [...by.map((col: string) => qi(col))]

      // Count
      if (args._count) {
        if (args._count === true || args._count._all) {
          selectParts.push("COUNT(*)::int as _count")
        }
        for (const [field, val] of Object.entries(args._count || {})) {
          if (field !== "_all" && val === true) {
            selectParts.push(`COUNT(${qi(field)})::int as "_count_${field}"`)
          }
        }
      }
      // Sum
      if (args._sum) {
        for (const [field, val] of Object.entries(args._sum || {})) {
          if (val === true) {
            selectParts.push(`COALESCE(SUM(${qi(field)}), 0) as "_sum_${field}"`)
          }
        }
      }
      // Avg
      if (args._avg) {
        for (const [field, val] of Object.entries(args._avg || {})) {
          if (val === true) {
            selectParts.push(`AVG(${qi(field)}) as "_avg_${field}"`)
          }
        }
      }

      const orderClause = buildOrderBy(args.orderBy)
      let havingStr = ""

      const query = `SELECT ${selectParts.join(", ")} FROM ${qi(tableName)}${whereStr} GROUP BY ${groupCols}${havingStr}${orderClause}`
      const rows = await rawQuery(client, query, params)

      // Restructure rows to match Prisma groupBy format
      return rows.map((row: any) => {
        const result: any = {}
        for (const col of by) {
          result[col] = row[col]
        }
        if (args._count) {
          if (args._count === true || args._count._all) {
            result._count = row._count || 0
          } else {
            result._count = {}
            for (const field of Object.keys(args._count)) {
              if (field === "_all") {
                result._count._all = row._count || 0
              } else {
                result._count[field] = row[`_count_${field}`] || 0
              }
            }
          }
        }
        if (args._sum) {
          result._sum = {}
          for (const field of Object.keys(args._sum)) {
            result._sum[field] = row[`_sum_${field}`] ?? null
          }
        }
        if (args._avg) {
          result._avg = {}
          for (const field of Object.keys(args._avg)) {
            result._avg[field] = row[`_avg_${field}`] ?? null
          }
        }
        return result
      })
    },

    async upsert(args: any = {}) {
      const client = getClientOrThrow()
      // Try to find existing
      const params: any[] = []
      const whereClause = buildWhere(args.where, params)
      const findQuery = `SELECT * FROM ${qi(tableName)} WHERE ${whereClause} LIMIT 1`
      const existing = await rawQuery(client, findQuery, params)

      if (existing.length > 0) {
        // Update
        const updateData = args.update || {}
        const updateParams: any[] = []
        const setClauses = Object.entries(updateData).map(([k, v]) => {
          if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v)) {
            updateParams.push(JSON.stringify(v))
          } else {
            updateParams.push(v)
          }
          return `${qi(k)} = $${updateParams.length}`
        })
        const updateWhereClause = buildWhere(args.where, updateParams)
        const updateQuery = `UPDATE ${qi(tableName)} SET ${setClauses.join(", ")} WHERE ${updateWhereClause} RETURNING *`
        const rows = await rawQuery(client, updateQuery, updateParams)
        return rows[0]
      } else {
        // Create
        const createData = args.create || {}
        const createParams: any[] = []
        const keys = Object.keys(createData)
        const cols = keys.map(k => qi(k)).join(", ")
        const vals = keys.map(k => {
          const v = createData[k]
          if (v !== null && v !== undefined && typeof v === "object" && !(v instanceof Date)) {
            createParams.push(JSON.stringify(v))
          } else {
            createParams.push(v)
          }
          return `$${createParams.length}`
        }).join(", ")
        const insertQuery = `INSERT INTO ${qi(tableName)} (${cols}) VALUES (${vals}) RETURNING *`
        const rows = await rawQuery(client, insertQuery, createParams)
        return rows[0]
      }
    },
  }
}

// Create the full Prisma-compatible proxy
export function createPrismaProxy(getClient: () => NeonQueryFunction<false, false> | null) {
  const cache: Record<string, ReturnType<typeof createModelProxy>> = {}

  const handler: ProxyHandler<any> = {
    get(_target, prop: string) {
      // Special Prisma methods
      if (prop === "$queryRaw" || prop === "$queryRawUnsafe" ||
          prop === "$executeRaw" || prop === "$executeRawUnsafe" ||
          prop === "$disconnect" || prop === "$connect" ||
          prop === "$transaction") {
        return _target[prop]
      }

      // Model access
      if (typeof prop === "string" && !prop.startsWith("_")) {
        if (!cache[prop]) {
          const tableName = MODEL_TO_TABLE[prop]
          if (!tableName) {
            // Fallback: capitalize first letter as table name
            const fallbackTable = prop.charAt(0).toUpperCase() + prop.slice(1)
            console.warn(`[prisma-proxy] Unknown model "${prop}", trying table "${fallbackTable}"`)
            cache[prop] = createModelProxy(getClient, fallbackTable)
          } else {
            cache[prop] = createModelProxy(getClient, tableName)
          }
        }
        return cache[prop]
      }

      return _target[prop]
    },
  }

  const base = {
    $queryRaw: async (strings: TemplateStringsArray, ...values: any[]) => {
      const client = getClient()
      if (!client) throw new Error("Database not configured")
      let query = ""
      strings.forEach((str, i) => {
        query += str
        if (i < values.length) {
          query += `$${i + 1}`
        }
      })
      return client(query, values) as Promise<any[]>
    },
    $queryRawUnsafe: async (query: string, ...values: any[]) => {
      const client = getClient()
      if (!client) throw new Error("Database not configured")
      return client(query, values) as Promise<any[]>
    },
    $executeRaw: async (strings: TemplateStringsArray, ...values: any[]) => {
      const client = getClient()
      if (!client) throw new Error("Database not configured")
      let query = ""
      strings.forEach((str, i) => {
        query += str
        if (i < values.length) {
          query += `$${i + 1}`
        }
      })
      await client(query, values)
      return { count: 1 }
    },
    $executeRawUnsafe: async (query: string, ...values: any[]) => {
      const client = getClient()
      if (!client) throw new Error("Database not configured")
      await client(query, values)
      return { count: 1 }
    },
    $disconnect: async () => {},
    $connect: async () => {},
    $transaction: async (operations: any[] | ((tx: any) => Promise<any>)) => {
      if (typeof operations === "function") {
        // Interactive transaction - just run with the proxy itself
        return operations(new Proxy(base, handler))
      }
      // Sequential transaction - run all promises
      return Promise.all(operations)
    },
  }

  return new Proxy(base, handler)
}
