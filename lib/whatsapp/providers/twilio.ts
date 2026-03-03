// Twilio WhatsApp Provider Implementation
// Based on Twilio WhatsApp API

import type {
  IWhatsAppProvider,
  SendMessageRequest,
  SendMessageResponse,
  TemplateSubmitRequest,
  TemplateSubmitResponse,
} from '../types'

interface TwilioConfig {
  accountSid: string
  authToken: string
  fromNumber: string // WhatsApp number in format: whatsapp:+1234567890
}

export class TwilioProvider implements IWhatsAppProvider {
  private accountSid: string
  private authToken: string
  private fromNumber: string
  private baseUrl: string

  constructor(config: TwilioConfig) {
    this.accountSid = config.accountSid
    this.authToken = config.authToken
    this.fromNumber = config.fromNumber.startsWith('whatsapp:')
      ? config.fromNumber
      : `whatsapp:${config.fromNumber}`
    this.baseUrl = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}`
  }

  private getAuthHeader(): string {
    const credentials = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64')
    return `Basic ${credentials}`
  }

  private async makeRequest(endpoint: string, body: URLSearchParams): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': this.getAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    })

    const data = await response.json()
    return { ...data, httpStatus: response.status }
  }

  async sendTemplateMessage(request: SendMessageRequest): Promise<SendMessageResponse> {
    try {
      // Format phone number for WhatsApp
      const toNumber = request.to.startsWith('whatsapp:')
        ? request.to
        : `whatsapp:${request.to.startsWith('+') ? request.to : '+' + request.to}`

      const body = new URLSearchParams()
      body.append('From', this.fromNumber)
      body.append('To', toNumber)

      // For Twilio, templates are Content Templates
      if (request.templateId) {
        body.append('ContentSid', request.templateId)
        
        // Add template variables if provided
        if (request.templateVariables && Object.keys(request.templateVariables).length > 0) {
          body.append('ContentVariables', JSON.stringify(request.templateVariables))
        }
      } else if (request.content) {
        body.append('Body', request.content)
      }

      const response = await this.makeRequest('/Messages.json', body)

      if (response.sid) {
        return {
          success: true,
          messageId: response.sid,
        }
      }

      return {
        success: false,
        error: response.message || 'Failed to send template message',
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
      const toNumber = request.to.startsWith('whatsapp:')
        ? request.to
        : `whatsapp:${request.to.startsWith('+') ? request.to : '+' + request.to}`

      const body = new URLSearchParams()
      body.append('From', this.fromNumber)
      body.append('To', toNumber)

      if (request.content) {
        body.append('Body', request.content)
      }

      if (request.mediaUrl) {
        body.append('MediaUrl', request.mediaUrl)
      }

      const response = await this.makeRequest('/Messages.json', body)

      if (response.sid) {
        return {
          success: true,
          messageId: response.sid,
        }
      }

      return {
        success: false,
        error: response.message || 'Failed to send session message',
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
      // Twilio Content Templates are created via the Content API
      const response = await fetch('https://content.twilio.com/v1/Content', {
        method: 'POST',
        headers: {
          'Authorization': this.getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          friendly_name: request.name,
          language: request.language || 'en',
          variables: request.variables.reduce((acc, v, i) => {
            acc[String(i + 1)] = v
            return acc
          }, {} as Record<string, string>),
          types: {
            'twilio/text': {
              body: request.content,
            },
          },
        }),
      })

      const data = await response.json()

      if (data.sid) {
        return {
          success: true,
          providerTemplateId: data.sid,
          status: 'pending',
        }
      }

      return {
        success: false,
        error: data.message || 'Failed to submit template',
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
      const response = await fetch(`https://content.twilio.com/v1/Content/${providerTemplateId}/ApprovalRequests`, {
        method: 'GET',
        headers: {
          'Authorization': this.getAuthHeader(),
        },
      })

      const data = await response.json()

      if (data.whatsapp) {
        const statusMap: Record<string, string> = {
          'approved': 'approved',
          'pending': 'pending',
          'rejected': 'rejected',
        }

        return {
          status: statusMap[data.whatsapp.status] || 'pending',
          rejectionReason: data.whatsapp.rejection_reason,
        }
      }

      return { status: 'pending' }
    } catch (error) {
      return { status: 'pending' }
    }
  }

  verifyWebhook(signature: string, payload: string): boolean {
    // Twilio webhook verification using X-Twilio-Signature header
    // This requires the webhook URL and comparing HMAC-SHA1 signatures
    // For production, implement proper Twilio signature validation
    // https://www.twilio.com/docs/usage/security#validating-requests
    return true
  }
}

// Factory function to create Twilio provider
export function createTwilioProvider(accountSid: string, authToken: string, fromNumber: string): TwilioProvider {
  return new TwilioProvider({ accountSid, authToken, fromNumber })
}
