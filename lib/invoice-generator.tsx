"use server"

import { put } from "@vercel/blob"


interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  total: number
}

interface InvoiceData {
  invoiceNumber: string
  date: Date
  dueDate?: Date
  customerName: string
  customerEmail: string
  customerAddress?: string
  items: InvoiceItem[]
  subtotal: number
  taxRate?: number
  taxAmount?: number
  total: number
  currency: string
  notes?: string
  organizationName: string
  organizationAddress?: string
  organizationEmail?: string
  organizationPhone?: string
}

/**
 * Generate invoice HTML that can be converted to PDF
 */
export async function generateInvoiceHtml(data: InvoiceData): Promise<string> {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: data.currency || "INR",
    }).format(amount)
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Invoice ${data.invoiceNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #333; line-height: 1.6; }
    .invoice { max-width: 800px; margin: 0 auto; padding: 40px; }
    .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .logo { font-size: 28px; font-weight: bold; color: #2563eb; }
    .invoice-info { text-align: right; }
    .invoice-number { font-size: 24px; font-weight: bold; color: #111; }
    .invoice-date { color: #666; margin-top: 4px; }
    .parties { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .party { max-width: 45%; }
    .party-label { font-size: 12px; text-transform: uppercase; color: #666; margin-bottom: 8px; font-weight: 600; }
    .party-name { font-size: 18px; font-weight: bold; margin-bottom: 4px; }
    .party-details { color: #666; font-size: 14px; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    .items-table th { background: #f8fafc; padding: 12px; text-align: left; font-size: 12px; text-transform: uppercase; color: #666; border-bottom: 2px solid #e2e8f0; }
    .items-table td { padding: 16px 12px; border-bottom: 1px solid #e2e8f0; }
    .items-table .amount { text-align: right; }
    .totals { display: flex; justify-content: flex-end; }
    .totals-table { width: 300px; }
    .totals-row { display: flex; justify-content: space-between; padding: 8px 0; }
    .totals-row.total { font-size: 20px; font-weight: bold; border-top: 2px solid #111; padding-top: 16px; margin-top: 8px; }
    .notes { margin-top: 40px; padding: 20px; background: #f8fafc; border-radius: 8px; }
    .notes-label { font-weight: 600; margin-bottom: 8px; }
    .footer { margin-top: 60px; text-align: center; color: #666; font-size: 12px; }
    .status-paid { display: inline-block; background: #22c55e; color: white; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div>
        <div class="logo">${data.organizationName}</div>
        ${data.organizationAddress ? `<div class="party-details">${data.organizationAddress}</div>` : ""}
        ${data.organizationEmail ? `<div class="party-details">${data.organizationEmail}</div>` : ""}
        ${data.organizationPhone ? `<div class="party-details">${data.organizationPhone}</div>` : ""}
      </div>
      <div class="invoice-info">
        <div class="invoice-number">Invoice ${data.invoiceNumber}</div>
        <div class="invoice-date">Date: ${formatDate(data.date)}</div>
        ${data.dueDate ? `<div class="invoice-date">Due: ${formatDate(data.dueDate)}</div>` : ""}
        <div style="margin-top: 8px;"><span class="status-paid">Paid</span></div>
      </div>
    </div>

    <div class="parties">
      <div class="party">
        <div class="party-label">Bill To</div>
        <div class="party-name">${data.customerName}</div>
        <div class="party-details">${data.customerEmail}</div>
        ${data.customerAddress ? `<div class="party-details">${data.customerAddress}</div>` : ""}
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th>Description</th>
          <th>Qty</th>
          <th class="amount">Unit Price</th>
          <th class="amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${data.items
          .map(
            (item) => `
          <tr>
            <td>${item.description}</td>
            <td>${item.quantity}</td>
            <td class="amount">${formatCurrency(item.unitPrice)}</td>
            <td class="amount">${formatCurrency(item.total)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-table">
        <div class="totals-row">
          <span>Subtotal</span>
          <span>${formatCurrency(data.subtotal)}</span>
        </div>
        ${
          data.taxAmount
            ? `
        <div class="totals-row">
          <span>Tax (${data.taxRate || 18}%)</span>
          <span>${formatCurrency(data.taxAmount)}</span>
        </div>
        `
            : ""
        }
        <div class="totals-row total">
          <span>Total</span>
          <span>${formatCurrency(data.total)}</span>
        </div>
      </div>
    </div>

    ${
      data.notes
        ? `
    <div class="notes">
      <div class="notes-label">Notes</div>
      <div>${data.notes}</div>
    </div>
    `
        : ""
    }

    <div class="footer">
      <p>Thank you for your business!</p>
      <p>Questions? Contact us at ${data.organizationEmail || "support@example.com"}</p>
    </div>
  </div>
</body>
</html>
  `
}

/**
 * Generate and upload invoice PDF to blob storage
 * Note: This generates HTML. For actual PDF, you'd use a service like Puppeteer or a PDF API
 */
export async function generateAndUploadInvoice(
  data: InvoiceData
): Promise<string> {
  const html = await generateInvoiceHtml(data)

  // Upload as HTML (can be rendered as PDF by browser or converted later)
  const blob = await put(
    `invoices/${data.invoiceNumber}.html`,
    html,
    {
      access: "public",
      contentType: "text/html",
    }
  )

  return blob.url
}
