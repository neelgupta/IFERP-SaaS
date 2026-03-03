// Mock data storage for messaging settings in demo mode
interface MessagingSettingsData {
  emailProvider: string
  fromEmail: string
  fromName: string
  replyToEmail: string
  sendgridApiKey: string
  enableContactDetection: boolean
  blockOnViolation: boolean
  notifyAdminOnViolation: boolean
  retentionDays: string
  enableAuditLogging: boolean
  enableDataMasking: boolean
}

// In-memory storage for demo mode
const settingsStore: Record<string, MessagingSettingsData> = {}

const defaultSettings: MessagingSettingsData = {
  emailProvider: "sendgrid",
  fromEmail: "noreply@iferp.org",
  fromName: "IFERP Conference Team",
  replyToEmail: "support@iferp.org",
  sendgridApiKey: "",
  enableContactDetection: true,
  blockOnViolation: true,
  notifyAdminOnViolation: true,
  retentionDays: "365",
  enableAuditLogging: true,
  enableDataMasking: true,
}

export function getMessagingSettings(tenantId: string): MessagingSettingsData {
  if (!settingsStore[tenantId]) {
    settingsStore[tenantId] = { ...defaultSettings }
  }
  return settingsStore[tenantId]
}

export function updateMessagingSettings(
  tenantId: string,
  settings: Partial<MessagingSettingsData>,
): MessagingSettingsData {
  if (!settingsStore[tenantId]) {
    settingsStore[tenantId] = { ...defaultSettings }
  }
  settingsStore[tenantId] = { ...settingsStore[tenantId], ...settings }
  return settingsStore[tenantId]
}

export type { MessagingSettingsData }
