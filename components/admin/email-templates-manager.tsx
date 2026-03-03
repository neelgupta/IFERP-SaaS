"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Mail, Plus, Edit, Eye, Save, Clock, Send } from "lucide-react"
import type { EmailTemplate } from "@/lib/data/admin-email-templates-stats"

interface DefaultTemplateName {
  name: string
  label: string
}

const defaultTemplateNames: DefaultTemplateName[] = [
  { name: "submission_confirmation", label: "Submission Confirmation" },
  { name: "submission_status_update", label: "Status Update" },
  { name: "review_assignment", label: "Review Assignment" },
  { name: "review_reminder", label: "Review Reminder" },
  { name: "reviewer_invitation", label: "Reviewer Invitation" },
  { name: "acceptance_letter", label: "Acceptance Letter" },
  { name: "rejection_letter", label: "Rejection Letter" },
  { name: "revision_request", label: "Revision Request" },
  { name: "payment_confirmation", label: "Payment Confirmation" },
  { name: "certificate_ready", label: "Certificate Ready" },
  { name: "deadline_reminder", label: "Deadline Reminder" },
]

export function EmailTemplatesManager({ templates }: { templates: EmailTemplate[] }) {
  const { toast } = useToast()
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [editedTemplate, setEditedTemplate] = useState({ subject: "", body: "" })
  const [previewMode, setPreviewMode] = useState(false)

  const handleEdit = (template: EmailTemplate) => {
    setSelectedTemplate(template)
    setEditedTemplate({ subject: template.subject, body: template.body })
    setEditMode(true)
  }

  const handleSave = async () => {
    if (!selectedTemplate) return

    try {
      const response = await fetch(`/api/admin/email-templates/${selectedTemplate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editedTemplate),
      })

      if (!response.ok) throw new Error("Failed to save")

      toast({ title: "Template saved", description: "Email template has been updated" })
      setEditMode(false)
    } catch (error) {
      toast({ title: "Error", description: "Failed to save template", variant: "destructive" })
    }
  }

  const handleToggleActive = async (template: EmailTemplate) => {
    try {
      const response = await fetch(`/api/admin/email-templates/${template.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !template.isActive }),
      })

      if (!response.ok) throw new Error("Failed to toggle")

      toast({ title: "Updated", description: `Template ${template.isActive ? "disabled" : "enabled"}` })
    } catch (error) {
      toast({ title: "Error", description: "Failed to update template", variant: "destructive" })
    }
  }

  const handleCreateTemplate = async (name: string) => {
    try {
      const response = await fetch("/api/admin/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      })

      if (!response.ok) throw new Error("Failed to create")

      toast({ title: "Template created", description: "New email template has been created" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to create template", variant: "destructive" })
    }
  }

  const existingTemplateNames = new Set(templates.map((t) => t.name))
  const missingTemplates = defaultTemplateNames.filter((t) => !existingTemplateNames.has(t.name))

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      submission: "Submission",
      review: "Review",
      decision: "Decision",
      conference: "Conference",
    }
    return labels[category] || category
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) return "Today"
    if (diffInDays === 1) return "Yesterday"
    if (diffInDays < 7) return `${diffInDays} days ago`
    if (diffInDays < 14) return "1 week ago"
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`
    return date.toLocaleDateString()
  }

  const groupedTemplates = templates.reduce(
    (acc, template) => {
      if (!acc[template.category]) {
        acc[template.category] = []
      }
      acc[template.category].push(template)
      return acc
    },
    {} as Record<string, EmailTemplate[]>,
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email Templates</h1>
          <p className="text-muted-foreground">Customize email templates for automated communications</p>
        </div>
        {missingTemplates.length > 0 && (
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Email Template</DialogTitle>
                <DialogDescription>Select a template type to create with default content</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {missingTemplates.map((template) => (
                  <Button
                    key={template.name}
                    variant="outline"
                    className="w-full justify-start bg-transparent"
                    onClick={() => handleCreateTemplate(template.name)}
                  >
                    {template.label}
                  </Button>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Template List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Templates
            </CardTitle>
            <CardDescription>{templates.length} templates configured</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {templates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No custom templates yet</p>
              ) : (
                Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {getCategoryLabel(category)} Workflow
                    </h3>
                    {categoryTemplates.map((template) => (
                      <button
                        key={template.id}
                        onClick={() => {
                          setSelectedTemplate(template)
                          setEditMode(false)
                          setPreviewMode(false)
                        }}
                        className={`w-full p-3 rounded-lg border text-left transition-colors ${
                          selectedTemplate?.id === template.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="font-medium text-sm leading-tight">
                            {defaultTemplateNames.find((t) => t.name === template.name)?.label || template.name}
                          </span>
                          <Badge variant={template.isActive ? "default" : "secondary"} className="text-xs shrink-0">
                            {template.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mb-1">{template.subject}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(template.lastModified)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Send className="h-3 w-3" />
                            {template.sentCount} sent
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Template Editor */}
        <Card className="lg:col-span-2">
          {selectedTemplate ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle>
                        {defaultTemplateNames.find((t) => t.name === selectedTemplate.name)?.label ||
                          selectedTemplate.name}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {selectedTemplate.isCustom ? "Custom" : "System Default"}
                      </Badge>
                    </div>
                    <CardDescription>
                      Last edited {formatDate(selectedTemplate.lastModified)} by {selectedTemplate.modifiedBy} • Sent{" "}
                      {selectedTemplate.sentCount} times
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 mr-4">
                      <Switch
                        checked={selectedTemplate.isActive}
                        onCheckedChange={() => handleToggleActive(selectedTemplate)}
                      />
                      <Label className="text-sm">Active</Label>
                    </div>
                    {editMode ? (
                      <Button onClick={handleSave}>
                        <Save className="h-4 w-4 mr-2" />
                        Save
                      </Button>
                    ) : (
                      <>
                        <Button variant="outline" onClick={() => setPreviewMode(!previewMode)}>
                          <Eye className="h-4 w-4 mr-2" />
                          {previewMode ? "Code" : "Preview"}
                        </Button>
                        <Button onClick={() => handleEdit(selectedTemplate)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Variables */}
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Available Variables</Label>
                  <p className="text-xs text-muted-foreground mb-2">Click to copy to clipboard</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTemplate.variables.map((variable) => (
                      <Badge
                        key={variable}
                        variant="outline"
                        className="font-mono text-xs cursor-pointer hover:bg-muted"
                        onClick={() => {
                          navigator.clipboard.writeText(`{{${variable}}}`)
                          toast({ title: "Copied!", description: `{{${variable}}} copied to clipboard` })
                        }}
                      >
                        {`{{${variable}}}`}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Subject */}
                <div className="space-y-2">
                  <Label className="font-semibold">Subject Line</Label>
                  {editMode ? (
                    <Input
                      value={editedTemplate.subject}
                      onChange={(e) => setEditedTemplate({ ...editedTemplate, subject: e.target.value })}
                      placeholder="Email subject..."
                    />
                  ) : (
                    <div className="text-sm p-3 bg-muted/50 rounded-lg border">{selectedTemplate.subject}</div>
                  )}
                </div>

                {/* Body */}
                <div className="space-y-2">
                  <Label className="font-semibold">Email Body</Label>
                  {editMode ? (
                    <Textarea
                      value={editedTemplate.body}
                      onChange={(e) => setEditedTemplate({ ...editedTemplate, body: e.target.value })}
                      rows={18}
                      className="font-mono text-sm"
                      placeholder="Email body content..."
                    />
                  ) : previewMode ? (
                    <div className="p-6 bg-white border rounded-lg prose prose-sm max-w-none min-h-[400px]">
                      <div dangerouslySetInnerHTML={{ __html: selectedTemplate.body }} />
                    </div>
                  ) : (
                    <pre className="text-xs p-4 bg-muted/50 rounded-lg border overflow-x-auto whitespace-pre-wrap min-h-[400px]">
                      {selectedTemplate.body}
                    </pre>
                  )}
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex flex-col items-center justify-center h-[600px]">
              <Mail className="h-16 w-16 text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground text-lg">Select a template to view or edit</p>
              <p className="text-muted-foreground/60 text-sm mt-1">Choose from the list on the left</p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
