// WhatsApp Provider Types

export type WhatsAppProvider = 'msg91' | 'twilio'
export type WhatsAppRegion = 'india' | 'international'

export interface WhatsAppConfig {
  id: string
  organizationId: string
  provider: WhatsAppProvider
  region: WhatsAppRegion
  apiKey?: string
  authToken?: string
  accountSid?: string
  senderId?: string
  businessNumber?: string
  webhookSecret?: string
  webhookUrl?: string
  isActive: boolean
  isVerified: boolean
  lastVerifiedAt?: Date
}

export interface WhatsAppTemplate {
  id: string
  organizationId: string
  name: string
  content: string
  variables: string[]
  category: 'marketing' | 'utility' | 'authentication'
  language: string
  providerTemplateId?: string
  providerStatus: 'draft' | 'pending' | 'approved' | 'rejected'
  rejectionReason?: string
  isActive: boolean
}

export interface WhatsAppContact {
  id: string
  organizationId: string
  name?: string
  realPhoneNumber: string
  maskedPhoneNumber: string
  phoneNumberHash: string
  email?: string
  tags: string[]
  metadata: Record<string, any>
  isOptedIn: boolean
}

export interface WhatsAppMessage {
  id: string
  conversationId: string
  templateId?: string
  direction: 'inbound' | 'outbound'
  messageType: 'text' | 'image' | 'document' | 'video' | 'audio' | 'template'
  content?: string
  mediaUrl?: string
  mediaType?: string
  providerMessageId?: string
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed'
  errorMessage?: string
  sentAt?: Date
  deliveredAt?: Date
  readAt?: Date
  sentById?: string
}

export interface SendMessageRequest {
  to: string // Phone number
  templateId?: string
  templateVariables?: Record<string, string>
  content?: string
  mediaUrl?: string
  mediaType?: string
}

export interface SendMessageResponse {
  success: boolean
  messageId?: string
  error?: string
}

export interface TemplateVariable {
  name: string
  sampleValue?: string
}

export interface TemplateButton {
  type: 'quick_reply' | 'url' | 'call_to_action'
  text: string
  url?: string
  phoneNumber?: string
}

export interface TemplateSampleValues {
  header?: string
  body?: string[]
  buttonUrl?: string
}

export interface TemplateSubmitRequest {
  name: string
  content: string
  variables: TemplateVariable[]
  category: 'marketing' | 'utility' | 'authentication'
  language: string
  // Header options
  headerType?: 'none' | 'text' | 'image' | 'video' | 'document' | 'location'
  headerContent?: string
  headerMediaUrl?: string
  // Footer
  footerText?: string
  // Buttons
  buttons?: TemplateButton[]
  // TTL for authentication/utility templates
  ttl?: number
  // Sample values for Meta approval
  sampleValues?: TemplateSampleValues
}

export interface TemplateSubmitResponse {
  success: boolean
  providerTemplateId?: string
  status?: string
  error?: string
}

export interface IWhatsAppProvider {
  sendTemplateMessage(request: SendMessageRequest): Promise<SendMessageResponse>
  sendSessionMessage(request: SendMessageRequest): Promise<SendMessageResponse>
  submitTemplate(request: TemplateSubmitRequest): Promise<TemplateSubmitResponse>
  getTemplateStatus(providerTemplateId: string): Promise<{ status: string; rejectionReason?: string }>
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
  verifyWebhook(signature: string, payload: string): boolean
}
