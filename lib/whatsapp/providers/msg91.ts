// Msg91 WhatsApp Provider Implementation
// Based on https://docs.msg91.com/whatsapp

import type {
  IWhatsAppProvider,
  SendMessageRequest,
  SendMessageResponse,
  TemplateSubmitRequest,
  TemplateSubmitResponse,
} from '../types'

interface Msg91Config {
  apiKey: string
  senderId: string // Integrated number ID from Msg91
}

export class Msg91Provider implements IWhatsAppProvider {
  private apiKey: string
  private senderId: string
  private baseUrl = 'https://control.msg91.com/api/v5'

  constructor(config: Msg91Config) {
    this.apiKey = config.apiKey
    // Msg91 expects integrated_number without + prefix
    this.senderId = config.senderId.replace(/^\+/, '')
  }

  private async makeRequest(endpoint: string, body: Record<string, any>): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`
    console.log("[v0] Msg91 makeRequest:", url)
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'authkey': this.apiKey,
      },
      body: JSON.stringify(body),
    })

    const text = await response.text()
    console.log("[v0] Msg91 response status:", response.status, "body:", text.substring(0, 500))
    
    try {
      return JSON.parse(text)
    } catch {
      // Non-JSON response (e.g., HTML error page)
      if (!response.ok) {
        throw new Error(`Msg91 API error (${response.status}): ${text.substring(0, 200)}`)
      }
      return { type: 'success', message: text }
    }
  }

  async sendTemplateMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
    try {
      // Format phone number (remove + if present, ensure country code)
      const phoneNumber = request.to.replace(/^\+/, '')

      // Build the request body for Msg91 "Send WhatsApp Template" API
      // Msg91 expects a "payload" wrapper with template details
      const templatePayload: Record<string, any> = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'template',
        template: {
          name: request.templateId,
          language: {
            code: 'en',
            policy: 'deterministic',
          },
          components: [],
        },
      }

      // Add template variables if provided
      if (request.templateVariables && Object.keys(request.templateVariables).length > 0) {
        const parameters = Object.values(request.templateVariables).map((value) => ({
          type: 'text',
          text: String(value),
        }))

        templatePayload.template.components.push({
          type: 'body',
          parameters,
        })
      }

      const body: Record<string, any> = {
        integrated_number: this.senderId,
        content_type: 'template',
        payload: templatePayload,
      }

      console.log("[v0] Msg91 sendTemplateMessage body:", JSON.stringify(body))
      const response = await this.makeRequest('/whatsapp/whatsapp-outbound-message/', body)
      console.log("[v0] Msg91 sendTemplateMessage response:", JSON.stringify(response))

      if (response.type === 'success' || response.message === 'Sent successfully' || !response.hasError) {
        // Extract messageId from all possible MSG91 response fields
        const messageId = response.data?.id
          || response.data?.requestId
          || response.data?.request_id
          || response.data?.messageId
          || response.data?.message_id
          || response.request_id
          || response.requestId
          || response.messageId
          || response.message_id
          || response.id
          || response.msgId
          || null
        console.log("[v0] Msg91 extracted messageId:", messageId)
        return {
          success: true,
          messageId,
        }
      }

      return {
        success: false,
        error: response.message || JSON.stringify(response.errors) || 'Failed to send template message',
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }
    }
  }

  async sendSessionMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
    try {
      const phoneNumber = request.to.replace(/^\+/, '')

      // Msg91 "Send Message (once Session Started)" API
      // POST https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/
      // Params: integrated_number, recipient_number, content_type, text
      const body: Record<string, any> = {
        integrated_number: this.senderId,
        recipient_number: phoneNumber,
        content_type: request.mediaUrl ? 'image' : 'text',
      }

      if (request.mediaUrl) {
        body.media_url = request.mediaUrl
        body.caption = request.content || ''
      } else {
        body.text = request.content
      }

      const response = await this.makeRequest('/whatsapp/whatsapp-outbound-message/', body)
      console.log("[v0] Msg91 sendSessionMessage response:", JSON.stringify(response))

      if (response.type === 'success' || response.message === 'Sent successfully' || !response.hasError) {
        // Extract messageId from all possible MSG91 response fields
        const messageId = response.data?.id
          || response.data?.requestId
          || response.data?.request_id
          || response.data?.messageId
          || response.data?.message_id
          || response.request_id
          || response.requestId
          || response.messageId
          || response.message_id
          || response.id
          || response.msgId
          || null
        console.log("[v0] Msg91 extracted session messageId:", messageId)
        return {
          success: true,
          messageId,
        }
      }

      return {
        success: false,
        error: response.message || JSON.stringify(response.errors) || 'Failed to send session message',
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }
    }
  }

  async submitTemplate(request: TemplateSubmitRequest): Promise<TemplateSubmitResponse> {
    try {
      // Build components array based on template structure
      const components: Array<Record<string, any>> = []

      // Add HEADER component if present
      if (request.headerType && request.headerType !== 'none') {
        const headerComponent: Record<string, any> = {
          type: 'HEADER',
        }

        if (request.headerType === 'text') {
          headerComponent.format = 'TEXT'
          headerComponent.text = request.headerContent || ''
          // Add example if there are variables in header
          if (request.headerContent?.includes('{{')) {
            headerComponent.example = {
              header_text: [request.sampleValues?.header || 'Sample Header']
            }
          }
        } else if (request.headerType === 'image') {
          headerComponent.format = 'IMAGE'
          headerComponent.example = {
            header_handle: [request.headerMediaUrl || 'https://example.com/image.jpg']
          }
        } else if (request.headerType === 'video') {
          headerComponent.format = 'VIDEO'
          headerComponent.example = {
            header_handle: [request.headerMediaUrl || 'https://example.com/video.mp4']
          }
        } else if (request.headerType === 'document') {
          headerComponent.format = 'DOCUMENT'
          headerComponent.example = {
            header_handle: [request.headerMediaUrl || 'https://example.com/doc.pdf']
          }
        } else if (request.headerType === 'location') {
          headerComponent.format = 'LOCATION'
        }

        components.push(headerComponent)
      }

      // Add BODY component (required)
      const bodyComponent: Record<string, any> = {
        type: 'BODY',
        text: request.content,
      }

      // Add example values for body variables (required by Meta/Msg91)
      if (request.variables && request.variables.length > 0) {
        // Generate realistic sample values based on variable position
        const defaultSamples: Record<number, string> = {
          0: "John",
          1: "12345",
          2: "2026-02-10",
          3: "Conference",
          4: "https://example.com",
        }
        const sampleBodyValues = request.variables.map((v: any, i: number) => {
          // Priority: explicit sample > variable sampleValue > realistic default
          const explicit = Array.isArray(request.sampleValues?.body) ? request.sampleValues.body[i] : undefined
          return explicit || (typeof v === 'object' ? v.sampleValue : undefined) || defaultSamples[i] || `Value${i + 1}`
        })
        bodyComponent.example = {
          body_text: [sampleBodyValues]
        }
      }

      components.push(bodyComponent)

      // Add FOOTER component if present
      if (request.footerText) {
        components.push({
          type: 'FOOTER',
          text: request.footerText,
        })
      }

      // Add BUTTONS component if present
      if (request.buttons && request.buttons.length > 0) {
        const buttonComponents = request.buttons.map((button, index) => {
          if (button.type === 'quick_reply') {
            return {
              type: 'QUICK_REPLY',
              text: button.text,
            }
          } else if (button.type === 'url') {
            const urlButton: Record<string, any> = {
              type: 'URL',
              text: button.text,
              url: button.url || '',
            }
            // If URL has variable like {{1}}, add example
            if (button.url?.includes('{{')) {
              urlButton.example = [request.sampleValues?.buttonUrl || 'https://example.com/path']
            }
            return urlButton
          } else if (button.type === 'call_to_action' && button.phoneNumber) {
            return {
              type: 'PHONE_NUMBER',
              text: button.text,
              phone_number: button.phoneNumber,
            }
          }
          return null
        }).filter(Boolean)

        if (buttonComponents.length > 0) {
          components.push({
            type: 'BUTTONS',
            buttons: buttonComponents,
          })
        }
      }

      const body: Record<string, any> = {
        integrated_number: this.senderId,
        name: request.name,
        language: request.language || 'en',
        category: request.category.toUpperCase(),
        components,
      }

      // Add TTL if specified (for utility/authentication templates)
      if (request.ttl && request.ttl > 0) {
        body.messageSendTtlSeconds = request.ttl
      }

      console.log("[v0] Msg91 template create request body:", JSON.stringify(body, null, 2))
      const response = await this.makeRequest('/whatsapp/template/create', body)
      console.log("[v0] Msg91 template create response:", JSON.stringify(response))

      if (response.type === 'success') {
        return {
          success: true,
          providerTemplateId: response.data?.id || request.name,
          status: 'pending',
        }
      }

      return {
        success: false,
        error: response.message || 'Failed to submit template',
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }
    }
  }

  async getTemplateStatus(providerTemplateId: string): Promise<{ status: string; rejectionReason?: string }> {
    try {
      // Msg91 template status check
      const response = await fetch(`${this.baseUrl}/whatsapp/template/status?id=${providerTemplateId}`, {
        method: 'GET',
        headers: {
          'authkey': this.apiKey,
        },
      })

      const data = await response.json()

      if (data.type === 'success' && data.data) {
        const statusMap: Record<string, string> = {
          'APPROVED': 'approved',
          'PENDING': 'pending',
          'REJECTED': 'rejected',
        }

        return {
          status: statusMap[data.data.status] || 'pending',
          rejectionReason: data.data.rejection_reason,
        }
      }

      return { status: 'pending' }
    } catch (error) {
      return { status: 'pending' }
    }
  }

  verifyWebhook(signature: string, payload: string): boolean {
    // Msg91 webhook verification
    // They typically use a shared secret for verification
    // Implementation depends on Msg91's webhook signature method
    // For now, return true - implement proper verification based on Msg91 docs
    return true
  }

  async getLogs(params: {
    startDate: string
    endDate: string
    status?: string
    phoneNumber?: string
    templateName?: string
    page?: number
    limit?: number
  }): Promise<{
    success: boolean
    logs: Array<{
      id: string
      phoneNumber: string
      templateName: string
      status: 'sent' | 'delivered' | 'read' | 'failed' | 'pending'
      sentAt: string
      deliveredAt?: string
      readAt?: string
      failureReason?: string
      messageType: 'template' | 'session'
    }>
    total: number
    page: number
    limit: number
    error?: string
  }> {
    try {
      const body: Record<string, any> = {
        start_date: params.startDate,
        end_date: params.endDate,
        page: params.page || 1,
        limit: params.limit || 50,
      }

      if (params.status) {
        body.status = params.status
      }

      if (params.phoneNumber) {
        body.mobile = params.phoneNumber.replace(/^\+/, '')
      }

      if (params.templateName) {
        body.template_name = params.templateName
      }

      const response = await this.makeRequest('/whatsapp/logs', body)

      if (response.type === 'success' && response.data) {
        const logs = (response.data.logs || []).map((log: any) => ({
          id: log.id || log.request_id,
          phoneNumber: log.mobile || log.to,
          templateName: log.template_name || log.template || '',
          status: this.mapLogStatus(log.status),
          sentAt: log.sent_time || log.created_at,
          deliveredAt: log.delivered_time,
          readAt: log.read_time,
          failureReason: log.error_message || log.failure_reason,
          messageType: log.content_type === 'template' ? 'template' : 'session',
        }))

        return {
          success: true,
          logs,
          total: response.data.total || logs.length,
          page: params.page || 1,
          limit: params.limit || 50,
        }
      }

      return {
        success: false,
        logs: [],
        total: 0,
        page: params.page || 1,
        limit: params.limit || 50,
        error: response.message || 'Failed to fetch logs',
      }
    } catch (error) {
      return {
        success: false,
        logs: [],
        total: 0,
        page: params.page || 1,
        limit: params.limit || 50,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }
    }
  }

  async getTemplates(): Promise<{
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
  }> {
    try {
      const cleanNumber = this.senderId.replace(/^\+/, '')
      const url = `https://control.msg91.com/api/v5/whatsapp/get-template-client/${cleanNumber}`
      console.log("[v0] Msg91 getTemplates URL:", url)
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
          'authkey': this.apiKey,
        },
      })

      const data = await response.json()
      console.log("[v0] Msg91 getTemplates response:", JSON.stringify(data).substring(0, 500))

      // Msg91 may return { data: [...] } or { templates: [...] } or an array directly
      const templateList = Array.isArray(data) ? data 
        : Array.isArray(data.data) ? data.data 
        : Array.isArray(data.templates) ? data.templates 
        : []

      const statusMap: Record<string, string> = {
        'APPROVED': 'approved',
        'PENDING': 'pending',
        'REJECTED': 'rejected',
        'ENABLED': 'approved',
        'DISABLED': 'rejected',
        'approved': 'approved',
        'pending': 'pending',
        'rejected': 'rejected',
      }

      const templates = templateList.map((t: any) => {
        // Extract body text from components if available
        let bodyContent = t.body || t.content || ''
        if (t.components && Array.isArray(t.components)) {
          const bodyComponent = t.components.find((c: any) => c.type === 'BODY' || c.type === 'body')
          if (bodyComponent) {
            bodyContent = bodyComponent.text || bodyContent
          }
        }

        return {
          name: t.name || t.template_name || '',
          category: (t.category || 'marketing').toLowerCase(),
          language: t.language || t.lang || 'en',
          status: statusMap[t.status] || statusMap[t.template_status] || 'pending',
          content: bodyContent,
          providerTemplateId: t.id || t.template_id || '',
        }
      })

      return { success: true, templates }
    } catch (error) {
      console.error("[v0] Msg91 getTemplates error:", error)
      return {
        success: false,
        templates: [],
        error: error instanceof Error ? error.message : 'Failed to fetch templates',
      }
    }
  }

  private mapLogStatus(status: string): 'sent' | 'delivered' | 'read' | 'failed' | 'pending' {
    const statusMap: Record<string, 'sent' | 'delivered' | 'read' | 'failed' | 'pending'> = {
      'sent': 'sent',
      'SENT': 'sent',
      'delivered': 'delivered',
      'DELIVERED': 'delivered',
      'read': 'read',
      'READ': 'read',
      'failed': 'failed',
      'FAILED': 'failed',
      'pending': 'pending',
      'PENDING': 'pending',
      'queued': 'pending',
      'QUEUED': 'pending',
    }
    return statusMap[status] || 'pending'
  }
}

// Factory function to create Msg91 provider
export function createMsg91Provider(apiKey: string, senderId: string): Msg91Provider {
  return new Msg91Provider({ apiKey, senderId })
}
