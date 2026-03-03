"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArrowLeft, ExternalLink, RefreshCw, Loader2 } from "lucide-react"
import Link from "next/link"

interface ProviderTemplate {
  name: string
  category: string
  language: string
  status: string
  content: string
  rawStatus?: string
}

interface DebugInfo {
  totalFromApi: number
  responseKeys: string | string[]
  httpStatus: number
  firstTemplateRawStatus: string
  firstTemplateKeys: string[]
}

export default function WhatsAppTemplatesPage() {
  const [templates, setTemplates] = useState<ProviderTemplate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null)

  useEffect(() => {
    fetchTemplates()
  }, [])

  const fetchTemplates = async () => {
    try {
      setIsLoading(true)
      setError("")
      const response = await fetch("/api/admin/whatsapp/provider-templates")
      const data = await response.json().catch(() => ({}))
      console.log("[v0] Provider templates API response:", JSON.stringify(data, null, 2))
      console.log("[v0] HTTP status:", response.status)
      if (response.ok) {
        setTemplates(data.templates || [])
        if (data.debug) {
          setDebugInfo(data.debug)
          console.log("[v0] Debug info:", JSON.stringify(data.debug))
        }
      } else {
        setError(data.error || `Failed to fetch templates (HTTP ${response.status})`)
        console.error("[v0] Error response:", data)
      }
    } catch (err) {
      setError("Failed to connect to Msg91")
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">Approved</Badge>
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>
      default:
        return <Badge variant="outline">{status || "Unknown"}</Badge>
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/messaging/whatsapp">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">WhatsApp Templates</h1>
          <p className="text-muted-foreground">Templates synced from your Msg91 account</p>
        </div>
        <Button variant="outline" onClick={fetchTemplates} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        <a
          href="https://control.msg91.com/app/m/l/whatsapp/templates"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button>
            <ExternalLink className="h-4 w-4 mr-2" />
            Manage in Msg91
          </Button>
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Templates</CardTitle>
          <CardDescription>
            Templates are created and managed in the{" "}
            <a
              href="https://control.msg91.com/app/m/l/whatsapp/templates"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              Msg91 Dashboard
            </a>
            . This page shows your current templates and their approval status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading templates from Msg91...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-muted-foreground">{error}</p>
              <Button variant="outline" onClick={fetchTemplates}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-muted-foreground">No templates found in your Msg91 account.</p>
              <a
                href="https://control.msg91.com/app/m/l/whatsapp/templates"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Create Template in Msg91
                </Button>
              </a>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Msg91 Raw Status</TableHead>
                  <TableHead>Content</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template) => (
                  <TableRow key={template.name}>
                    <TableCell className="font-medium font-mono text-sm">{template.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{template.category}</Badge>
                    </TableCell>
                    <TableCell>{template.language || "en"}</TableCell>
                    <TableCell>{getStatusBadge(template.status)}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {template.rawStatus || "(none)"}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                      {template.content || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
