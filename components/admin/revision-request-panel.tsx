"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, FileText, MessageSquare, Paperclip, Upload, X, Clock, CheckCircle2, History } from "lucide-react"
import { format, addDays } from "date-fns"
import { cn } from "@/lib/utils"

interface RevisionRound {
  roundNumber: number
  requestedAt: string
  requestedBy: string
  comments: string
  attachments: Array<{
    name: string
    url: string
    size: string
  }>
  deadline: string
  submittedAt?: string
  authorResponse?: string
  status: "pending" | "submitted" | "reviewed"
}

interface RevisionRequestPanelProps {
  submissionId: string
  submissionTitle: string
  currentStatus: string
  revisionRounds: RevisionRound[]
  onRequestRevision: (data: {
    comments: string
    attachments: File[]
    deadline: Date
    checklist: string[]
  }) => Promise<void>
}

const revisionChecklist = [
  { id: "methodology", label: "Address methodology concerns" },
  { id: "literature", label: "Expand literature review" },
  { id: "results", label: "Clarify results presentation" },
  { id: "discussion", label: "Strengthen discussion section" },
  { id: "formatting", label: "Fix formatting issues" },
  { id: "references", label: "Update references" },
  { id: "language", label: "Improve language/grammar" },
  { id: "figures", label: "Revise figures/tables" },
]

export function RevisionRequestPanel({
  submissionId,
  submissionTitle,
  currentStatus,
  revisionRounds = [],
  onRequestRevision,
}: RevisionRequestPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [comments, setComments] = useState("")
  const [attachments, setAttachments] = useState<File[]>([])
  const [deadline, setDeadline] = useState<Date>(addDays(new Date(), 14))
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments([...attachments, ...Array.from(e.target.files)])
    }
  }

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!comments.trim()) return

    setIsSubmitting(true)
    try {
      await onRequestRevision({
        comments,
        attachments,
        deadline,
        checklist: selectedItems,
      })
      setDialogOpen(false)
      setComments("")
      setAttachments([])
      setSelectedItems([])
    } catch (error) {
      console.error("Failed to request revision:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const currentRound = revisionRounds.length + 1

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Revision Management
            </CardTitle>
            <CardDescription>Request revisions and track revision history</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <MessageSquare className="mr-2 h-4 w-4" />
                Request Revision (Round {currentRound})
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Request Revision - Round {currentRound}</DialogTitle>
                <DialogDescription>
                  Provide detailed feedback for the author to address in their revision.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Revision Checklist */}
                <div className="space-y-3">
                  <Label>Revision Checklist (Optional)</Label>
                  <p className="text-sm text-muted-foreground">Select items the author should address:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {revisionChecklist.map((item) => (
                      <div key={item.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={item.id}
                          checked={selectedItems.includes(item.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedItems([...selectedItems, item.id])
                            } else {
                              setSelectedItems(selectedItems.filter((i) => i !== item.id))
                            }
                          }}
                        />
                        <Label htmlFor={item.id} className="text-sm font-normal cursor-pointer">
                          {item.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Comments */}
                <div className="space-y-2">
                  <Label htmlFor="revision-comments">
                    Detailed Comments <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="revision-comments"
                    placeholder="Provide specific feedback on what needs to be revised..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Be specific about what changes are required. Include section references where applicable.
                  </p>
                </div>

                {/* Attachments */}
                <div className="space-y-2">
                  <Label>Attachments (Optional)</Label>
                  <div className="border-2 border-dashed rounded-lg p-4">
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Attach annotated documents, guidelines, or templates
                      </p>
                      <Input type="file" multiple onChange={handleFileChange} className="max-w-xs" />
                    </div>
                  </div>
                  {attachments.length > 0 && (
                    <div className="space-y-2 mt-2">
                      {attachments.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                          <div className="flex items-center gap-2">
                            <Paperclip className="h-4 w-4" />
                            <span className="text-sm">{file.name}</span>
                            <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(1)} KB)</span>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => removeAttachment(index)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Deadline */}
                <div className="space-y-2">
                  <Label>Revision Deadline</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !deadline && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {deadline ? format(deadline, "PPP") : "Select deadline"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={deadline}
                        onSelect={(date) => date && setDeadline(date)}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <p className="text-xs text-muted-foreground">Default is 14 days from today. Adjust as needed.</p>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={isSubmitting || !comments.trim()}>
                  {isSubmitting ? "Sending..." : "Send Revision Request"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {revisionRounds.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No revision requests have been made yet.</p>
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {revisionRounds.map((round, index) => (
              <AccordionItem key={index} value={`round-${round.roundNumber}`}>
                <AccordionTrigger>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">Round {round.roundNumber}</span>
                    <Badge
                      variant={
                        round.status === "submitted" ? "default" : round.status === "reviewed" ? "secondary" : "outline"
                      }
                    >
                      {round.status === "pending" && (
                        <>
                          <Clock className="mr-1 h-3 w-3" />
                          Awaiting Revision
                        </>
                      )}
                      {round.status === "submitted" && (
                        <>
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Revision Submitted
                        </>
                      )}
                      {round.status === "reviewed" && "Reviewed"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(round.requestedAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    {/* Request Details */}
                    <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Editorial Request</span>
                        <span className="text-xs text-muted-foreground">by {round.requestedBy}</span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{round.comments}</p>

                      {round.attachments.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">Attachments:</span>
                          <div className="flex flex-wrap gap-2">
                            {round.attachments.map((att, i) => (
                              <a
                                key={i}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs bg-background px-2 py-1 rounded border hover:bg-accent"
                              >
                                <Paperclip className="h-3 w-3" />
                                {att.name}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CalendarIcon className="h-3 w-3" />
                        Deadline: {format(new Date(round.deadline), "PPP")}
                      </div>
                    </div>

                    {/* Author Response */}
                    {round.submittedAt && round.authorResponse && (
                      <div className="bg-green-50 dark:bg-green-950/20 rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-800 dark:text-green-200">
                            Author Response
                          </span>
                          <span className="text-xs text-green-600 dark:text-green-400">
                            {format(new Date(round.submittedAt), "MMM d, yyyy")}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{round.authorResponse}</p>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
    </Card>
  )
}
