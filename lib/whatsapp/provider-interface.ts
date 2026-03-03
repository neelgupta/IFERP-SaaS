/**
 * WhatsApp Provider Interface
 * 
 * Abstract interface for WhatsApp providers (Msg91, Twilio, etc.)
 * This allows switching between providers without changing application code.
 */

export interface WhatsAppProviderConfig {
  provider: "msg91" | "twilio"
  apiKey?: string
  authToken?: string
  accountSid?: string
  senderId?: string
  businessNumber?: string
}

export interface SendTemplateMessageInput {
  to: string // Phone number with country code
  templateId: string
  templateName: string
  variables?: Record<string, string>
  language?: string
}

export interface SendSessionMessageInput {
  to: string
  message: string
  mediaUrl?: string
  mediaType?: "image" | "document" | "video" | "audio"
}

export interface SendMessageResult {
  success: boolean
  messageId?: string
  providerMessageId?: string
  error?: string
  errorCode?: string
}

export interface TemplateVariable {
  name: string
  type: "text" | "image" | "document" | "video"
  example?: string
}

export interface WhatsAppTemplateInput {
  name: string
  category: "marketing" | "utility" | "authentication"
  language: string
  content: string
  headerType?: "none" | "text" | "image" | "document" | "video"
  headerContent?: string
  footerText?: string
  buttons?: Array<{
    type: "quick_reply" | "call_to_action" | "url"
    text: string
    url?: string
    phoneNumber?: string
  }>
  variables?: TemplateVariable[]
}

export interface TemplateSubmitResult {
  success: boolean
  providerTemplateId?: string
  status: "pending" | "approved" | "rejected"
  error?: string
}

export interface TemplateStatus {
  providerTemplateId: string
  status: "pending" | "approved" | "rejected"
  rejectionReason?: string
}

export interface WebhookPayload {
  provider: "msg91" | "twilio"
  eventType: "message_status" | "incoming_message"
  messageId?: string
  providerMessageId?: string
  status?: "sent" | "delivered" | "read" | "failed"
  errorMessage?: string
  from?: string
  to?: string
  content?: string
  mediaUrl?: string
  timestamp: Date
  rawPayload: any
}

/**
 * Abstract WhatsApp Provider Interface
 * All provider implementations must implement this interface
 */
export interface IWhatsAppProvider {
  /**
   * Provider identifier
   */
  readonly providerId: "msg91" | "twilio"

  /**
   * Initialize provider with configuration
   */
  initialize(config: WhatsAppProviderConfig): void

  /**
   * Send a template message (for initiating conversations)
   */
  sendTemplateMessage(input: SendTemplateMessageInput): Promise<SendMessageResult>

  /**
   * Send a session message (within 24-hour window)
   */
  sendSessionMessage(input: SendSessionMessageInput): Promise<SendMessageResult>

  /**
   * Submit a new template for approval
   */
  submitTemplate(input: WhatsAppTemplateInput): Promise<TemplateSubmitResult>

  /**
   * Fetch all templates from provider
   */
  getTemplates?(): Promise<{
    success: boolean
    templates: Array<{
      name: string
      category: string
      language: string
      status: string
      content?: string
      providerTemplateId?: string
    }>
    error?: string
  }>

  /**
   * Get template status from provider
   */
  getTemplateStatus(providerTemplateId: string): Promise<TemplateStatus>

  /**
   * Parse incoming webhook payload
   */
  parseWebhook(payload: any, headers: Record<string, string>): WebhookPayload | null

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(payload: any, signature: string, secret: string): boolean

  /**
   * Test connection with provider
   */
  testConnection(): Promise<{ success: boolean; error?: string }>
}
