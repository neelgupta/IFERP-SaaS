"use client"

import { useEffect, useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ArrowLeft, Download, Mail, MessageCircle, Printer, Loader2 } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

interface InvoiceItem {
  name: string
  description?: string
  quantity: number
  unitPrice: number
}

interface Invoice {
  id: string
  invoice_number: string
  payment_id: string
  billing_name: string
  billing_email: string
  billing_address: string
  billing_phone: string
  items: InvoiceItem[]
  subtotal: number
  tax_rate: number
  tax_amount: number
  total: number
  currency: string
  status: string
  sent_via_email: boolean
  sent_via_whatsapp: boolean
  created_at: string
  conference_name?: string
  payment_status?: string
}

export default function InvoicePage() {
  const params = useParams()
  const router = useRouter()
  const invoiceRef = useRef<HTMLDivElement>(null)
  
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [shareEmail, setShareEmail] = useState("")
  const [shareWhatsapp, setShareWhatsapp] = useState("")

  useEffect(() => {
    fetchInvoice()
  }, [params.id])

  const fetchInvoice = async () => {
    try {
      const response = await fetch(`/api/invoices/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setInvoice(data.invoice)
        setShareEmail(data.invoice.billing_email || "")
        setShareWhatsapp(data.invoice.billing_phone || "")
      } else {
        toast.error("Invoice not found")
        router.push("/invoices")
      }
    } catch (error) {
      console.error("Failed to fetch invoice:", error)
      toast.error("Failed to load invoice")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    // Trigger print dialog for PDF save
    window.print()
  }

  const handleSendEmail = async () => {
    if (!shareEmail) {
      toast.error("Please enter an email address")
      return
    }

    setIsSending(true)
    try {
      const response = await fetch(`/api/invoices/${params.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "email", email: shareEmail }),
      })

      if (response.ok) {
        toast.success("Invoice sent via email")
        fetchInvoice() // Refresh to show sent status
      } else {
        toast.error("Failed to send invoice")
      }
    } catch (error) {
      toast.error("Failed to send invoice")
    } finally {
      setIsSending(false)
    }
  }

  const handleSendWhatsApp = async () => {
    if (!shareWhatsapp) {
      toast.error("Please enter a WhatsApp number")
      return
    }

    setIsSending(true)
    try {
      const response = await fetch(`/api/invoices/${params.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "whatsapp", whatsappNumber: shareWhatsapp }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.whatsappUrl) {
          window.open(data.whatsappUrl, "_blank")
        }
        toast.success("Opening WhatsApp...")
        fetchInvoice()
      } else {
        toast.error("Failed to prepare WhatsApp message")
      }
    } catch (error) {
      toast.error("Failed to send via WhatsApp")
    } finally {
      setIsSending(false)
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Skeleton className="h-8 w-48 mb-6" />
        <Card>
          <CardContent className="p-8">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p>Invoice not found</p>
      </div>
    )
  }

  const items = typeof invoice.items === "string" 
    ? JSON.parse(invoice.items) 
    : invoice.items || []

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      {/* Header Actions - Hidden in print */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <Button variant="ghost" asChild>
          <Link href="/invoices">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Invoices
          </Link>
        </Button>

        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          
          {/* Email Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send Invoice via Email</DialogTitle>
                <DialogDescription>
                  Enter the email address to send this invoice to.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    placeholder="recipient@example.com"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSendEmail} disabled={isSending}>
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 mr-2" />
                      Send Email
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* WhatsApp Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <MessageCircle className="h-4 w-4 mr-2" />
                WhatsApp
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Send Invoice via WhatsApp</DialogTitle>
                <DialogDescription>
                  Enter the WhatsApp number to share this invoice.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="whatsapp">WhatsApp Number</Label>
                  <Input
                    id="whatsapp"
                    type="tel"
                    value={shareWhatsapp}
                    onChange={(e) => setShareWhatsapp(e.target.value)}
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSendWhatsApp} disabled={isSending}>
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Opening...
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Open WhatsApp
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Invoice Document */}
      <Card ref={invoiceRef} className="print:shadow-none print:border-none">
        <CardContent className="p-8">
          {/* Invoice Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-bold">INVOICE</h1>
              <p className="text-muted-foreground mt-1">
                {invoice.conference_name || "Conference Registration"}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-lg">{invoice.invoice_number}</p>
              <p className="text-muted-foreground">
                Date: {new Date(invoice.created_at).toLocaleDateString()}
              </p>
              <Badge variant={invoice.payment_status === "PAID" ? "default" : "secondary"} className="mt-2">
                {invoice.payment_status || "Pending"}
              </Badge>
            </div>
          </div>

          <Separator className="my-6" />

          {/* Billing Details */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="font-semibold mb-2">Bill To:</h3>
              <p className="font-medium">{invoice.billing_name || "N/A"}</p>
              <p className="text-muted-foreground">{invoice.billing_email}</p>
              {invoice.billing_phone && (
                <p className="text-muted-foreground">{invoice.billing_phone}</p>
              )}
              {invoice.billing_address && (
                <p className="text-muted-foreground whitespace-pre-line">{invoice.billing_address}</p>
              )}
            </div>
            <div className="text-right">
              <h3 className="font-semibold mb-2">Payment Status:</h3>
              <p>{invoice.payment_status || "Pending"}</p>
            </div>
          </div>

          {/* Items Table */}
          <div className="border rounded-lg overflow-hidden mb-6">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-3 font-semibold">Description</th>
                  <th className="text-center p-3 font-semibold">Qty</th>
                  <th className="text-right p-3 font-semibold">Unit Price</th>
                  <th className="text-right p-3 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: InvoiceItem, index: number) => (
                  <tr key={index} className="border-t">
                    <td className="p-3">
                      <p className="font-medium">{item.name}</p>
                      {item.description && (
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      )}
                    </td>
                    <td className="p-3 text-center">{item.quantity}</td>
                    <td className="p-3 text-right">
                      {invoice.currency} {item.unitPrice?.toFixed(2)}
                    </td>
                    <td className="p-3 text-right">
                      {invoice.currency} {(item.quantity * item.unitPrice)?.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{invoice.currency} {invoice.subtotal?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Tax ({((invoice.tax_rate || 0) * 100).toFixed(0)}%)
                </span>
                <span>{invoice.currency} {invoice.tax_amount?.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span>{invoice.currency} {invoice.total?.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-6 border-t text-center text-muted-foreground text-sm">
            <p>Thank you for your registration!</p>
            <p>This is a computer-generated invoice.</p>
          </div>

          {/* Sent Status */}
          {(invoice.sent_via_email || invoice.sent_via_whatsapp) && (
            <div className="mt-4 flex gap-2 justify-center print:hidden">
              {invoice.sent_via_email && (
                <Badge variant="outline">Sent via Email</Badge>
              )}
              {invoice.sent_via_whatsapp && (
                <Badge variant="outline">Sent via WhatsApp</Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
