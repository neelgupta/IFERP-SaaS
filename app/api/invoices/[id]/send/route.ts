import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { getSession } from "@/lib/auth"

const sql = neon(process.env.DATABASE_URL!)

// POST - Send invoice via email or WhatsApp
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { method, email, whatsappNumber } = body

    if (!method || !["email", "whatsapp", "both"].includes(method)) {
      return NextResponse.json({ error: "Invalid delivery method" }, { status: 400 })
    }

    // Fetch invoice
    const invoice = await sql`
      SELECT 
        i.*,
        p.amount as payment_amount,
        c.name as conference_name,
        c.organization_id
      FROM "Invoice" i
      LEFT JOIN "Payment" p ON i.payment_id = p.id
      LEFT JOIN "Conference" c ON p.conference_id = c.id
      WHERE i.id = ${id} AND i.user_id = ${session.id}
    `

    if (invoice.length === 0) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    const invoiceData = invoice[0]
    const results: { email?: boolean; whatsapp?: boolean } = {}

    // Send via email
    if (method === "email" || method === "both") {
      const targetEmail = email || invoiceData.billing_email
      if (targetEmail) {
        try {
          // Generate invoice HTML for email
          const invoiceHtml = generateInvoiceEmailHtml(invoiceData)
          
          // Send email using SendGrid or other provider
          const emailResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || ""}/api/emails/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              to: targetEmail,
              subject: `Invoice ${invoiceData.invoice_number} - ${invoiceData.conference_name || "Conference"}`,
              html: invoiceHtml,
            }),
          })

          results.email = emailResponse.ok

          // Update invoice record
          if (emailResponse.ok) {
            await sql`
              UPDATE "Invoice" 
              SET sent_via_email = true, email_sent_at = NOW(), updated_at = NOW()
              WHERE id = ${id}
            `
          }
        } catch (emailError) {
          console.error("Email send error:", emailError)
          results.email = false
        }
      }
    }

    // Send via WhatsApp
    if (method === "whatsapp" || method === "both") {
      const targetPhone = whatsappNumber || invoiceData.billing_phone
      if (targetPhone) {
        try {
          // Format WhatsApp message
          const message = formatWhatsAppInvoiceMessage(invoiceData)
          const whatsappUrl = `https://api.whatsapp.com/send?phone=${targetPhone.replace(/\D/g, "")}&text=${encodeURIComponent(message)}`

          results.whatsapp = true

          // Update invoice record
          await sql`
            UPDATE "Invoice" 
            SET sent_via_whatsapp = true, whatsapp_sent_at = NOW(), updated_at = NOW()
            WHERE id = ${id}
          `

          return NextResponse.json({
            success: true,
            results,
            whatsappUrl, // Client can open this URL to send WhatsApp
            message: "Invoice delivery initiated",
          })
        } catch (whatsappError) {
          console.error("WhatsApp send error:", whatsappError)
          results.whatsapp = false
        }
      }
    }

    return NextResponse.json({
      success: true,
      results,
      message: "Invoice sent successfully",
    })
  } catch (error) {
    console.error("Error sending invoice:", error)
    return NextResponse.json({ error: "Failed to send invoice" }, { status: 500 })
  }
}

function generateInvoiceEmailHtml(invoice: any): string {
  const items = typeof invoice.items === "string" ? JSON.parse(invoice.items) : invoice.items || []
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .invoice-details { margin: 20px 0; }
        .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .table th, .table td { border: 1px solid #ddd; padding: 10px; text-align: left; }
        .table th { background-color: #f5f5f5; }
        .totals { text-align: right; margin-top: 20px; }
        .total-row { font-size: 18px; font-weight: bold; }
        .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>INVOICE</h1>
          <p><strong>Invoice No:</strong> ${invoice.invoice_number}</p>
          <p><strong>Date:</strong> ${new Date(invoice.created_at).toLocaleDateString()}</p>
        </div>
        
        <div class="invoice-details">
          <h3>Bill To:</h3>
          <p>${invoice.billing_name || "N/A"}</p>
          <p>${invoice.billing_email || ""}</p>
          <p>${invoice.billing_address || ""}</p>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item: any) => `
              <tr>
                <td>${item.description || item.name}</td>
                <td>${item.quantity}</td>
                <td>${invoice.currency} ${item.unitPrice?.toFixed(2)}</td>
                <td>${invoice.currency} ${(item.quantity * item.unitPrice)?.toFixed(2)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="totals">
          <p>Subtotal: ${invoice.currency} ${invoice.subtotal?.toFixed(2)}</p>
          <p>Tax (${(invoice.tax_rate * 100).toFixed(0)}%): ${invoice.currency} ${invoice.tax_amount?.toFixed(2)}</p>
          <p class="total-row">Total: ${invoice.currency} ${invoice.total?.toFixed(2)}</p>
        </div>

        <div class="footer">
          <p>Thank you for your registration!</p>
          <p>This is a computer-generated invoice.</p>
        </div>
      </div>
    </body>
    </html>
  `
}

function formatWhatsAppInvoiceMessage(invoice: any): string {
  const items = typeof invoice.items === "string" ? JSON.parse(invoice.items) : invoice.items || []
  
  let message = `*INVOICE*\n\n`
  message += `Invoice No: ${invoice.invoice_number}\n`
  message += `Date: ${new Date(invoice.created_at).toLocaleDateString()}\n\n`
  message += `*Items:*\n`
  
  items.forEach((item: any) => {
    message += `- ${item.description || item.name}: ${invoice.currency} ${(item.quantity * item.unitPrice)?.toFixed(2)}\n`
  })
  
  message += `\n*Subtotal:* ${invoice.currency} ${invoice.subtotal?.toFixed(2)}\n`
  message += `*Tax:* ${invoice.currency} ${invoice.tax_amount?.toFixed(2)}\n`
  message += `*Total:* ${invoice.currency} ${invoice.total?.toFixed(2)}\n\n`
  message += `Thank you for your registration!`
  
  return message
}
